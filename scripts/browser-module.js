import { build } from 'esbuild'
import { chromium } from 'playwright'
export async function run(source) {
  const bundle = await build({
    stdin: { contents: source, resolveDir: process.cwd() },
    bundle: true,
    write: false,
  })
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage()
    await page.route('https://local.test/', (route) =>
      route.fulfill({ contentType: 'text/html', body: '<html></html>' }),
    )
    await page.goto('https://local.test/')
    await page.addScriptTag({ content: bundle.outputFiles[0].text })
    return await page.evaluate(() => window.experiment())
  } finally {
    await browser.close()
  }
}
