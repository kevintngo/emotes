import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'

const files = new Set([
  '/examples/three.html',
  '/examples/three.js',
  '/pack/Emotes.glb',
  '/pack/Props.glb',
  '/pack/catalog.json',
])
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.glb': 'model/gltf-binary',
}
export function demo(port = 0) {
  const server = createServer(async (req, res) => {
    try {
      const path = new URL(req.url, 'http://localhost').pathname
      if (path === '/') {
        res.writeHead(302, { Location: '/examples/three.html' }).end()
        return
      }
      const module = /^\/node_modules\/three\/(?:build|examples\/jsm)\/[\w./-]+\.js$/.test(path)
      if (!files.has(path) && !module) {
        res.writeHead(404).end()
        return
      }
      const data = await readFile(new URL('..' + path, import.meta.url))
      res.writeHead(200, { 'Content-Type': types[extname(path)], 'Content-Length': data.length })
      res.end(data)
    } catch {
      res.writeHead(404).end()
    }
  })
  return server.listen(port, '127.0.0.1')
}
if (import.meta.main) {
  const server = demo(Number(process.argv[2] ?? 4173))
  server.once('listening', () => console.log('Open http://127.0.0.1:' + server.address().port + '/'))
}
