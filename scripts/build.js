import { cp, rm } from 'node:fs/promises'
import { assets } from './assets.js'

await rm('dist', { recursive: true, force: true })
for (const file of assets.filter((file) => file !== 'app.js'))
  await cp(file, `dist/${file}`)
import { build } from 'esbuild'
await build({
  entryPoints: ['src/app.ts'],
  bundle: true,
  format: 'esm',
  outfile: 'dist/app.js',
})
