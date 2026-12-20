export type Point = readonly [number, number]
export type Series = Readonly<{ name: string; points: readonly Point[] }>
export type Chart = Readonly<{ axis: string; series: readonly Series[] }>
export type Stroke = Readonly<{
  color: string
  dash: string
  pins?: boolean
  direct?: boolean
}>
export type Styles = ReadonlyMap<string, Stroke>

export function chart(axis: string, series: readonly Series[]): Chart {
  return Object.freeze({
    axis,
    series: Object.freeze(
      series.map(({ name, points }) =>
        Object.freeze({
          name,
          points: Object.freeze(
            points.map(([x, y]) => Object.freeze([x, y] as const)),
          ),
        }),
      ),
    ),
  })
}

function fixture(names: string[], rows: number[][]): Chart {
  return chart(
    'Week',
    names.map((name, i) => ({
      name,
      points: rows[i].map((y, j) => [j + 1, y]),
    })),
  )
}

const names = ['Cedar', 'Maple', 'Pine']
const cedar = [45, 57, 72, 81, 86, 90],
  maple = [70, 74, 76, 77, 82, 85],
  pine = [38, 43, 48, 56, 62, 73]
export const quiz = fixture(names, [cedar, maple, pine])
export const samples: Record<string, Chart> = {
  Quiz: quiz,
  Control: fixture(names, [cedar, [65, 66, 68, 69, 70, 71], pine]),
  Coincident: fixture(names, [cedar, cedar, pine]),
  Transfer: fixture(
    ['Delta', 'Bay', 'Reef'],
    [
      [60, 53, 82, 76, 88],
      [78, 73, 70, 84, 81],
      [32, 49, 42, 56, 58],
    ],
  ),
}

export function answer(data: Chart, threshold: number, strict = false) {
  const hits = data.series.map(({ name, points }) => ({
    name,
    x:
      points.find(([, y]) => (strict ? y > threshold : y >= threshold))?.[0] ??
      null,
  }))
  const first = Math.min(...hits.map((h) => h.x ?? Infinity))
  return {
    hits,
    first: first === Infinity ? null : first,
    winners: hits.filter((h) => h.x === first).map((h) => h.name),
  }
}

export function palette(data: Chart, control = false, dashed = false): Styles {
  const colors = [
    '#0066cc',
    control ? '#ce8300' : '#d31a2c',
    '#171717',
    '#887dbe',
  ]
  return new Map(
    data.series.map(({ name }, i) => [
      name,
      {
        color: colors[i],
        dash:
          i === 2
            ? '3 6'
            : i === 1 && (control || dashed)
              ? '12 6'
              : i === 3
                ? '8 4 2 4'
                : '',
      },
    ]),
  )
}
