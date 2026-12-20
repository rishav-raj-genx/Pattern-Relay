import {
  answer,
  chart,
  type Chart,
  type Styles,
  type Point,
} from '../data/chart.ts'
import { ink } from './ink.ts'

export const width = 840,
  height = 460
function label(value: number) {
  return String(value).length > 9 ? value.toExponential(3) : String(value)
}
export function geometry(data: Chart) {
  const xs = data.series[0].points.map((p) => p[0])
  const ys = data.series.flatMap((s) => s.points.map((p) => p[1]))
  const low = Math.min(...ys),
    high = Math.max(...ys)
  const min = low >= 0 && high <= 100 ? 0 : low,
    max = low >= 0 && high <= 100 ? 100 : high
  const x = (v: number) => 104 + 620 * ((v - xs[0]) / (xs.at(-1)! - xs[0]))
  const y = (v: number) => 380 - 280 * ((v - min) / (max - min))
  const lines = data.series.map(({ name, points }, i) => ({
    name,
    points,
    pixels: points.map(([a, b]) => ({ x: x(a), y: y(b) })),
    keyX: 36 + (i % 2) * 404,
    keyY: 30 + Math.floor(i / 2) * 34,
    d: points.map(([a, b], j) => (j ? 'L' : 'M') + x(a) + ' ' + y(b)).join(' '),
  }))
  const step = Math.ceil(
    xs.length / (xs.some((v) => label(v).length > 4) ? 6 : 12),
  )
  return {
    lines,
    left: x(xs[0]),
    right: x(xs.at(-1)!),
    bottom: y(min),
    top: y(max),
    horizontal: Array.from({ length: 6 }, (_, i) => {
      const value = i === 5 ? max : min + (max - min) * (i / 5)
      return { at: y(value), text: label(value) }
    }),
    vertical: xs
      .filter((_, i) => i % step === 0)
      .map((v) => ({ at: x(v), text: label(v) })),
  }
}

function svg<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number>,
  text?: string,
) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag)
  for (const [key, value] of Object.entries(attrs))
    node.setAttribute(key, String(value))
  if (text !== undefined) node.textContent = text
  return node
}

export function render(
  data: Chart,
  styles: Styles,
  print: boolean,
  only?: string,
) {
  const layout = geometry(data)
  const g = only
    ? {
        ...layout,
        lines: layout.lines
          .filter((line) => line.name === only)
          .map((line) => ({ ...line, keyX: 36, keyY: 30 })),
      }
    : layout
  const root = svg('svg', {
    width,
    height,
    viewBox: `0 0 ${width} ${height}`,
    role: 'img',
    'font-family': 'Arial, sans-serif',
    'font-size': 18,
    fill: '#252525',
  })
  root.append(
    svg('title', {}, data.axis + ' · ' + g.lines.map((s) => s.name).join(', ')),
    svg(
      'desc',
      {},
      'Recorded values connected in increasing horizontal order.',
    ),
    svg('rect', { width, height, fill: 'white' }),
  )
  for (const { at, text } of g.horizontal)
    root.append(
      svg('line', {
        x1: g.left,
        x2: g.right,
        y1: at,
        y2: at,
        stroke: '#bdbdbd',
      }),
      svg(
        'text',
        { x: g.left - 12, y: at + 6, 'text-anchor': 'end', 'font-size': 16 },
        text,
      ),
    )
  for (const { at, text } of g.vertical)
    root.append(
      svg('line', { x1: at, x2: at, y1: g.top, y2: g.bottom, stroke: '#ddd' }),
      svg('text', { x: at, y: g.bottom + 28, 'text-anchor': 'middle' }, text),
    )
  root.append(
    svg('path', {
      d: `M${g.left} ${g.top} V${g.bottom} H${g.right}`,
      stroke: '#444',
      fill: 'none',
    }),
    svg(
      'text',
      {
        x: (g.left + g.right) / 2,
        y: g.bottom + 62,
        'text-anchor': 'middle',
        'data-axis': '',
      },
      data.axis,
    ),
  )
  const pen = (name: string) => {
    const style = styles.get(name)
    if (!style) throw Error('Missing stroke for ' + name)
    return {
      stroke: ink(style.color, print),
      'stroke-width': 4,
      'stroke-dasharray': style.dash || 'none',
      fill: 'none',
      'stroke-linejoin': 'round',
    }
  }
  for (const { keyX: x, keyY: y, name } of g.lines)
    root.append(
      svg('line', { x1: x, x2: x + 60, y1: y, y2: y, ...pen(name) }),
      svg('text', { x: x + 74, y: y + 6, 'data-key': '' }, name),
    )
  for (const { name, keyX, keyY } of g.lines)
    if (styles.get(name)?.pins)
      for (const dx of [0, 30, 60])
        root.append(
          svg('circle', {
            cx: keyX + dx,
            cy: keyY,
            r: 2,
            fill: pen(name).stroke,
            'data-key-pin': '',
          }),
        )
  for (const { name, points, d, pixels } of [...g.lines].sort((a, b) =>
    a.d < b.d ? -1 : a.d > b.d ? 1 : 0,
  )) {
    const path = svg('path', {
      ...pen(name),
      d,
      'data-series': name,
      'data-values': JSON.stringify(points),
    })
    path.append(svg('title', {}, name))
    root.append(path)
    if (styles.get(name)?.pins)
      for (const { x, y } of pixels)
        root.append(
          svg('circle', { cx: x, cy: y, r: 2, fill: pen(name).stroke }),
        )
  }
  let last = 70
  const ends = g.lines
    .map(({ name, pixels }, i) => ({ name, index: i + 1, y: pixels.at(-1)!.y }))
    .sort((a, b) => a.y - b.y)
  for (const { name, index, y } of ends) {
    if (!styles.get(name)?.direct) continue
    last = Math.max(last + 22, y)
    const text = name.length > 7 ? '#' + index : name
    root.append(
      svg('line', {
        'data-direct': '',
        x1: g.right + 3,
        y1: y,
        x2: 748,
        y2: last,
        stroke: '#333',
      }),
      svg(
        'text',
        { 'data-direct': '', x: 752, y: last + 5, 'font-size': 15 },
        text,
      ),
    )
    if (text !== name)
      root.append(
        svg(
          'text',
          {
            'data-direct': '',
            x: g.lines[index - 1].keyX - 32,
            y: g.lines[index - 1].keyY + 5,
            'font-size': 15,
          },
          text,
        ),
      )
  }
  return root
}

