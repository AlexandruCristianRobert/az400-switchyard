import test from 'node:test'
import assert from 'node:assert/strict'
import {initial} from '../src/core/state.mjs'
import {canaryWindows,updateCanary,evaluate,blend,firstPass} from '../src/labs/canary.mjs'
test('Rollout uses eight independent windows with exact percentage point boundaries',()=>{
  const results=canaryWindows.map(evaluate)
  assert.deepEqual(results.map(x=>x.reason),['short','errors','clear','shared','slow','clear','clear','clear'])
  assert.deepEqual(results.map(x=>x.next),[5,0,25,25,0,25,50,100])
  const exact=canaryWindows[5]
  assert.equal(evaluate(exact).action,'advance')
  assert.equal(evaluate({...exact,candidate:[10,240]}).reason,'errors')
  assert.equal(evaluate({...exact,candidate:[9,241]}).reason,'slow')
  assert.equal(evaluate({...exact,candidate:[10,241]}).reason,'errors')
  assert.equal(evaluate({...exact,baseline:[191,200],candidate:[100,300]}).reason,'shared')
  assert.equal(evaluate({...exact,requests:9800}).reason,'short')
  assert.equal(evaluate({...exact,requests:10000,candidate:[3,203]}).reason,'clear')
  for(const [i,w] of canaryWindows.entries()) {
    const {b,c,combined,next}=results[i]
    assert.ok(Math.abs(combined-blend(w.percent,b.rate,c.rate))<1e-10)
    if(i===canaryWindows.length-1) assert.equal(next,100)
    else if(next===0) assert.ok(w.version<canaryWindows[i+1].version)
    else {assert.equal(canaryWindows[i+1].percent,next);assert.equal(canaryWindows[i+1].version,w.version)}
  }
})
test('Low exposure can hide a regression in the blended error rate',()=>{
  assert.equal(blend(5,.5,4),.675)
  assert.equal(blend(0,.5,4),.5)
  assert.equal(blend(100,.5,4),4)
})
test('Both the response and rationale are necessary. Corrections never inflate the first result.',()=>{
  let s=initial()
  const send=(type,value)=>{s=updateCanary(s,{type,value})}
  send('next')
  assert.equal(s.drafts.rollout,undefined)
  for(const [i,w] of canaryWindows.entries()){
    const {action,reason}=evaluate(w)
    if(i%2===0) {
      send('action',action)
      send('check')
      assert.equal(s.drafts.rollout.tried,false)
      send('reason',reason==='short'?'slow':'short')
      send('check')
      send('next')
      assert.equal(s.drafts.rollout.index,i)
      send('retry')
    }
    send('action',action)
    send('reason',reason)
    send('check')
    send('retry')
    assert.equal(s.drafts.rollout.tried,true)
    send('next')
  }
  assert.equal(firstPass(s.drafts.rollout),4)
  assert.equal(s.done.rollout.hits,4)
  send('reset')
  assert.equal(s.drafts.rollout.index,0)
  assert.equal(s.done.rollout.firstHits,4)
})
