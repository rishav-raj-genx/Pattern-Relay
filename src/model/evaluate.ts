import {
  chart,
  samples,
  palette,
  type Chart,
  type Styles,
} from '../data/chart.ts'
import { edit, select } from '../repair/select.ts'
import { check, render } from '../render/chart.ts'
import { difference, hypothetical } from '../render/compare.ts'
import { measure, counts, type Plan } from './chart.ts'

export async function evaluate(
  id: string,
  data: Chart,
  control: boolean,
  plan: Plan,
) {
  if (plan.some((p) => p.calibrate))
    throw Error('Scoring crops cannot set vote thresholds.')
  const styles = palette(data, control)
  const { best, trials, review } = await select(data, styles, true, 80, false)
  const fixed = edit(
    styles,
    [...styles.keys()].map((n, i) => [
      n,
      ['14 5', '4 5', '9 4 2 4', '18 6'][i],
    ]),
  )
  const baseline = await measure(
    data,
    styles,
    true,
    plan,
    trials[0].m.threshold,
  )
  async function row(policy: string, s: Styles, threshold: number) {
    const result =
      s === styles ? baseline : await measure(data, s, true, plan, threshold)
    const sheet = render(data, s, true)
    let violation: string | null = null
    try {
      await check(data, sheet, styles, 80, false)
    } catch (error) {
      violation = String(error)
    }
    const changed = [...s].filter(
      ([n, v]) =>
        v.dash !== styles.get(n)?.dash || v.pins !== styles.get(n)?.pins,
    ).length
    const method = policy === 'palette' ? 'palette' : 'learned'
    const pixels = await difference(sheet, render(hypothetical(data), s, true))
    return {
      id,
      policy,
      ...counts(result, method),
      excluded: result.excluded,
      changed,
      falseChange: control && changed > 0,
      violation,
      pixels,
      threshold,
      review: policy === 'selective' ? review : null,
      rows: result.rows.map((r) => ({
        x: r.x,
        truth: r.truth,
        prediction: r[method],
      })),
    }
  }
  return [
    await row('original', styles, trials[0].m.threshold),
    await row('palette', styles, trials[0].m.threshold),
    await row('fixed', fixed, (await measure(data, fixed, true)).threshold),
    await row('selective', best.styles, best.m.threshold),
  ]
}
export async function development() {
  const parallel = chart(
    'Day',
    [0, 1].map((i) => ({
      name: ['East', 'West'][i],
      points: [34, 40, 42, 53, 58, 65].map((v, j) => [
        j + 1,
        v + i * (8 + (j % 2)),
      ]),
    })),
  )
  const steep = chart(
    'Round',
    [0, 1].map((i) => ({
      name: ['South', 'North'][i],
      points: Array.from({ length: 13 }, (_, j) => [
        j + 1,
        5 + 65 * (j % 2) + i * 25,
      ]),
    })),
  )
  const cases = {
    Steep: steep,
    Quiz: samples.Quiz,
    Control: samples.Control,
    Coincident: samples.Coincident,
    Parallel: parallel,
    Transfer: samples.Transfer,
  }
  const plan = Array.from({ length: 11 }, (_, i) => ({
    x: 155 + i * 51,
    scale: i % 2 ? 1.5 : 1.1,
    blur: i % 2 ? 0.4 : 0.62,
    resize: i % 2 ? 0.95 : 0.8,
    calibrate: false,
  }))
  const results = []
  for (const [id, data] of Object.entries(cases))
    results.push(...(await evaluate(id, data, id === 'Control', plan)))
  return { seed: 41, plan, results }
}
