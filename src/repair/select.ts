import type { Chart, Styles } from '../data/chart.ts'
import { range, measure, counts, type Measurement } from '../model/chart.ts'
import { geometry, render, check } from '../render/chart.ts'
import { difference, hypothetical } from '../render/compare.ts'

const cache = new Map<string, Measurement>()
export function clearMeasurements() {
  cache.clear()
}
async function score(
  data: Chart,
  styles: Styles,
  print: boolean,
  signal?: AbortSignal,
) {
  signal?.throwIfAborted()
  const key = JSON.stringify([
    data,
    [...styles],
    print,
    render(data, styles, print).outerHTML,
  ])
  const hit = cache.get(key)
  if (hit) return hit
  await new Promise<void>((resolve) => setTimeout(resolve, 0))
  signal?.throwIfAborted()
  const result = await measure(
    data,
    styles,
    print,
    undefined,
    undefined,
    signal,
  )
  signal?.throwIfAborted()
  if (cache.size >= 24) cache.clear()
  cache.set(key, result)
  return result
}
export function edit(styles: Styles, changes: [string, string][]) {
  const next = new Map(styles)
  for (const [name, dash] of changes)
    next.set(name, { ...styles.get(name)!, dash, pins: true })
  return next
}
export async function select(
  data: Chart,
  styles: Styles,
  print: boolean,
  target: number,
  strict: boolean,
  signal?: AbortSignal,
) {
  const names = [...styles.keys()].sort()
  const before = await score(data, styles, print, signal)
  const base = counts(before)
  const original = { title: 'Original', styles, m: before, changed: 0 }
  const trials = [original]
  const covered = (m: Measurement) =>
    names.every((name) =>
      m.rows.some((r) => r.truth === name && r.learned === name),
    )
  const same = async (s: Styles) =>
    (await difference(
      render(data, s, print),
      render(hypothetical(data), s, print),
    )) === 0
  const blocked = await same(styles)
  const missing = names.some((n) => !before.rows.some((r) => r.truth === n))
  const pair = names
    .flatMap((a, i) =>
      names.slice(i + 1).map((b) => ({
        a,
        b,
        errors: before.rows.filter(
          (r) =>
            (r.truth === a && r.raw === b) || (r.truth === b && r.raw === a),
        ).length,
        identical: before.identical.includes(a) && before.identical.includes(b),
      })),
    )
    .sort(
      (a, b) =>
        Number(b.identical) - Number(a.identical) || b.errors - a.errors,
    )[0]
  let best = original
  if (!missing && (blocked || base.correct < base.eligible)) {
    const { a, b } = pair
    const options: [string, string][][] = [
      [[a, '12 6']],
      [[b, '12 6']],
      [[a, '5 5']],
      [[b, '5 5']],
      [
        [a, '16 5'],
        [b, '4 6'],
      ],
    ]
    for (const changes of options) {
      signal?.throwIfAborted()
      const next = edit(styles, changes)
      const lines = geometry(data).lines
      if (
        lines.some(
          (line) =>
            changes.some(([n]) => line.name === n) &&
            line.pixels.some(({ x, y }) =>
              lines.some((other) => {
                if (line === other) return false
                const [lo, hi] = range(other.pixels, x, 4)
                return lo <= y + 4 && hi >= y - 4
              }),
            ),
        )
      )
        continue
      if (
        changes.some(([n, d]) => styles.get(n)?.dash === d) ||
        (await same(next))
      )
        continue
      const sheet = render(data, next, print)
      await check(data, sheet, styles, target, strict)
      const m = await score(data, next, print, signal)
      const trial = {
        title: changes.map(([n, d]) => n + ' dash ' + d).join(' + '),
        styles: next,
        m,
        changed: changes.length,
      }
      trials.push(trial)
      const result = counts(m)
      if (
        result.wrong ||
        m.identical.length ||
        !covered(m) ||
        result.correct <= base.correct ||
        before.rows.some(
          (r, i) => r.learned === r.truth && m.rows[i].learned !== r.truth,
        )
      )
        continue
      if (
        best === original ||
        (trial.changed === best.changed &&
          result.correct > counts(best.m).correct)
      )
        best = trial
    }
  }
  const review =
    best === original &&
    (missing || blocked || !covered(before) || base.correct < base.eligible)
  return { best, trials, review, blocked }
}
export function recommendation(
  host: HTMLElement,
  result: Awaited<ReturnType<typeof select>>,
) {
  const { best, trials, review } = result
  const p = document.createElement('p')
  p.textContent = review
    ? 'Review needed · use the values table.'
    : best.changed
      ? best.title + ' with point marks · geometry and answer verified.'
      : 'Keep original.'
  host.append(p)
  for (const trial of trials) {
    const line = document.createElement('p'),
      a = counts(trial.m),
      b = counts(trial.m, 'palette')
    line.textContent =
      (best === trial ? 'Selected · ' : 'Rejected · ') +
      trial.title +
      ' · ' +
      a.correct +
      '/' +
      a.eligible +
      ' correct, ' +
      a.wrong +
      ' wrong. Palette ' +
      b.correct +
      '/' +
      b.eligible +
      '.'
    host.append(line)
  }
  const note = document.createElement('p')
  note.textContent =
    'Palette-only policy keeps the original because changing dashes cannot separate identical inks. Local validation only.'
  host.append(note)
}
