import { createPreview } from './server.js'

createPreview().listen(43187, '127.0.0.1', () => {
  process.stdout.write('Pattern Relay at http://127.0.0.1:43187/\n')
})
