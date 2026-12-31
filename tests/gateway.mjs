import { strict as assert } from 'node:assert'
import { randomBytes } from 'node:crypto'
import { spawn } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { once } from 'node:events'
import { request } from 'playwright'
const password = randomBytes(32).toString('hex')
const port = process.env.TEST_PORT || '3110'
const server = spawn(process.execPath, ['dist/server/index.js'], {
  env: {
    ...process.env,
    PORT: port,
    ADMIN_USER: 'test',
    ADMIN_PASSWORD: password,
    MONGODB_URI: '',
    PUBLIC_ORIGIN: '',
  },
  stdio: ['ignore', 'pipe', 'inherit'],
})
try {
  await once(server.stdout, 'data')
  const api = await request.newContext({
    baseURL: 'http://127.0.0.1:' + port + '/gateway/',
    extraHTTPHeaders: { 'X-KEM': '1' },
  })
  const get = async (path) => (await api.get(path)).json()
  const post = (path, data) => api.post(path, { data })
  assert.equal((await get('catalogue')).demo, false)
  assert.equal((await post('login', { sandbox: true })).status(), 401)
  assert.equal(
    (await post('login', { username: 'test', password })).status(),
    200,
  )
  const state = await api.storageState()
  assert(state.cookies.some((x) => x.httpOnly && x.sameSite === 'Lax'))
  let db = await get('admin')
  async function change(module, values, remove = false) {
    const r = await post('admin/save', {
      version: db.version,
      module,
      values,
      remove,
    })
    if (!r.ok()) throw Error(await r.text())
    db = await r.json()
  }
  const cat = {
    ...db.categories[0],
    name: 'Sketch Pads',
    slug: 'sketch-pads',
    id: 'cat99',
    parent: db.categories[0].id,
  }
  await change('categories', [cat])
  const p = {
    ...db.products[0],
    name: 'Test Pad',
    id: 'test',
    category: cat.id,
    slug: 'test-pad',
    variants: [{ ...db.products[0].variants[0], sku: 'TEST-01' }],
  }
  await change('products', [p])
  assert((await get('catalogue')).data.products.some((x) => x.id === p.id))
  await change('products', [{ ...p, archived: true }])
  assert(!(await get('catalogue')).data.products.some((x) => x.id === p.id))
  await change('products', [p], true)
  await change('categories', [cat], true)
  assert.equal(
    (
      await api.post('admin/media', {
        multipart: {
          image: {
            name: 'invalid.png',
            mimeType: 'image/png',
            buffer: Buffer.from('invalid'),
          },
        },
      })
    ).status(),
    400,
  )
  const uploaded = await api.post('admin/media', {
    multipart: {
      image: {
        name: 'photo.webp',
        mimeType: 'image/webp',
        buffer: await readFile('public/images/cat1.webp'),
      },
    },
  })
  assert.equal(uploaded.status(), 200)
  db = await uploaded.json()
  assert.match(db.media[0], /^\/uploads\/.+\.webp$/)
  await change('media', [db.media[0]], true)
  await post('logout', {})
  assert.equal((await api.get('admin')).status(), 401)
  console.log(
    'Configured sign-in, cookie, access control, CRUD, publication, media and logout checks passed',
  )
  await api.dispose()
} finally {
  server.kill()
}
