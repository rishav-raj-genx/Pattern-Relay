import Papa from 'papaparse'
import { chart, type Chart } from './chart.ts'

export const limit = 100000
export function csv(data: Chart): string {
  return Papa.unparse(
    [
      [data.axis, ...data.series.map((s) => s.name)],
      ...data.series[0].points.map(([x], i) => [
        x,
        ...data.series.map((s) => s.points[i][1]),
      ]),
    ],
    { escapeFormulae: /^[=+@\-\t\r]/ },
  )
}

export function numeric(value: string, where: string): number {
  if (!value.trim()) throw Error(where + ' is missing.')
  if (
    !/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(value.trim()) ||
    !Number.isFinite(Number(value))
  )
    throw Error(where + ' needs a finite number.')
  return Number(value)
}

export function parse(text: string): Chart {
  if (new TextEncoder().encode(text).length > limit)
    throw Error('CSV exceeds 100 KB.')
  const source = text.replace(/^\uFEFF/, '').replace(/(?:\r\n?|\n)$/, '')
  const result = Papa.parse<string[]>(source, { delimiter: ',' })
  if (
    result.errors.length ||
    source
      .split(/\r\n?|\n/)
      .some(
        (line) =>
          !/^(?:"(?:[^"]|"")*"|[^",]*)(?:,(?:"(?:[^"]|"")*"|[^",]*))*$/.test(
            line,
          ),
      )
  )
    throw Error('Invalid CSV quoting. Double embedded quotes.')
  const [header, ...rows] = result.data
  if (!header || header.length < 3 || header.length > 5)
    throw Error('Use one x column and 2–4 series.')
  const labels = header.map((s) => s.trim())
  if (
    labels.some((s) => !s || s.length > 24 || /^[=+@-]|[<>\x00-\x1f]/.test(s))
  )
    throw Error(
      'Use plain labels of 1–24 characters without markup or formula prefixes.',
    )
  if (new Set(labels.map((s) => s.toLowerCase())).size !== labels.length)
    throw Error('Column labels must be unique.')
  if (rows.length < 3 || rows.length > 40) throw Error('Provide 3–40 rows.')
  const values = rows.map((row, i) => {
    if (row.length !== labels.length)
      throw Error('Wrong column count in row ' + (i + 2) + '.')
    return row.map((cell, j) => numeric(cell, `Row ${i + 2}, ${labels[j]}`))
  })
  const ys = values.flatMap((row) => row.slice(1))
  if (Math.max(...ys) === Math.min(...ys))
    throw Error('The y domain is constant.')
  if (
    !Number.isFinite(Math.max(...ys) - Math.min(...ys)) ||
    !Number.isFinite(values.at(-1)![0] - values[0][0])
  )
    throw Error('Numeric range too wide to plot.')
  values.forEach(([x], i) => {
    if (i && values[i - 1][0] >= x)
      throw Error(`Row ${i + 2} needs a unique, increasing x value.`)
  })
  return chart(
    labels[0],
    labels
      .slice(1)
      .map((name, i) => ({
        name,
        points: values.map((row) => [row[0], row[i + 1]]),
      })),
  )
}