function snapshot(root: SVGSVGElement, threshold: number, strict: boolean) {
  const paths = Array.from(
    root.querySelectorAll<SVGPathElement>('path[data-series]'),
  )
  const names = Array.from(
    root.querySelectorAll('[data-key]'),
    (node) => node.textContent!,
  )
  const positions = names.map((name) => {
    const p = paths.find((path) => path.dataset.series === name)
    if (!p) throw Error('Missing series ' + name)
    return {
      name,
      title: p.querySelector('title')?.textContent,
      d: p.getAttribute('d'),
      transform: p.getAttribute('transform'),
      points: JSON.parse(p.dataset.values!) as Point[],
    }
  })
  const data = chart(root.querySelector('[data-axis]')!.textContent!, positions)
  return {
    view: root.getAttribute('viewBox'),
    axes: Array.from(
      root.querySelectorAll(
        'line:not([stroke-dasharray],[data-direct]), path:not([data-series]), text:not([data-key],[data-direct])',
      ),
      (node) => node.outerHTML,
    ),
    title: root.querySelector('title')?.textContent,
    count: paths.length,
    positions,
    key: answer(data, threshold, strict),
  }
}
export async function check(
  data: Chart,
  actual: SVGSVGElement,
  styles: Styles,
  threshold: number,
  strict: boolean,
) {
  const reference = render(data, styles, false)
  const baseline = snapshot(reference, threshold, strict)
  const observed = snapshot(actual, threshold, strict)
  if (
    JSON.stringify(baseline) !== JSON.stringify(observed) ||
    JSON.stringify(observed.key) !==
      JSON.stringify(answer(data, threshold, strict))
  )
    throw Error('Point check failed. Geometry, labels or answers differ.')
  const bytes = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(JSON.stringify(data)),
  )
  const digest = Array.from(new Uint8Array(bytes), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('')
  const sample = observed.positions[0]
  const [x, y] = sample.points[Math.min(3, sample.points.length - 1)]
  return `${observed.positions.flatMap((s) => s.points).length} points match. Titles, coordinates and answers agree. ${sample.name} at ${x} = ${y}. SHA-256 ${digest}`
}
