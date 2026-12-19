import test from 'node:test'
import assert from 'node:assert/strict'
import {breakWindow,scopeFor,startClock,switchClock,remainingSeconds,windowFor,readClock,pacedTasks} from '../src/core/pace.mjs'
import {route,plan} from '../src/core/route.mjs'
import {initial,ready,mark} from '../src/core/state.mjs'
import {catalog} from '../src/core/catalog.mjs'
const day='2026-12-19'
const original=ready(initial(day),day),dates=route(original.profile,day)
const current=plan(original,dates,catalog)
const scope=scopeFor(current,original.profile)
const now=Date.parse(day+'T11:04:00')
test('An ordinary block and a short focus window suggest real unfinished work without changing the schedule',()=>{
  const snapshot=structuredClone(current)
  const full=windowFor(current)
  assert.equal(full.minutes,50)
  assert.deepEqual(full.keys,current.groups[0].items.map(t=>t.key))
  assert.equal(windowFor(current,35),null)
  const short=windowFor(current,15)
  assert.deepEqual(short.keys,['lab/join','assemble/jobs'])
  assert.equal(short.used,12)
  assert.equal(windowFor(current,45).used,44)
  assert.deepEqual(current,snapshot)
  const updated=plan(mark(original,'lab/join',{},day),dates,catalog)
  const clock=startClock(scope,short,now)
  assert.equal(pacedTasks(clock,updated).find(t=>!t.completed).key,'assemble/jobs')
  assert.equal(updated.next.key,'test/placement')
})
test('Pausing and reloading preserve remaining milliseconds and a break ends after exactly 5 minutes',()=>{
  let t=startClock(scope,breakWindow,now)
  const read=()=>readClock(JSON.stringify(t),scope)
  assert.equal(remainingSeconds(t,now),300)
  assert.equal(remainingSeconds(t,now+1),300)
  assert.equal(remainingSeconds(t,now+1200),299)
  t=switchClock(read(),now+1250)
  assert.equal(t.left,298750)
  assert.equal(remainingSeconds(read(),now+500000),299)
  t=switchClock(read(),now+500000)
  assert.equal(t.left,null)
  assert.equal(remainingSeconds(t,now+798749),1)
  assert.equal(remainingSeconds(t,now+798750),0)
  assert.equal(remainingSeconds(t,now+10000000),0)
  assert.deepEqual(t,switchClock(t,now+2000000))
})
test('Timers ignore unexpected data and a plan running under a different date or budget',()=>{
  const clock=startClock(scope,windowFor(current),now)
  const restore=patch=>readClock(JSON.stringify({...clock,...patch}),scope)
  assert.deepEqual(restore({}),clock)
  for(const patch of [{full:-1},{title:4},{mode:'exam'},{keys:[]},{end:null},{left:499},{left:0,end:null},{left:1e9,end:null},{mode:'break'}])
    assert.equal(restore(patch),null)
  assert.equal(readClock('!',scope),null)
  assert.equal(readClock(JSON.stringify(clock),scopeFor({...current,minutes:120},original.profile)),null)
  assert.equal(readClock(JSON.stringify(clock),scopeFor({...current,date:'2026-12-20'},original.profile)),null)
})
test('A rehearsal keeps its own timer, and an empty day has no focus block',()=>{
  const paper=plan(original,dates,catalog,dates.days.find(x=>x.id==='a'))
  assert.equal(windowFor(paper),null)
  assert.equal(windowFor(paper,15),null)
  assert.equal(windowFor({next:null}),null)
})
