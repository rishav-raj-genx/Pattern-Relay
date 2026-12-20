import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'
import { assets } from './assets.js'

const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' }

export function createPreview() {
  return createServer(async (request, response) => {
    const file = request.url.split('?')[0].slice(1).replace(/(^|\/)$/, '$1index.html')
    if (!assets.includes(file)) return response.writeHead(404).end()
    try {
      const data = await readFile(`dist/${file}`)
      response.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'text/plain' }).end(data)
    } catch (error) {
      console.error(error)
      response.writeHead(500).end('Cannot read build output')
    }
  })
}
