import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'

export async function exercise(page) {
  const canvas = (id) => page.locator(id).evaluate(element => element.toDataURL().split(',')[1])
  await page.click('#sampleBtn')
  await page.locator('#downloadBtn:enabled').waitFor()
  const sample = await canvas('#originalCanvas')
  await page.setInputFiles('#imageInput', {
    name: 'chart.png', mimeType: 'image/png', buffer: Buffer.from(sample, 'base64')
  })
  await page.getByText('Loaded: chart.png', { exact: true }).waitFor()
  assert.equal(await canvas('#simCanvas'), sample)
  const outputs = new Set([sample])
  for (const mode of ['protanopia', 'deuteranopia', 'tritanopia', 'achromatopsia']) {
    await page.click(`[data-mode="${mode}"]`)
    assert.equal(await canvas('#originalCanvas'), sample)
    const output = await canvas('#simCanvas')
    outputs.add(output)
    const download = page.waitForEvent('download')
    await page.click('#downloadBtn')
    const file = await download
    assert.equal(file.suggestedFilename(), `simulated-${mode}.png`)
    assert.equal(await readFile(await file.path(), 'base64'), output)
  }
  assert.equal(outputs.size, 5)
  return createHash('sha256').update([...outputs].join('|')).digest('hex')
}
