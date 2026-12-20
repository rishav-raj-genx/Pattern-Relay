import { select, recommendation } from './repair/select.ts'
import { describe } from './model/view.ts'
import { demonstrate } from './demo.ts'
import { ink } from './render/ink.ts'
import { palette } from './data/chart.ts'
import { render, check } from './render/chart.ts'
let printMode = true
import { answer, quiz, samples, type Chart } from './data/chart.ts'
import { parse, csv, limit, numeric } from './data/csv.ts'

function ui<T extends HTMLElement = HTMLElement>(id: string): T {
  const node = document.getElementById(id)
  if (!node) throw Error('Missing control ' + id)
  return node as T
}
const sample = ui<HTMLSelectElement>('sample'),
  target = ui<HTMLInputElement>('target'),
  rule = ui<HTMLSelectElement>('rule')
const editor = ui<HTMLTextAreaElement>('csv'),
  file = ui<HTMLInputElement>('file')
type State = { data: Chart; label: string; threshold: number; strict: boolean }
const initial: State = {
  data: quiz,
  label: 'Quiz',
  threshold: 80,
  strict: false,
}
let current = initial,
  previous: State | undefined,
  revision = 0
for (const name of Object.keys(samples)) sample.add(new Option(name, name))
const custom = new Option('Custom CSV', 'Custom')
custom.disabled = true
sample.add(custom)
ui<HTMLAnchorElement>('template').href =
  'data:text/csv;charset=utf-8,' + encodeURIComponent(csv(quiz))

function change(next: State, remember = true) {
  revision++
  previous = remember ? current : undefined
  current = next
  ui('error').textContent = ''
  file.value = ''
  editor.value = csv(next.data)
  sample.value = next.label
  target.value = String(next.threshold)
  rule.selectedIndex = Number(next.strict)
  ui<HTMLButtonElement>('undo').disabled = !previous
  draw()
}
function fail(error: unknown) {
  ui('error').textContent =
    error instanceof Error ? error.message : String(error)
}
function load(text: string) {
  try {
    change({ ...current, label: 'Custom', data: parse(text) })
  } catch (error) {
    fail(error)
  }
}
ui('apply').onclick = () => load(editor.value)
file.onchange = async () => {
  const blob = file.files?.[0],
    token = ++revision
  if (!blob) return
  try {
    if (blob.size > limit) throw Error('CSV exceeds 100 KB.')
    const text = new TextDecoder('utf-8', { fatal: true }).decode(
      await blob.arrayBuffer(),
    )
    if (token === revision) load(text)
  } catch (error) {
    if (token === revision) fail(error)
  }
}
sample.onchange = () =>
  change({ ...current, label: sample.value, data: samples[sample.value] })
target.onchange = () => {
  try {
    change({ ...current, threshold: numeric(target.value, 'Threshold') })
  } catch (error) {
    target.value = String(current.threshold)
    fail(error)
  }
}
rule.onchange = () => change({ ...current, strict: rule.selectedIndex === 1 })
ui('reset').onclick = () => {
  printMode = true
  change(initial, false)
}
ui('undo').onclick = () => {
  if (previous) change(previous, false)
}

function draw() {
  const { data, label, threshold, strict } = current
  const result = answer(data, threshold, strict)
  const styles = palette(data, label === 'Control')
  const sheet = render(data, styles, printMode)
  ui('drawing').replaceChildren(sheet)
  const host = ui('recognition')
  host.textContent = 'Sampling strokes…'
  select(data, styles, printMode, threshold, strict)
    .then((result) => {
      if (sheet.isConnected) {
        host.replaceChildren()
        recommendation(host, result)
        if (result.best.changed) {
          const preview = render(data, result.best.styles, printMode)
          preview.style.width = '100%'
          preview.style.height = 'auto'
          host.append(preview)
        }
        const heading = document.createElement('strong')
        heading.textContent = 'Original stroke evidence'
        host.append(heading)
        describe(host, result.trials[0].m, [...styles.keys()])
      }
    })
    .catch((e: unknown) => {
      if (sheet.isConnected) {
        host.textContent = 'Recognition unavailable. Use the values table.'
        fail(e)
      }
    })
  ui('profile').textContent = printMode
    ? 'Photocopy · G8 simulation'
    : 'Colour original'
  ui('mode').textContent = printMode ? 'Show colour' : 'Show photocopy'
  ui('mode').onclick = () => {
    printMode = !printMode
    draw()
  }
  ui('proof').textContent = ''
  ui('check').onclick = async () => {
    ui('proof').textContent = ''
    ui('error').textContent = ''
    try {
      const proof = await check(data, sheet, styles, threshold, strict)
      if (sheet.isConnected) ui('proof').textContent = proof
    } catch (error) {
      fail(error)
    }
  }
  ui('source').textContent =
    label === 'Custom'
      ? 'Custom CSV · synthetic data only'
      : 'Synthetic weekly quiz scores (out of 100) · ' + label
  ui('question').textContent =
    `Which group first ${strict ? 'exceeded' : 'reached'} ${threshold} at a recorded ${data.axis.toLowerCase()}?`
  ui('key').textContent =
    result.hits.map((h) => h.name + ' · ' + (h.x ?? 'never')).join(' / ') +
    ' — First: ' +
    (result.winners.join(' & ') || 'never')
  const table = document.createElement('table')
  const row = table.insertRow()
  for (const name of [data.axis, ...data.series.map((s) => s.name)]) {
    const th = document.createElement('th')
    th.textContent = name
    row.append(th)
  }
  data.series[0].points.forEach(([x], i) => {
    const tr = table.insertRow()
    for (const value of [x, ...data.series.map((s) => s.points[i][1])])
      tr.insertCell().textContent = String(value)
  })
  ui('grid').replaceChildren(table)
  const demo = ui('demo'),
    choices = ui('choices'),
    response = ui('response')
  demo.replaceChildren()
  choices.replaceChildren()
  response.textContent = ''
  if (data === quiz && !strict && threshold === 80) {
    for (const name of ['Cedar', 'Maple']) {
      const choice = document.createElement('button')
      choice.textContent = name
      choice.onclick = () => {
        response.textContent =
          'You chose ' + name + '. Compare both possible keys below.'
        demonstrate(demo)
      }
      choices.append(choice)
    }
    const reveal = document.createElement('button')
    reveal.textContent = 'Reveal both originals ↓'
    reveal.onclick = () => {
      demonstrate(demo)
      demo.scrollIntoView({ block: 'start' })
    }
    choices.append(reveal)
  } else {
    response.textContent =
      'G8 stroke inks · ' +
      Array.from(
        styles,
        ([name, s]) =>
          name + ' ' + ink(s.color, true) + (s.dash ? ' dashed' : ' solid'),
      ).join(' / ')
    if (
      data.series.some((s, i) =>
        data.series
          .slice(i + 1)
          .some((t) => JSON.stringify(t.points) === JSON.stringify(s.points)),
      )
    )
      response.textContent +=
        '. Coincident lines hide each other. Use the table.'
  }
}
change(initial, false)
