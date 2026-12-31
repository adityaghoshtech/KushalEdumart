import express, {
  type Response,
  type Request,
  type NextFunction,
} from 'express'
import cookieParser from 'cookie-parser'
import { randomBytes, timingSafeEqual, createHash } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { rateLimit } from 'express-rate-limit'
import helmet from 'helmet'
import { MongoClient } from 'mongodb'
import multer from 'multer'
import sharp from 'sharp'
import { ZodError } from 'zod'
import { seed } from './seed.js'
import { Invalid, log, submit, update, visible } from './operations.js'
import type { Database } from '../shared/schema.js'
process.loadEnvFile &&
  (await import('node:fs')).existsSync('.env') &&
  process.loadEnvFile()
const env = process.env,
  dev = import.meta.url.endsWith('.ts'),
  demo = !env.ADMIN_PASSWORD && !env.ADMIN_USER && !env.MONGODB_URI
if (
  !demo &&
  (!env.ADMIN_USER || !env.ADMIN_PASSWORD || env.ADMIN_PASSWORD.length < 16)
)
  throw Error('Set ADMIN_USER and a strong ADMIN_PASSWORD (16+ characters).')
const mongo = env.MONGODB_URI
  ? new MongoClient(env.MONGODB_URI)
      .db()
      .collection<Database & { _id: string }>('preview')
  : null
if (mongo)
  await mongo.updateOne(
    { _id: 'store' },
    { $setOnInsert: seed() },
    { upsert: true },
  )
const app = express(),
  api = express.Router()
app.use(
  helmet({
    strictTransportSecurity: dev ? false : undefined,
    contentSecurityPolicy: dev
      ? false
      : {
          directives: {
            'connect-src': ["'self'"],
            'img-src': ["'self'", 'data:'],
            'upgrade-insecure-requests': null,
            'frame-ancestors': ["'self'"],
          },
        },
  }),
)
app.use('/gateway', api)
const limit = (max: number) =>
  rateLimit({
    windowMs: 60000,
    limit: max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Please wait a minute and retry.' },
  })
api.use(limit(450), cookieParser(), express.json({ limit: '1mb' }))
const random = () => randomBytes(32).toString('hex')
interface Session {
  expires: number
  adminUntil: number
  store?: Database
  images: Map<string, Buffer>
}
const sessions = new Map<string, Session>()
function issue(req: Request, res: Response, session: Session) {
  const sid = random()
  sessions.delete(req.cookies.kem)
  sessions.set(sid, session)
  res.cookie('kem', sid, {
    httpOnly: true,
    sameSite: 'lax',
    secure:
      !!env.PUBLIC_ORIGIN?.startsWith('https:') ||
      req.secure ||
      req.get('x-forwarded-proto') === 'https',
    maxAge: session.expires - Date.now(),
  })
}
let store = seed()
setInterval(() => {
  for (const [key, value] of sessions)
    if (value.expires < Date.now()) sessions.delete(key)
}, 60000).unref()
api.use((req, res, next) => {
  res.set('Cache-Control', 'no-store')
  if (
    req.method !== 'GET' &&
    (req.get('x-kem') !== '1' ||
      req.get('sec-fetch-site') === 'cross-site' ||
      (env.PUBLIC_ORIGIN && req.get('origin') !== env.PUBLIC_ORIGIN))
  )
    return res.sendStatus(403)
  let sid = req.cookies.kem,
    session = sessions.get(sid)
  if (!session || session.expires < Date.now()) {
    if (sessions.size >= 2000) return res.sendStatus(503)
    session = {
      expires: Date.now() + 86400000,
      adminUntil: 0,
      store: demo ? seed() : undefined,
      images: new Map(),
    }
    issue(req, res, session)
  }
  res.locals.session = session
  next()
})
async function read(res: Response): Promise<Database> {
  return mongo
    ? (await mongo.findOne({ _id: 'store' }))!
    : (res.locals.session.store ?? store)
}
async function write<T>(res: Response, fn: (d: Database) => T) {
  const original = await read(res),
    d = structuredClone(original)
  const result = fn(d)
  d.version++
  if (mongo) {
    if (
      !(await mongo.replaceOne({ _id: 'store', version: original.version }, d))
        .modifiedCount
    )
      throw new Invalid('Another change was saved. Please refresh.')
  } else if (demo) res.locals.session.store = d
  else store = d
  res.json(result ?? d)
}
const authorized = (res: Response) => res.locals.session.adminUntil > Date.now()
api.get('/catalogue', async (req, res) =>
  res.json({ data: visible(await read(res)), demo, admin: authorized(res) }),
)
for (const mode of ['inquiry', 'contact'])
  api.post('/' + mode, limit(10), async (req, res) =>
    write(res, (d) => submit(d, req.body, mode === 'contact')),
  )
