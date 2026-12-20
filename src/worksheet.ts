import type { Chart, Styles } from './data/chart.ts'
import { check, render } from './render/chart.ts'

export function values(data: Chart) {
  const table = document.createElement('table')
  table.createCaption().textContent = 'Recorded values'
  const header = table.createTHead().insertRow()
  function heading(
    row: HTMLTableRowElement,
    text: string,
    scope: 'row' | 'col',
  ) {
    const th = document.createElement('th')
    th.scope = scope
    th.textContent = text
    row.append(th)
  }
  for (const name of [data.axis, ...data.series.map((s) => s.name)])
    heading(header, name, 'col')
  const body = table.createTBody()
  data.series[0].points.forEach(([x], i) => {
    const row = body.insertRow()
    heading(row, String(x), 'row')
    for (const series of data.series)
      row.insertCell().textContent = String(series.points[i][1])
  })
  return table
}

const printCSS = `
@page { size:A4 portrait; margin:15mm }
body{max-width:180mm;margin:auto;color:#171717;font:12pt/1.4 Arial,sans-serif;overflow-wrap:anywhere}
h1{font: bold 22pt Georgia}
header, tr {break-inside:avoid}
svg,table{width:100%;height:auto}
table{table-layout:fixed;border-collapse:collapse;text-align:right;font-size:11pt}
caption{text-align:left;font-weight:bold;margin:1em 0 .4em}
th,td{padding:4px;border-bottom:1px solid #bbb}
button{padding:10px;font:inherit;margin:1em 0}
@media print {button{display:none}}
`

interface Worksheet {
  data: Chart
  styles: Styles
  threshold: number
  strict: boolean
  source: string
  question: string
  key: string
  sheet: SVGSVGElement
}
export async function output(
  input: Worksheet,
  kind: 'student' | 'teacher' | 'svg' | 'download',
) {
  const { data, styles, threshold, strict, source, question, sheet } = input
  await check(data, sheet, styles, threshold, strict)
  if (!sheet.isConnected) return
  const graphic = render(data, styles, true)
  const teacher = kind === 'teacher'
  const doc = document.implementation.createHTMLDocument(
    teacher ? 'Teacher key' : 'Student worksheet',
  )
  doc.documentElement.lang = 'en'
  const charset = doc.createElement('meta')
  charset.setAttribute('charset', 'utf-8')
  const css = doc.createElement('style')
  css.textContent = printCSS
  doc.head.prepend(charset, css)
  const button = doc.createElement('button')
  button.textContent = 'Print or save PDF'
  button.setAttribute('onclick', 'window.print()')
  const header = doc.createElement('header')
  function line(tag: string, text: string) {
    const el = doc.createElement(tag)
    el.textContent = text
    header.append(el)
  }
  line('p', 'Pattern Relay · ' + doc.title + ' · ' + source)
  line('h1', question)
  header.append(graphic)
  line(
    'p',
    teacher
      ? 'First qualifying records · ' + input.key
      : 'Explain your answer. __________________________________',
  )
  doc.body.append(button, header, values(data))
  const svg = kind === 'svg'
  const contents = svg
    ? new XMLSerializer().serializeToString(graphic)
    : '<!doctype html>' + doc.documentElement.outerHTML
  const url = URL.createObjectURL(
    new Blob([contents], {
      type: svg ? 'image/svg+xml;charset=utf-8' : 'text/html;charset=utf-8',
    }),
  )
  const a = document.createElement('a')
  a.href = url
  if (svg || kind === 'download')
    a.download = svg ? 'chart.svg' : 'worksheet.html'
  else {
    a.target = '_blank'
    a.rel = 'noopener'
  }
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}
