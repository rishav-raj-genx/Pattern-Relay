import { answer, palette, quiz } from './data/chart.ts'
import { geometry, render, width, height } from './render/chart.ts'
import { difference, hypothetical } from './render/compare.ts'

export function demonstrate(host: HTMLElement) {
  const other = hypothetical(quiz)
  const a = answer(quiz, 80),
    b = answer(other, 80)
  const labelB = 'Possible original B · Hypothetical'
  host.innerHTML = `
    <h2>Two possible originals</h2>
    <p>Swap Cedar’s and Maple’s entire sets of scores, keeping the legend fixed. This example leaves your worksheet unchanged.</p>
    <div class="bar"><button id="blink">Blink between originals</button>
      <label><input type="checkbox" id="mono"> Photocopy</label>
      <label><input type="checkbox" id="dash"> Dash Maple</label></div>
    <h3></h3><div class="frame"><div class="image"></div><div class="cursor"></div></div>
    <label>Trace the crossing, weeks 3–4 <input type="range" min="0" max="100" value="50"></label>
    <output></output><p class="counts"></p><details><summary>Reveal teacher answers</summary><p>Original A · ${a.winners.join(', ')} in week ${a.first}<br>${labelB} · ${b.winners.join(', ')} in week ${b.first}</p>

    <strong>In which week did any group first reach 80?</strong>
    <p>Original A gives week ${a.first}. ${labelB} gives week ${b.first}. Only the identity changes in this swap.</p></details>`
  const mono = host.querySelector<HTMLInputElement>('#mono')!,
    dash = host.querySelector<HTMLInputElement>('#dash')!
  const cursor = host.querySelector<HTMLElement>('.cursor')!,
    range = host.querySelector<HTMLInputElement>('[type=range]')!
  const ticks = geometry(quiz).vertical
  range.oninput = () => {
    cursor.style.left =
      ((ticks[2].at +
        ((ticks[3].at - ticks[2].at) * range.valueAsNumber) / 100) *
        100) /
        width +
      '%'
  }
  range.dispatchEvent(new Event('input'))
  let showB = true,
    version = 0
  function update() {
    const styles = palette(quiz, false, dash.checked)
    const pair = (print: boolean) =>
      [render(quiz, styles, print), render(other, styles, print)] as const
    const colour = pair(false),
      grey = pair(true)
    function display() {
      host.querySelector('h3')!.textContent = showB ? labelB : 'Original A'
      host
        .querySelector('.image')!
        .replaceChildren((mono.checked ? grey : colour)[Number(showB)])
    }
    host.querySelector<HTMLButtonElement>('#blink')!.onclick = () => {
      showB = !showB
      display()
    }
    mono.onchange = display
    display()
    const token = ++version
    const output = host.querySelector('output')!,
      counts = host.querySelector('.counts')!
    output.textContent = 'Comparing pixels…'
    counts.textContent = ''
    Promise.all([difference(...colour), difference(...grey)])
      .then(([screen, print]) => {
        if (token !== version) return
        output.textContent =
          print === 0 && screen > 0
            ? 'Same print. Different answers.'
            : print > 0
              ? 'Prints differ. The stroke pattern follows the name.'
              : 'Colour difference unverified.'
        counts.textContent = `${width} × ${height} RGBA · Changed pixels · Colour ${screen} · G8 photocopy ${print}${print === 0 ? ' (identical)' : ''}`
      })
      .catch((error: unknown) => {
        if (token === version)
          output.textContent = 'Comparison failed. ' + String(error)
      })
  }
  dash.onchange = update
  update()
}