const hash = (s: string) => createHash('sha256').update(s).digest()
api.post('/login', limit(8), (req, res) => {
  if (
    demo
      ? req.body?.sandbox !== true
      : !timingSafeEqual(
          hash(String(req.body?.password)),
          hash(env.ADMIN_PASSWORD!),
        ) || req.body?.username !== env.ADMIN_USER
  )
    return res.status(401).json({ error: 'Check your sign-in details.' })
  issue(req, res, res.locals.session)
  res.locals.session.adminUntil = Date.now() + 3600000
  res.json({ admin: true })
})
api.post('/logout', (req, res) => {
  res.locals.session.adminUntil = 0
  res.json({ admin: false })
})
api.use('/admin', (req, res, next) => {
  if (authorized(res)) next()
  else res.status(401).json({ error: 'Sign in again to continue.' })
})
api.get('/admin', async (req, res) => res.json(await read(res)))
const actor = env.ADMIN_USER || 'Demo admin'
api.post('/admin/save', async (req, res) =>
  write(res, (d) => update(d, req.body, actor)),
)
await mkdir('uploads', { recursive: true })
api.post(
  '/admin/media',
  limit(12),
  multer({ limits: { fileSize: 5000000, files: 1, fields: 0 } }).single(
    'image',
  ),
  async (req, res) => {
    if (!req.file || (demo && res.locals.session.images.size >= 8))
      throw new Invalid('Select an image or check the demo upload limit.')
    const key = random() + '.webp'
    try {
      const bytes = req.file.buffer
      const raster =
        bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255])) ||
        bytes
          .subarray(0, 8)
          .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) ||
        (bytes.toString('ascii', 0, 4) === 'RIFF' &&
          bytes.toString('ascii', 8, 12) === 'WEBP')
      if (!raster) throw Error()
      const photo = await sharp(bytes, { limitInputPixels: 20000000 })
        .rotate()
        .resize({
          width: 1800,
          height: 1800,
          fit: 'inside',
          withoutEnlargement: true,
        })
        .webp()
        .toBuffer()
      if (demo) res.locals.session.images.set(key, photo)
      else await writeFile('uploads/' + key, photo, { flag: 'wx' })
    } catch {
      throw new Invalid('Choose a valid photo under 20 megapixels.')
    }
    await write(res, (d) => {
      d.media.unshift('/uploads/' + key)
      log(d, 'media', actor, 'Added photo')
    })
  },
)
api.use((req, res) => res.sendStatus(404))
api.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
  if (err instanceof ZodError)
    return res.status(400).json({
      error: err.issues
        .map((i) => i.path.join('.') + ' ' + i.message)
        .slice(0, 3)
        .join(', '),
    })
  if (err instanceof Invalid || err instanceof multer.MulterError)
    return res.status(400).json({ error: err.message })
  res
    .status(500)
    .json({
      error: 'Could not complete the request. Check the data and retry.',
    })
})
if (demo)
  app.get('/uploads/:key', cookieParser(), (req, res) => {
    const photo = sessions
      .get(req.cookies.kem)
      ?.images.get(String(req.params.key))
    if (!photo) return res.sendStatus(404)
    res.set('Cache-Control', 'private, no-store').type('webp').send(photo)
  })
else
  app.use('/uploads', express.static('uploads'), (req, res) =>
    res.sendStatus(404),
  )
if (dev) {
  const { createServer } = await import('vite')
  app.use(
    (await createServer({ server: { middlewareMode: true }, appType: 'spa' }))
      .middlewares,
  )
} else {
  app.use(express.static('dist/client'))
  app.get('/{*path}', (req, res) =>
    res.sendFile('dist/client/index.html', { root: process.cwd() }),
  )
}
app.listen(Number(env.PORT || 3000), '0.0.0.0', () =>
  console.log(
    'Kushal Edu Mart ready',
    demo ? '(isolated preview)' : '(configured)',
  ),
)
