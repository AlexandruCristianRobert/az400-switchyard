import test from 'node:test'
import assert from 'node:assert/strict'
import {parse} from 'yaml'
import {initial} from '../src/core/state.mjs'
import {events,guards,scenarios,simulate,newTrace,updateTrace} from '../src/labs/paired.mjs'
const outcomes=[[0,2],[1,1],[2,1],[1,1],[2,2],[0,0]]
test('The six prescribed runs isolate event, ref and job status differences',()=>{
  assert.equal(scenarios.length,outcomes.length)
  for(const [i,c] of scenarios.entries()) {
    assert.deepEqual([0,1].map(p=>simulate(c,p).output),outcomes[i],c.title)
  }
})
test('All 96 supported workflow previews parse and use their displayed job guards',()=>{
  let count=0
  for(const [event] of events) for(const [guard] of guards) for(const pass of [true,false]) for(const policy of [false,true]) {
    const a=simulate({event,guard,pass,policy},0)
    const b=simulate({event,guard,pass,policy},1)
    const azure=parse(a.yaml),gh=parse(b.yaml)
    assert.equal(azure.jobs[1].condition,a.condition)
    assert.equal(gh.jobs.Ship.if,b.condition)
    assert.equal(azure.jobs[1].dependsOn,'Test')
    assert.equal(gh.jobs.Ship.needs,'Test')
    assert.equal(gh.on.pull_request.branches[0],'main')
    assert.equal(a.queued,event!=='branch'&&(event!=='pr'||policy))
    assert.equal(b.queued,event!=='branch')
    assert.equal(a.ships,a.queued&&(pass||guard==='branch')&&(guard==='success'||event==='main'))
    assert.equal(b.ships,b.queued&&pass&&(guard==='success'||event==='main'))
    count+=2
  }
  assert.equal(count,96)
})
test('Sandbox changes cannot score, unlock or rewrite a guided run',()=>{
  let s=initial()
  const send=(type,props={})=>{s=updateTrace(s,{type,...props})}
  send('experiment')
  send('config',{patch:{guard:'both'}})
  send('pick',{index:1,platform:0})
  assert.deepEqual(s.drafts.paired.predictions,[null,null])
  send('mode',{mode:'guided'})
  send('submit')
  assert.equal(s.drafts.paired.submitted.length,0)
  for(const [i,pair] of outcomes.entries()) {
    assert.equal(s.done.paired,undefined)
    pair.forEach((value,platform)=>send('pick',{platform,index:i===3?0:value}))
    send('submit')
    send('submit')
    send('pick',{index:2,platform:1})
    assert.equal(s.drafts.paired.submitted.length,i+1)
    send('next')
  }
  assert.equal(s.done.paired.count,6)
  assert.equal(s.done.paired.hits,5)
  send('replay')
  assert.deepEqual(s.drafts.paired,newTrace())
  assert.equal(s.done.paired.hits,5)
})
