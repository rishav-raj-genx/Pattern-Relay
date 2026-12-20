import { chart, type Chart } from '../data/chart.ts'
import { width, height } from './chart.ts'

export function hypothetical(data: Chart): Chart {
  return chart(
    data.axis,
    data.series.map(({ name }, i) => ({
      name,
      points: data.series[i < 2 ? 1 - i : i].points,
    })),
  )
}

async function raster(source: string) {
  const image = new Image(width, height)
  image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(source)
  await image.decode()
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw Error('Canvas unavailable. Cannot compare images.')
  ctx.drawImage(image, 0, 0)
  return ctx.getImageData(0, 0, width, height).data
}

const cache = new Map<string, number>()
export async function difference(a: SVGSVGElement, b: SVGSVGElement) {
  const xml = new XMLSerializer()
  const sources = [a, b].map((node) => xml.serializeToString(node))
  const key = JSON.stringify(sources)
  const saved = cache.get(key)
  if (saved !== undefined) return saved
  const [left, right] = await Promise.all(sources.map(raster))
  let changed = 0
  for (let i = 0; i < left.length; i += 4) {
    if (
      left[i] !== right[i] ||
      left[i + 1] !== right[i + 1] ||
      left[i + 2] !== right[i + 2] ||
      left[i + 3] !== right[i + 3]
    )
      changed++
  }
  if (cache.size >= 8) cache.clear()
  cache.set(key, changed)
  return changed
}
