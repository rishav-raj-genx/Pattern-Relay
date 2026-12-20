import type { Chart, Styles } from '../data/chart.ts'
import { geometry, render, width, height } from '../render/chart.ts'
import { ink } from '../render/ink.ts'
import { canvas, fit, strips, processStrip, w, h } from './legend.ts'

type Pixel = { x: number; y: number }
export function range(points: Pixel[], x: number, r: number) {
  const ys: number[] = []
  points.slice(1).forEach((b, i) => {
    const a = points[i]
    if (a.x > x + r || b.x < x - r) return
    for (const at of [Math.max(a.x, x - r), Math.min(b.x, x + r)])
      ys.push(a.y + ((b.y - a.y) * (at - a.x)) / (b.x - a.x))
  })
  return [Math.min(...ys), Math.max(...ys)]
}
async function layer(root: SVGSVGElement, scale: number) {
  root
    .querySelectorAll('text,line,[data-key-pin],path:not([data-series])')
    .forEach((el) => el.remove())
  const image = new Image()
  image.src =
    'data:image/svg+xml;charset=utf-8,' +
    encodeURIComponent(new XMLSerializer().serializeToString(root))
  await image.decode()
  const ctx = canvas(width * scale, height * scale)
  ctx.drawImage(image, 0, 0, width * scale, height * scale)
  return ctx.canvas
}
export const validation = Array.from({ length: 12 }, (_, i) => ({
  x: 130 + 51 * i,
  scale: i % 2 ? 1.25 : 1,
  blur: [0.1, 0.35, 0.5][i % 3],
  resize: i % 2 ? 0.86 : 1.08,
  calibrate: i % 4 === 1,
}))
export type Plan = typeof validation
export async function measure(
  data: Chart,
  styles: Styles,
  print: boolean,
  plan: Plan = validation,
  cutoff?: number,
  signal?: AbortSignal,
) {
  const { lines } = geometry(data)
  const layers = new Map<number, HTMLCanvasElement>()
  for (const scale of new Set(plan.map((p) => p.scale))) {
    signal?.throwIfAborted()
    layers.set(scale, await layer(render(data, styles, print), scale))
  }
  signal?.throwIfAborted()
  const keys = [...styles].map(([name, s]) => {
    const c = canvas()
    c.fillStyle = ink(s.color, print)
    c.fillRect(0, 0, 1, 1)
    return {
      name,
      dash: s.dash,
      color: Array.from(c.getImageData(0, 0, 1, 1).data.slice(0, 3)),
    }
  })
  const identical = new Set(
    keys
      .filter((a) =>
        keys.some(
          (b) =>
            a !== b && a.dash === b.dash && String(a.color) === String(b.color),
        ),
      )
      .map((a) => a.name),
  )
  const predict = fit(strips(styles, print, 41))
  const crops: {
    x: number
    truth: string
    image: ImageData
    raw: string
    margin: number
    count: number
    visible: number
    palette: string | null
    calibrate: boolean
  }[] = []
  let excluded = 0
  for (const { x, scale, blur, resize, calibrate } of plan) {
    for (const line of lines) {
      const [y] = range(line.pixels, x, 0)
      if (
        !Number.isFinite(y) ||
        lines.some((other) => {
          if (line === other) return false
          const [lo, hi] = range(other.pixels, x, w / 2 + 4)
          return lo <= y + h / 2 + 4 && hi >= y - h / 2 - 4
        })
      ) {
        excluded++
        continue
      }
      const c = canvas()
      c.drawImage(
        layers.get(scale)!,
        (x - w / 2) * scale,
        (y - h / 2) * scale,
        w * scale,
        h * scale,
        0,
        0,
        w,
        h,
      )
      const image = processStrip(c.canvas, resize, blur, false)
      const { name, margin, count, visible, color } = predict(image)
      const nearest = keys
        .map((k) => ({
          name: k.name,
          d: Math.hypot(...k.color.map((v, i) => v - color[i])),
        }))
        .sort((a, b) => a.d - b.d)
      const palette =
        nearest[0].d === nearest[1].d || visible < 10 ? null : nearest[0].name
      crops.push({
        x,
        truth: line.name,
        image,
        raw: name,
        margin,
        count,
        visible,
        palette,
        calibrate,
      })
    }
  }
  const accept = (r: (typeof crops)[number], m: number) =>
    r.visible >= 10 && !identical.has(r.raw) && r.margin >= m ? r.raw : null
  const calibration = crops.filter((r) => r.calibrate)
  const threshold =
    cutoff ??
    [1, 3, 5, 7].find(
      (m) =>
        calibration.length &&
        calibration.every((r) => !accept(r, m) || accept(r, m) === r.truth),
    ) ??
    8
  const rows = crops
    .filter((r) => !r.calibrate)
    .map((r) => ({ ...r, learned: accept(r, threshold) }))
  return {
    rows,
    threshold,
    excluded,
    calibration: calibration.length,
    identical: [...identical],
  }
}
export type Measurement = Awaited<ReturnType<typeof measure>>
export function counts(
  { rows }: Measurement,
  method: 'learned' | 'palette' = 'learned',
) {
  const accepted = rows.filter((r) => r[method] !== null)
  const correct = accepted.filter((r) => r[method] === r.truth).length
  return {
    correct,
    accepted: accepted.length,
    eligible: rows.length,
    wrong: accepted.length - correct,
    abstained: rows.length - accepted.length,
  }
}
