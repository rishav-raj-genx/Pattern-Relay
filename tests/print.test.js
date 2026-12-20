import { mkdtemp, rm } from 'node:fs/promises'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { chromium } from 'playwright'
import { createPreview } from '../scripts/server.js'
import { pathToFileURL } from 'node:url'

test('edited worksheet, private import and offline exports', async (t) => {
  const server = createPreview().listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  const browser = await chromium.launch()
  t.after(() => browser.close())
  const context = await browser.newContext({
    viewport: { width: 1366, height: 768 },
  })
  const page = await context.newPage()
  page.setDefaultTimeout(5000)
  const errors = []
  context.on('weberror', (e) => errors.push(e.error().message))
  await page.goto('http://127.0.0.1:' + server.address().port)
  const dir = process.env.WORKSHEET_EVIDENCE
  const folder = await mkdtemp('dist/test-')
  t.after(() => rm(folder, { recursive: true, force: true }))
  if (dir) await page.screenshot({ path: dir + '/desktop.png' })
  const requests = []
  context.on('request', (r) => {
    if (/^https?:/.test(r.url())) requests.push(r.url())
  })
  const csv = (await page.inputValue('#csv')).replace('81', '79')
  await page.setInputFiles('#file', {
    name: 'local.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(csv),
  })
  await page.waitForFunction(
    () => document.querySelector('#sample').value === 'Custom',
  )
  await page.click('#mode')
  await page.click('#repair')
  await page.waitForSelector('#repair:enabled')
  await page.click('#check')
  await page.waitForSelector('#proof:not(:empty)')
  assert.match(
    await page.textContent('#proof'),
    /18 points match.*Cedar at 4 = 79/,
  )
  const repaired = await page.innerHTML('#drawing')
  await page.click('#undo')
  assert.notEqual(await page.innerHTML('#drawing'), repaired)
  await page.click('#repair')
  assert.equal(await page.innerHTML('#drawing'), repaired)
  for (const kind of ['student', 'teacher', 'download', 'svg']) {
    const file = ['download', 'svg'].includes(kind)
    const pending = file
      ? page.waitForEvent('download')
      : context.waitForEvent('page')
    await page.click('#export-' + kind)
    const result = await pending
    const view = file ? await context.newPage() : result
    if (file) {
      const path = folder + '/' + result.suggestedFilename()
      await result.saveAs(path)
      await view.goto(pathToFileURL(path).href)
    }
    await view.waitForLoadState()
    assert.equal(await view.locator('svg path[data-series]').count(), 3)
    assert.match(
      await view.locator('[data-series=Cedar]').getAttribute('data-values'),
      /\[4,79\]/,
    )
    if (kind !== 'teacher')
      assert.doesNotMatch(
        await view.content(),
        /First:|teacher|First qualifying|Cedar · 5/i,
      )
    else assert.match(await view.textContent('body'), /First: Cedar & Maple/)
    if (kind !== 'svg') {
      assert.equal(await view.locator('th[scope=row]').count(), 6)
      assert.equal(await view.locator('th[scope=col]').count(), 4)
      assert.equal(
        await view
          .locator('tbody tr:nth-child(4) td:first-of-type')
          .textContent(),
        '79',
      )
      const pdf = await view.pdf({
        preferCSSPageSize: true,
        path: dir ? dir + '/' + kind + '.pdf' : undefined,
      })
      assert.ok(pdf.length > 10000)
    }
    await view.close()
  }
  await page.locator('#drawing [data-series=Cedar]').evaluate((p) => p.remove())
  await page.click('#export-student')
  await page.waitForSelector('#error:not(:empty)')
  assert.match(await page.textContent('#error'), /Missing series/)
  assert.deepEqual(requests, [])
  assert.deepEqual(errors, [])
})

test('keyboard preview, rapid changes, phone and zoom reflow', async (t) => {
  const server = createPreview().listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  const browser = await chromium.launch()
  t.after(() => browser.close())
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  page.setDefaultTimeout(5000)
  const dir = process.env.WORKSHEET_EVIDENCE
  await page.goto('http://127.0.0.1:' + server.address().port)
  await page.focus('#mode')
  await page.keyboard.press('Enter')
  await page.selectOption('#sample', 'Transfer')
  await page.selectOption('#sample', 'Control')
  await page.waitForFunction(() =>
    document.querySelector('#finding').textContent.includes('Keep original'),
  )
  assert.equal(await page.isDisabled('#repair'), true)
  await page.selectOption('#sample', 'Quiz')
  await page.focus('#repair:enabled')
  await page.keyboard.press('Enter')
  await page.waitForSelector('#repair:enabled')
  const repaired = await page.innerHTML('#drawing')
  await page.keyboard.press('Enter')
  await page.waitForSelector('#repair:enabled')
  assert.notEqual(await page.innerHTML('#drawing'), repaired)
  await page.click('#repair')
  await page.waitForSelector('#repair:enabled')
  await page.click('#alternate summary')
  await page.waitForSelector('#separate svg')
  assert.equal(await page.locator('#separate [data-series]').count(), 3)
  await page.click('#alternate summary')
  for (const [width, height, zoom, name] of [
    [390, 844, 1, 'phone'],
    [1366, 768, 2, 'zoom'],
    [683, 384, 1, 'reflow'],
  ]) {
    await page.setViewportSize({ width, height })
    await page.evaluate((z) => {
      document.documentElement.style.zoom = String(z)
      window.scrollTo(0, 0)
    }, zoom)
    if (dir) await page.screenshot({ path: dir + '/' + name + '.png' })
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      name,
    )
  }
})
