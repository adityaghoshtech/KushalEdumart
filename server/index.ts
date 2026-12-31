import express from 'express'
import { existsSync } from 'node:fs'
if (existsSync('.env')) process.loadEnvFile()
const { default: app, demo } = await import('./gateway.js')
const dev = import.meta.url.endsWith('.ts')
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
app.listen(Number(process.env.PORT || 3000), '0.0.0.0', () =>
  console.log(
    'Kushal Edu Mart ready',
    demo ? '(isolated preview)' : '(configured)',
  ),
)
