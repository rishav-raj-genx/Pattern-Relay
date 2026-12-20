import { test } from 'node:test'
import assert from 'node:assert/strict'
import { run } from '../scripts/browser-module.js'
test('validated repair, order, control and refusal', async (t) => {
  const results = await run(`
import {select} from './src/repair/select.ts'
import {counts} from './src/model/chart.ts'
import {samples,palette,chart} from './src/data/chart.ts'
window.experiment=async()=>{
const out=[]
for(const id of ['Quiz','Quiz','Control','Coincident']){
 const data=samples[id],styles=palette(data,id==='Control')
 const r=await select(out.length===1?chart(data.axis,[...data.series].reverse()):data,styles,true,80,false)
 out.push({id,winner:r.best.title,review:r.review,blocked:r.blocked,scores:r.trials.map(t=>[t.title,counts(t.m).correct,counts(t.m,'palette').correct,counts(t.m).wrong])})
}
return out}`)
  t.diagnostic(JSON.stringify(results))
  assert.ok(results[0].blocked)
  assert.notEqual(results[0].winner, 'Original')
  assert.equal(results[0].winner, results[1].winner)
  assert.equal(results[2].winner, 'Original')
  assert.equal(results[2].review, false)
  assert.equal(results[3].review, true)
})
test('built worksheet refreshes evidence and preserves original', async (t) => {
  const { createPreview } = await import('../scripts/server.js')
  const { once } = await import('node:events')
  const { chromium } = await import('playwright')
  const server = createPreview().listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  const browser = await chromium.launch()
  t.after(() => browser.close())
  const page = await browser.newPage()
  await page.goto('http://127.0.0.1:' + server.address().port)
  await page.click('#mode')
  await page.getByText('Inspect stroke evidence').click()
  const host = page.locator('#recognition')
  await host.getByText(/Selected · Cedar dash/).waitFor({ timeout: 5000 })
  assert.equal(await host.locator('img').count(), 3)
  const line = page.locator('#drawing [data-series="Cedar"]')
  const original = await line.getAttribute('d')
  assert.equal(await line.getAttribute('stroke-dasharray'), 'none')
  await page.click('#repair')
  await host.getByText(/16\/16 correct/).waitFor({ timeout: 5000 })
  assert.equal(await line.getAttribute('stroke-dasharray'), '12 6')
  assert.equal(await line.getAttribute('d'), original)
  await page.click('#repair')
  assert.equal(await line.getAttribute('stroke-dasharray'), 'none')
  assert.equal(await line.getAttribute('d'), original)
  await page.selectOption('#sample', 'Control')
  await host.getByText('Keep original.').waitFor({ timeout: 5000 })
  await page.selectOption('#sample', 'Coincident')
  await page.getByText(/Coincident lines hide/).waitFor({ timeout: 5000 })
  assert.ok(await page.isDisabled('#repair'))
})
