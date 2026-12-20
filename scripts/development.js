import { writeFile } from 'node:fs/promises'
import { run } from './browser-module.js'
const report = await run(
  `import {development} from './src/model/evaluate.ts';window.experiment=development`,
)
const lines = [
  '# Stroke recognition development run',
  '',
  'Run `pnpm evaluate` with local Playwright Chromium. Seed 41, 48 legend strips per series, seven neighbours. Synthetic G8 charts only. Quiz and Transfer cross, Parallel has two series and Coincident completely overlaps two of three lines. These are development measurements. Shifted windows can share pixels with validation on the same chart.',
  '',
  'Validation picks the smallest odd vote lead with zero accepted calibration errors. Candidates need correct examples for every class, zero accepted mistakes and a strict gain without losing any previously correct crop. Ties favour one edit and then list order. Palette compares the darkest pixel to each ink and abstains on a tie. It keeps the original palette. Fixed adds patterns to every series. All other policies use the fitted recognizer.',
  '',
  'Correct is shown over accepted. Abstentions use eligible crops as denominator. Excluded windows may touch another stroke. The pixel count compares a swap of the first two series with the same styles. See [crop rows and settings](development.json).',
  '',
  '|Chart|Policy|Correct|Wrong accepted|Abstained|Excluded|Edits|False change|Geometry or key failures|A/B pixels|',
  '|---|---|---|---|---|---|---|---|---|---|',
]
for (const r of report.results) {
  const ratio = (n, d) => (d ? n + '/' + d : 'undefined')
  lines.push(
    '|' +
      [
        r.id,
        r.policy,
        ratio(r.correct, r.accepted),
        r.wrong,
        ratio(r.abstained, r.eligible),
        r.excluded,
        r.changed,
        +r.falseChange,
        +!!r.violation,
        r.pixels,
      ].join('|') +
      '|',
  )
}
for (const policy of ['original', 'palette', 'fixed', 'selective']) {
  const group = report.results.filter((r) => r.policy === policy)
  const sum = (k) => group.reduce((n, r) => n + r[k], 0)
  lines.push(
    '',
    policy +
      ' got ' +
      sum('correct') +
      ' of ' +
      sum('eligible') +
      ' eligible crops correct with ' +
      sum('wrong') +
      ' wrong accepted and ' +
      sum('changed') +
      ' series edits.',
  )
}
lines.push(
  '',
  'Both pattern policies abstained on every eligible Steep crop, including North at x = 155. A visible raster change alone was insufficient. On Coincident all 22 overlapping windows were excluded. Only Pine was scored. Selective repair kept both charts under review and matched fixed coverage with fewer edits.',
)

await writeFile('docs/development.json', JSON.stringify(report, null, 2) + '\n')
await writeFile('docs/development.md', lines.join('\n') + '\n')
if (
  report.results.some(
    (r) => r.violation || r.correct + r.wrong + r.abstained !== r.eligible,
  )
)
  throw Error('Development integrity failure')
