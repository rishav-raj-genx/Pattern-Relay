import type { Styles } from '../data/chart.ts'
import { ink } from '../render/ink.ts'

export const w = 40,
  h = 20
export function canvas(width = w, height = h) {
  const el = document.createElement('canvas')
  el.width = width
  el.height = height
  const ctx = el.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw Error('Cannot sample strokes without canvas.')
  ctx.fillStyle = 'white'
  ctx.fillRect(0, 0, width, height)
  return ctx
}
function random(seed: number) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
function shuffle<T>(items: T[], rand: () => number) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[items[i], items[j]] = [items[j], items[i]]
  }
  return items
}
export function processStrip(
  source: HTMLCanvasElement,
  scale: number,
  blur: number,
  grey: boolean,
) {
  const small = canvas(Math.round(w * scale), Math.round(h * scale))
  small.filter = 'blur(' + blur + 'px)' + (grey ? ' grayscale(1)' : '')
  small.drawImage(source, 0, 0, small.canvas.width, small.canvas.height)
  const out = canvas()
  out.drawImage(small.canvas, 0, 0, w, h)
  return out.getImageData(0, 0, w, h)
}
export function features(image: ImageData) {
  let darkest = 0
  const rgb = [0, 0, 0],
    peaks: number[] = []
  let mass = 0
  for (let x = 0; x < w; x++) {
    let peak = 0,
      offset = 0
    for (let y = 0; y < h; y++) {
      const k = 4 * (y * w + x),
        d = image.data
      const dark = 255 - (d[k] + d[k + 1] + d[k + 2]) / 3
      if (dark > 255 - (d[darkest] + d[darkest + 1] + d[darkest + 2]) / 3)
        darkest = k
      if (dark > peak) {
        peak = dark
        offset = k
      }
      mass += dark
    }
    peaks.push(peak)
    if (peak > 80) rgb.forEach((v, i) => (rgb[i] = v + image.data[offset + i]))
  }
  const visible = peaks.filter((v) => v > 80).length
  const color = rgb.map((v) => v / Math.max(1, visible))
  const top = Math.max(...peaks)
  let gaps = 0,
    longest = 0,
    run = 0
  for (const v of peaks) {
    if (v < top * 0.55) {
      if (!run) gaps++
      longest = Math.max(longest, ++run)
    } else run = 0
  }
  return {
    visible,
    color: Array.from(image.data.slice(darkest, darkest + 3)),
    vector: [
      ...color,
      top,
      visible,
      gaps,
      longest,
      mass / Math.max(1, top * w),
    ],
  }
}
export function strips(
  styles: Styles,
  print: boolean,
  seed: number,
  count = 48,
) {
  const rand = random(seed),
    rows = []
  for (let i = 0; i < count; i++) {
    const angle = (rand() - 0.5) * 0.82,
      phase = rand() * 36,
      marker = rand() * 60,
      shift = rand() - 0.5,
      width = 3.6 + rand() * 0.8,
      scale = 0.8 + rand() * 0.45,
      blur = rand() * 0.55,
      grey = print && rand() < 0.5
    for (const [name, s] of shuffle([...styles], rand)) {
      const c = canvas()
      c.translate(w / 2, h / 2 + shift)
      c.rotate(angle)
      c.strokeStyle = ink(s.color, print)
      c.lineWidth = width
      c.setLineDash(s.dash ? s.dash.split(' ').map(Number) : [])
      c.lineDashOffset = phase
      c.beginPath()
      c.moveTo(-30, 0)
      c.lineTo(30, 0)
      c.stroke()
      // Occasional point marks are nuisance variation shared across classes.
      if (i % 4 === 0) {
        c.fillStyle = c.strokeStyle
        c.beginPath()
        c.arc(marker - 30, 0, 3, 0, 2 * Math.PI)
        c.fill()
      }
      rows.push({ name, image: processStrip(c.canvas, scale, blur, grey) })
    }
  }
  return shuffle(rows, rand)
}
type Rows = ReturnType<typeof strips>
const distance = (a: number[], b: number[]) =>
  a.reduce((sum, v, i) => sum + (v - b[i]) ** 2, 0)
export function fit(rows: Rows, permute = false) {
  const labels = rows.map((r) => r.name)
  if (permute) shuffle(labels, random(319))
  const raw = rows.map((r) => features(r.image))
  const stats = raw[0].vector.map((_, i) => {
    const mean = raw.reduce((s, r) => s + r.vector[i], 0) / raw.length
    const sd = Math.sqrt(
      raw.reduce((s, r) => s + (r.vector[i] - mean) ** 2, 0) / raw.length,
    )
    return { mean, sd: sd || 1 }
  })
  const normalize = (v: number[]) =>
    v.map((x, i) => (x - stats[i].mean) / stats[i].sd)
  const vectors = raw.map((r) => normalize(r.vector))
  return (image: ImageData) => {
    const f = features(image),
      query = normalize(f.vector)
    const near = vectors
      .map((v, i) => ({ name: labels[i], d: distance(v, query) }))
      .sort((a, b) => a.d - b.d)
    const votes = new Map<string, number>()
    for (const { name } of near.slice(0, 7))
      votes.set(name, (votes.get(name) ?? 0) + 1)
    const [[name, count], second] = [...votes].sort((a, b) => b[1] - a[1])
    return { ...f, name, count, margin: count - (second?.[1] ?? 0) }
  }
}
