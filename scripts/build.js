import { cp, rm } from 'node:fs/promises'
import { assets } from './assets.js'

await rm('dist', { recursive: true, force: true })
for (const file of assets) await cp(file, `dist/${file}`)
