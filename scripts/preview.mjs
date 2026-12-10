// Builds, then serves dist/ at http://localhost:5330 the way Caddy will: /<slug> redirects to /<slug>/, and
// unknown paths get 404.html. `npm run preview`.
import { createReadStream, existsSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, normalize } from 'node:path'
import { build } from './build.mjs'
import { DIST, PREVIEW_PORT } from './lib.mjs'

const { entries } = build()
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.woff2': 'font/woff2',
}

createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname)
  let file = normalize(join(DIST, path))
  if (!file.startsWith(DIST)) return send(404, join(DIST, '404.html'))
  if (existsSync(file) && statSync(file).isDirectory()) {
    if (!path.endsWith('/')) {
      res.writeHead(308, { Location: `${path}/` })
      return res.end()
    }
    file = join(file, 'index.html')
  }
  if (!existsSync(file)) return send(404, join(DIST, '404.html'))
  send(200, file)

  function send(status, f) {
    res.writeHead(status, { 'Content-Type': TYPES[extname(f)] ?? 'application/octet-stream', 'Cache-Control': 'no-cache' })
    createReadStream(f).pipe(res)
  }
}).listen(PREVIEW_PORT, '127.0.0.1', () => {
  console.log(`${entries.length} exploration(s) at http://localhost:${PREVIEW_PORT}/ (Ctrl+C to stop)`)
})
