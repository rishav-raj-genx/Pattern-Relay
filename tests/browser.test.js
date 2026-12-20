import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { chromium } from 'playwright'
import { createPreview } from '../scripts/server.js'
import { exercise } from './simulator.js'

test('local shell and original simulator work side by side', async t => {
  const server = createPreview().listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  const origin = `http://127.0.0.1:${server.address().port}`
  const browser = await chromium.launch()
  t.after(() => browser.close())
  const context = await browser.newContext({ serviceWorkers: 'block' })
  const errors = []
  context.on('weberror', event => errors.push(event.error().message))
  context.on('response', response => {
    if (!response.ok()) errors.push(response.url())
  })
  await context.route('**/*', route => {
    if (new URL(route.request().url()).origin === origin) return route.continue()
    errors.push(route.request().url())
    return route.abort()
  })
  const shell = await context.newPage()
  await shell.goto(origin + '/')
  assert.equal(await shell.title(), 'Pattern Relay')
  assert.ok(await shell.locator('canvas').evaluate(c => c.getContext('2d').getImageData(1, 10, 1, 1).data[3]))
  const popup = context.waitForEvent('page')
  await shell.getByRole('link', { name: /original colour simulator/ }).click()
  const utility = await popup
  await exercise(utility)
  assert.equal(utility.url(), origin + '/simulator/')
  assert.equal(shell.url(), origin + '/')
  assert.deepEqual(errors, [])
})
