import { counts, type Measurement } from './chart.ts'
import { canvas } from './legend.ts'
export function describe(host: HTMLElement, m: Measurement, names: string[]) {
  function paragraph(text: string) {
    const p = document.createElement('p')
    p.textContent = text
    host.append(p)
  }
  const a = counts(m),
    b = counts(m, 'palette')
  paragraph(
    `Chart validation · ${a.correct}/${a.eligible} correct, ${a.wrong} wrong, ${a.abstained} uncertain. Palette alone got ${b.correct}/${b.eligible}. Calibration used ${m.calibration} separate crops (minimum vote lead ${m.threshold > 7 ? 'unmet' : m.threshold}). ${m.excluded} excluded near overlaps across both sets. Crossings remain uncertain.`,
  )
  if (m.identical.length)
    paragraph(
      'Identical strokes · ' + m.identical.join(', ') + '. Identity withheld.',
    )
  for (const [i, name] of names.entries())
    for (const other of names.slice(i + 1)) {
      const pair = [name, other]
      const rows = m.rows.filter((r) => pair.includes(r.truth))
      paragraph(
        pair.join(' ↔ ') +
          ' · ' +
          rows.filter((r) => pair.includes(r.raw) && r.truth !== r.raw).length +
          '/' +
          rows.length +
          ' raw confusions before abstention',
      )
    }
  paragraph(
    'Anonymous chart crops · reference → prediction. Seven-neighbour votes are uncalibrated. Training used 48 simulated legend strips per line.',
  )
  for (const name of names) {
    const row = m.rows.find((r) => r.truth === name)
    if (!row) continue
    const c = canvas()
    c.putImageData(row.image, 0, 0)
    const img = new Image(100, 50)
    img.src = c.canvas.toDataURL()
    img.alt = 'Stroke sample for ' + name
    host.append(
      img,
      document.createTextNode(
        ' ' +
          name +
          ' → ' +
          (row.learned ?? 'uncertain') +
          ' (' +
          row.count +
          '/7 top votes)',
      ),
      document.createElement('br'),
    )
  }
}
