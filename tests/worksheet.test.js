import { build } from 'esbuild'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { chromium } from 'playwright'
import { createPreview } from '../scripts/server.js'

test('worksheet controls and evidence', async (t) => {
  const server = createPreview().listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  const browser = await chromium.launch()
  t.after(() => browser.close())
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('http://127.0.0.1:' + server.address().port)
  await page.click('#editor summary')
  const original = await page.textContent('#grid')
  const source = await page.inputValue('#csv')
  await page.setInputFiles('#file', {
    name: 'quiz.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(source),
  })
  await page.waitForFunction(
    () => document.querySelector('#sample').value === 'Custom',
  )
  assert.equal(await page.textContent('#grid'), original)
  await page.fill('#csv', source.replace('81', 'oops'))
  await page.click('#apply')
  assert.match(await page.textContent('#error'), /Row 5, Cedar/)
  assert.equal(await page.textContent('#grid'), original)
  await page.fill('#csv', source.replace('81', '79'))
  await page.click('#apply')
  assert.match(
    await page.textContent('#key'),
    /Cedar · 5 \/ Maple · 5 .*First: Cedar & Maple/,
  )
  await page.click('#undo')
  assert.equal(await page.textContent('#grid'), original)
  await page.click('#reset')
  assert.equal(await page.inputValue('#sample'), 'Quiz')
  await page.click('#check')
  await page.waitForSelector('#proof:not(:empty)')
  assert.match(
    await page.textContent('#proof'),
    /18 points match.*Cedar at 4 = 81/,
  )
  const line = page.locator('#drawing path[data-series=Cedar]')
  await line.evaluate((p) => p.setAttribute('stroke-dasharray', '6 4'))
  await page.click('#check')
  assert.equal(await page.textContent('#error'), '')
  await line.evaluate((p) =>
    p.setAttribute('d', p.getAttribute('d').replace('M104', 'M105')),
  )
  await page.click('#check')
  assert.match(await page.textContent('#error'), /Point check failed/)
  await page.click('#reset')
  await page.click('#mode')
  await page.click('#choices button:last-child')
  await page.waitForSelector('.counts:not(:empty)', { timeout: 4000 })
  const counts = await page.textContent('.counts')
  t.diagnostic(counts)
  assert.match(counts, /Colour [1-9]\d* · G8 photocopy 0 \(identical\)/)
  assert.match(
    await page.textContent('#demo'),
    /Original A · Cedar in week 4.*Hypothetical · Maple in week 4/s,
  )
  await page.click('#demo summary')
  assert.match(await page.textContent('#demo h3'), /Hypothetical/)
  await page.click('#blink')
  assert.equal(await page.textContent('#demo h3'), 'Original A')
  await page.check('#mono')
  assert.equal(await page.textContent('#grid'), original)
  await page.check('#dash')
  await page.waitForSelector('.counts:not(:empty)', { timeout: 4000 })
  t.diagnostic(await page.textContent('.counts'))
  assert.match(await page.textContent('.counts'), /G8 photocopy [1-9]/)
  const bundle = await build({
    stdin: {
      contents: `
    import {render} from './src/render/chart.ts'
    import {difference,hypothetical} from './src/render/compare.ts'
    import {quiz,palette,answer} from './src/data/chart.ts'
    window.challenge=async()=>{
      const other=hypothetical(quiz),styles=palette(quiz)
      const a=render(quiz,styles,true)
      const reordered=render(other,styles,true)
      const [first,second]=reordered.querySelectorAll('[data-key]')
      first.textContent='Maple'
      second.textContent='Cedar'
      const altered=new Map(styles)
      altered.set('Maple',{color:'#000000',dash:''})
      return [await difference(a,reordered),await difference(a,render(other,altered,true)),
        answer(quiz,80).first,answer(other,80).first,other.series[0].points===quiz.series[1].points]
    }`,
      resolveDir: process.cwd(),
    },
    bundle: true,
    write: false,
  })
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  const [legend, ink, ...control] = await page.evaluate(() =>
    window.challenge(),
  )
  t.diagnostic(`legend changed ${legend}, ink changed ${ink}`)
  assert.ok(legend > 0 && ink > 0)
  assert.deepEqual(control, [4, 4, false])
  await page.click('#repair')
  await page.waitForSelector('#repair:enabled')
  assert.match(await page.textContent('#finding'), /Cedar.*16\/16/)
  assert.match(await line.getAttribute('data-values'), /\[4,81\]/)
  const repaired = await page.innerHTML('#drawing')
  await page.getByText('Adjust lines').click()
  await page.selectOption('#pattern', '5 5')
  await page.check('#direct')
  await page.uncheck('#pins')
  await page.waitForSelector('#recognition img', { state: 'attached' })
  assert.match(
    await page.textContent('#recognition'),
    /Cedar dash 5 5, labelled.*18 points match/,
  )
  for (let i = 0; i < 3; i++) await page.click('#undo')
  assert.equal(await page.innerHTML('#drawing'), repaired)
  await page.click('#undo')
  assert.equal(await line.getAttribute('stroke-dasharray'), 'none')
  await page.selectOption('#sample', 'Coincident')
  await page.selectOption('#pattern', '5 5')
  await page.waitForFunction(
    () => document.querySelector('#finding').textContent.includes('Unresolved'),
    null,
    { timeout: 4000 },
  )
  await page.click('#reset')
  assert.equal(await page.textContent('#demo'), '')
  assert.equal(await page.textContent('#grid'), original)
  await page.setViewportSize({ width: 390, height: 820 })
  assert.equal(await page.evaluate(() => document.body.scrollWidth), 390)
  assert.deepEqual(errors, [])
})
