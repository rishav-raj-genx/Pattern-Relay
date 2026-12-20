import { test } from 'node:test'
import assert from 'node:assert/strict'
import { quiz, samples, answer, palette } from '../src/data/chart.ts'
import { ink } from '../src/render/ink.ts'

test('recorded hits, strict threshold and synthetic controls', () => {
  assert.deepEqual(answer(quiz, 80), {
    hits: [
      { name: 'Cedar', x: 4 },
      { name: 'Maple', x: 5 },
      { name: 'Pine', x: null },
    ],
    first: 4,
    winners: ['Cedar'],
  })
  assert.equal(answer(quiz, 81, true).first, 5)
  assert.equal(answer(quiz, 91).first, null)
  assert.deepEqual(answer(samples.Coincident, 80).winners, ['Cedar', 'Maple'])
  assert.equal(answer(samples.Transfer, 80).first, 3)
  const inks = (data) =>
    Array.from(palette(data, data === samples.Control).values(), (s) =>
      ink(s.color, true),
    )
  assert.deepEqual(inks(quiz).slice(0, 2), ['rgb(83,83,83)', 'rgb(83,83,83)'])
  assert.equal(new Set(inks(samples.Control)).size, 3)
  assert.equal(
    new Set(Object.values(samples).map((d) => JSON.stringify(d))).size,
    4,
  )
})

import { csv, parse } from '../src/data/csv.ts'
test('CSV round trip, quoting and validation', () => {
  const source = csv(quiz)
  const copy = parse(source)
  assert.deepEqual(copy, quiz)
  assert.throws(() => {
    copy.series[0].points[0][1] = 7
  })
  assert.equal(
    parse(source.replace('Cedar', '"One, ""two"""')).series[0].name,
    'One, "two"',
  )
  for (const bad of ['Maple', '<svg>', '=SUM(A1)', '"oops', '', 'x'.repeat(25)])
    assert.throws(() => parse(source.replace('Cedar', bad)))
  for (const bad of ['', 'Infinity', '1e999', 'no', '2,2'])
    assert.throws(() => parse(source.replace('45', bad)), /row 2/i)
  for (const bad of ['1', '0'])
    assert.throws(
      () => parse(source.replace('2,57', bad + ',57')),
      /increasing/,
    )
  assert.throws(() => parse('x,a,b\n1,1,1\n2,1,1\n3,1,1'), /constant/)
  assert.throws(() => parse('x'.repeat(100001)), /100 KB/)
  assert.equal(answer(parse(source.replace('81', '79.9999999')), 80).first, 5)
})
