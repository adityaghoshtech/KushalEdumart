// npm run build compiles the Express gateway separately from the public Vite assets.
import app from '../dist/server/gateway.js'

export default function handler(req, res) {
  // Depending on the runtime, the function receives the original URL or the rewrite
  // destination. Route only the two namespaces supported by the Express app.
  const url = new URL(req.url, 'http://localhost')
  const path =
    url.pathname === '/api/store'
      ? '/' + (url.searchParams.get('storePath') || '')
      : url.pathname
  if (
    !/^\/(gateway|uploads)\/[a-zA-Z0-9._/-]+$/.test(path) ||
    path.includes('..')
  ) {
    res.statusCode = 404
    res.end()
    return
  }
  req.url = path
  return app(req, res)
}
