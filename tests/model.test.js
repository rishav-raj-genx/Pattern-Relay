import { test } from 'node:test'
import assert from 'node:assert/strict'
import { run } from '../scripts/browser-module.js'
test('anonymous swatches and shuffled-label control', async (t) => {
  const result = await run(`
import {strips,fit} from './src/model/legend.ts'
import {quiz,palette} from './src/data/chart.ts'
window.experiment=()=>{
 const start=performance.now(),styles=palette(quiz,true)
 const train=strips(styles,true,41),test=strips(styles,true,84,30)
 const score=model=>test.filter(r=>model(r.image).name===r.name).length
 const right=score(fit(train)),noise=score(fit(train,true))
 const same=new Map([...palette(quiz)].slice(0,2))
 const model=fit(strips(same,true,42))
 const twins=strips(same,true,85,30)
 return {right,noise,total:test.length,twins:twins.filter(r=>model(r.image).name===r.name).length,ms:performance.now()-start}
}`)
  t.diagnostic(JSON.stringify(result))
  assert.ok(result.right >= 80 && result.noise < 48)
  assert.equal(result.twins, 30)
})
