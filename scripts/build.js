import { cp, readFile, rm, writeFile } from 'node:fs/promises'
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

const [html, css, mark, app] = await Promise.all(
  ['index.html', 'src/style.css', 'src/render/mark.js', 'app.js'].map(file =>
    readFile('dist/' + file, 'utf8'),
  ),
)
const standalone = html
  .replace('<link rel="stylesheet" href="./src/style.css" />', () => `<style>${css}</style>`)
  .replace('<script type="module" src="./src/render/mark.js"></script>', () => `<script type="module">${mark}</script>`)
  .replace('<script type="module" src="./app.js"></script>', () => `<script type="module">${app.replace(/<\/script/gi, '<\\/script')}</script>`)
  .replace(/<a href="\.\/simulator\/"[^]*?<\/a\s*>/, 'Pattern Relay · Offline worksheet')
await writeFile('dist/Pattern-Relay.html', standalone)
