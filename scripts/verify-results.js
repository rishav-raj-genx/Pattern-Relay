import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const { results, cases, plan } = JSON.parse(
  await readFile(process.argv[2] ?? 'docs/heldout.json', 'utf8'),
)
const ratio = (a, b) => b ? a + '/' + b : 'undefined'
for (const policy of ['original', 'palette', 'fixed', 'selective']) {
  const group = results.filter(r => r.policy === policy)
  assert.deepEqual(group.map(r => r.id), Object.keys(cases))
  for (const r of group) {
    const { rows, id } = r
    const accepted = rows.filter(c => c.prediction !== null)
    const correct = accepted.filter(c => c.prediction === c.truth).length
    assert.equal(r.eligible, rows.length)
    assert.equal(r.accepted, accepted.length)
    assert.equal(r.correct, correct)
    assert.equal(r.wrong, accepted.length - correct)
    assert.equal(r.abstained, rows.length - accepted.length)
    assert.equal(r.excluded, plan.length * Object.keys(cases[id]).length - rows.length)
    assert.equal(r.violation, null)
    assert.equal(r.falseChange, id === 'Control' && r.changed > 0)
    const base = results.find(a => a.id === id && a.policy === 'original')
    const locations = a => a.rows.map(c => [c.x, c.truth])
    assert.deepEqual(locations(r), locations(base))
    if (id === 'Overlap') {
      assert.equal(rows.length, 0)
      assert.equal(r.pixels, 0)
      if (policy === 'selective') assert.ok(r.review && !r.changed)
    }
  }
  const sum = key => group.reduce((n, r) => n + Number(r[key]), 0)
  process.stdout.write([policy, ratio(sum('correct'),sum('eligible')),
    ratio(sum('wrong'),sum('accepted')), ratio(sum('abstained'),sum('eligible')),
    sum('excluded'),sum('falseChange'),sum('changed')/group.length,
    sum('violation'),group.map(r => r.pixels).join('/')].join(' | ')+'\n')
}
