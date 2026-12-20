import { writeFile } from 'node:fs/promises'
import { run } from './browser-module.js'

const result = await run(`
import { chart } from './src/data/chart.ts'
import { evaluate } from './src/model/evaluate.ts'
window.experiment = async () => {
  const cases = {
    Crossing: { Z: [25,48,66,88,97], B: [85,72,59,46,33], L: [10,13,16,19,20] },
    Parallel: { R: [61,64,68,71,75,79,83], A: [72,76,79,83,86,91,94] },
    Control: { J: [92,89,87,84], Y: [51,55,60,62], G: [12,16,15,18] },
    Overlap: { V: [52,83,65,94], D: [52,83,65,94] },
    Switchbacks: { N: [4,66,9,61,11,65,6,68,9], C: [32,94,37,89,39,93,34,96,37] }
  }
  const plan = Array.from({ length: 11 }, (_, i) => ({
    x: 156 + 51*i, scale: i%2 ? 1.4 : 1.2, blur: i%2 ? 0.55 : 0.72,
    resize: i%2 ? 0.91 : 0.77, calibrate: false
  }))
  const results = []
  for (const [id, lines] of Object.entries(cases)) {
    const data = chart('Round', Object.entries(lines).map(([name, values]) => ({
      name, points: values.map((y, i) => [i+1, y])
    })))
    results.push(...await evaluate(id, data, id === 'Control', plan))
  }
  return { seed: 41, cases, plan, results }
}`)
await writeFile(process.argv[2] ?? 'heldout.json', JSON.stringify(result, null, 2)+'\n', {flag:'wx'})
