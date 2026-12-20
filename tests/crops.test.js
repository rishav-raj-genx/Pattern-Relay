import { test } from 'node:test'
import assert from 'node:assert/strict'
import { run } from '../scripts/browser-module.js'
test('chart crops', async (t) => {
  const results = await run(`
import {measure,counts} from './src/model/chart.ts'
import {samples,palette} from './src/data/chart.ts'
window.experiment=async()=>Promise.all(['Quiz','Control','Coincident'].map(async id=>{
const data=samples[id],m=await measure(data,palette(data,id==='Control'),true)
return {id,...counts(m),excluded:m.excluded,cut:m.threshold,example:m.rows.filter(r=>r.learned).slice(0,1).map(({truth,learned,x,count})=>({truth,learned,x,count}))}
}))`)
  t.diagnostic(JSON.stringify(results))
  assert.ok(results[0].abstained > 0 && results[0].excluded > 0)
  assert.equal(results[1].correct, results[1].eligible)
  assert.ok(results[2].excluded >= 24)
})
