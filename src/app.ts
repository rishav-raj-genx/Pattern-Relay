import { values, output } from './worksheet.ts'
import { select, recommendation, clearMeasurements } from './repair/select.ts'
import { describe } from './model/view.ts'
import { demonstrate } from './demo.ts'

import { palette } from './data/chart.ts'
import { render, check } from './render/chart.ts'
import { counts } from './model/chart.ts'
import type { Styles } from './data/chart.ts'
import { answer, quiz, samples, type Chart } from './data/chart.ts'
import { parse, csv, limit, numeric } from './data/csv.ts'

let printMode = false
let compare = false
let pending: AbortController | undefined
const repair = ui<HTMLButtonElement>('repair')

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
type State = {
  data: Chart
  label: string
  threshold: number
  strict: boolean
  styles?: Styles
}
const initial: State = {
  data: quiz,
  label: 'Quiz',
  threshold: 80,
  strict: false,
}
let current = initial,
  revision = 0
for (const name of Object.keys(samples)) sample.add(new Option(name, name))
const custom = new Option('Custom CSV', 'Custom')
custom.disabled = true
sample.add(custom)
ui<HTMLAnchorElement>('template').href =
  'data:text/csv;charset=utf-8,' + encodeURIComponent(csv(quiz))

const historyStack: State[] = []
function change(next: State, remember = true) {
  revision++
  if (remember) {
    historyStack.push(current)
    if (historyStack.length > 30) historyStack.shift()
  }
  compare = false
  current =
    !remember || next.data === current.data
      ? next
      : { ...next, styles: undefined }
  ui<HTMLDetailsElement>('teacher').open = false
  ui('error').textContent = ''
  file.value = ''
  editor.value = csv(next.data)
  sample.value = next.label
  target.value = String(next.threshold)
  rule.selectedIndex = Number(next.strict)
  ui<HTMLButtonElement>('undo').disabled = !historyStack.length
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
  printMode = false
  historyStack.length = 0
  clearMeasurements()
  change(initial, false)
}
ui('undo').onclick = () => {
  const previous = historyStack.pop()
  if (previous) change(previous, false)
}

function controls(styles: Styles) {
  const line = ui<HTMLSelectElement>('line'),
    pattern = ui<HTMLSelectElement>('pattern'),
    pins = ui<HTMLInputElement>('pins'),
    direct = ui<HTMLInputElement>('direct')
  const selected = line.value
  line.replaceChildren(
    ...Array.from(styles.keys(), (name) => new Option(name, name)),
  )
  if (styles.has(selected)) line.value = selected
  function sync() {
    const stroke = styles.get(line.value)!
    pattern.value = stroke.dash
    pins.checked = !!stroke.pins
    direct.checked = !!stroke.direct
  }
  line.onchange = sync
  sync()
  pattern.onchange =
    pins.onchange =
    direct.onchange =
      () => {
        const edited = new Map(styles)
        edited.set(line.value, {
          ...styles.get(line.value)!,
          dash: pattern.value,
          pins: pins.checked,
          direct: direct.checked,
        })
        printMode = true
        change({ ...current, styles: edited })
      }
}
function draw() {
  pending?.abort()
  pending = new AbortController()
  const { signal } = pending
  const { data, label, threshold, strict } = current
  const result = answer(data, threshold, strict)
  const base = palette(data, label === 'Control')
  const styles = compare ? base : (current.styles ?? base)
  controls(styles)
  const sheet = render(data, styles, printMode)
  ui('drawing').classList.toggle('compact', label !== 'Custom')
  ui('separate').classList.toggle('compact', label !== 'Custom')
  ui('drawing').replaceChildren(sheet)
  const alternative = ui<HTMLDetailsElement>('alternate')
  const showSeparate = () => {
    const separate = ui('separate')
    separate.replaceChildren()
    if (!alternative.open) return
    for (const { name } of data.series) {
      const plot = render(data, styles, printMode, name)
      separate.append(plot)
    }
  }
  alternative.ontoggle = showSeparate
  showSeparate()
  const host = ui('recognition'),
    finding = ui('finding')
  host.textContent = ''
  ui('result').hidden = !printMode
  repair.disabled = true
  repair.textContent = current.styles
    ? compare
      ? 'Show edited print'
      : 'Compare original'
    : 'Repair for print'
  if (printMode) {
    finding.textContent = 'Checking printed strokes…'
    select(data, styles, true, threshold, strict, signal)
      .then(async (result) => {
        const proof = await check(data, sheet, base, threshold, strict)
        if (signal.aborted) return
        const { best, review, trials } = result
        const m = trials[0].m
        const score = counts(m)
        const changes = Array.from(styles, ([name, s]) =>
          s.dash === base.get(name)?.dash && !s.pins && !s.direct
            ? ''
            : name +
              ' ' +
              (s.dash ? 'dash ' + s.dash : 'solid') +
              (s.pins ? ', markers' : '') +
              (s.direct ? ', labelled' : ''),
        ).filter(Boolean)
        const overlap = data.series.some((a, i) =>
          data.series
            .slice(i + 1)
            .some((b) => JSON.stringify(a.points) === JSON.stringify(b.points)),
        )
        const summary = changes.join(' · ') || 'Original strokes'
        const pair = m.identical.map((n) => '━━ ' + n).join(' and ')
        finding.textContent = overlap
          ? 'Coincident lines hide each other. Unresolved · use source values.'
          : review
            ? 'Review needed · use source values.'
            : pair
              ? pair + ' use the same gray ink and pattern.'
              : (current.styles
                  ? summary
                  : best.changed
                    ? 'Some strokes are uncertain'
                    : 'Keep original') +
                ' · ' +
                score.correct +
                '/' +
                score.eligible +
                ' crops correct.'
        if (current.styles && !compare && best.changed)
          finding.textContent += ' Review edited strokes.'
        const status = document.createElement('p')
        status.textContent =
          summary +
          '. ' +
          proof.split(' SHA')[0] +
          ' Machine check only. Labels are excluded and actual printers may differ.'
        host.append(status)
        repair.disabled = !current.styles && (overlap || !best.changed)
        repair.onclick = () => {
          if (current.styles) {
            compare = !compare
            draw()
          } else change({ ...current, styles: best.styles })
        }
        if (!current.styles && !overlap) recommendation(host, result)
        describe(host, m, [...styles.keys()])
      })
      .catch((error: unknown) => {
        if (!signal.aborted) {
          finding.textContent = 'Recognition unavailable. Use source values.'
          fail(error)
        }
      })
  } else host.textContent = 'Preview a photocopy to measure printed strokes.'
  ui('profile').textContent = printMode
    ? 'Photocopy · G8 simulation'
    : current.styles && !compare
      ? 'Edited colour'
      : 'Colour original'
  ui('mode').textContent = printMode ? 'Show colour' : 'Preview photocopy'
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
      : 'Synthetic scores · out of 100 · ' + label
  ui('question').textContent =
    `Which group first ${strict ? 'exceeded' : 'reached'} ${threshold}${label !== 'Custom' ? ' points' : ''}?`
  ui('key').textContent =
    result.hits.map((h) => h.name + ' · ' + (h.x ?? 'never')).join(' / ') +
    ' — First: ' +
    (result.winners.join(' & ') || 'never')
  ui('grid').replaceChildren(values(data))
  for (const kind of ['student', 'teacher', 'svg', 'download'] as const) {
    ui('export-' + kind).onclick = () => {
      ui('error').textContent = ''
      output(
        {
          data,
          styles,
          threshold,
          strict,
          sheet,
          source: ui('source').textContent!,
          question: ui('question').textContent!,
          key: ui('key').textContent!,
        },
        kind,
      ).catch(fail)
    }
  }
  const demo = ui('demo'),
    choices = ui('choices'),
    response = ui('response')
  demo.replaceChildren()
  choices.replaceChildren()
  response.textContent = ''
  if (!current.styles && data === quiz && !strict && threshold === 80) {
    for (const name of ['Cedar', 'Maple']) {
      const choice = document.createElement('button')
      choice.textContent = name
      choice.onclick = () => {
        response.textContent =
          'You chose ' +
          name +
          (printMode
            ? '. Try the other original.'
            : '. Now preview the photocopy.')
      }
      choices.append(choice)
    }
    const reveal = document.createElement('button')
    reveal.textContent = 'Show the other original'
    reveal.onclick = () => {
      demonstrate(demo)
      demo.scrollIntoView({ block: 'start' })
    }
    if (printMode) choices.append(reveal)
  }
}
change(initial, false)
