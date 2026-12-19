import test from 'node:test'
import assert from 'node:assert/strict'
import {simulate} from '../scripts/schedule.mjs'
import {pins} from '../scripts/activities.mjs'
import data from '../src/data/pins.json' with {type:'json'}
import {initial,ready,mark} from '../src/core/state.mjs'
import {plan,route} from '../src/core/route.mjs'
import {openSkills,pinDetail,pendingPin,firstEncounters} from '../src/core/refresh.mjs'
import {objectives,activityLevel} from '../src/learn/objectives.mjs'
import {catalog} from '../src/core/catalog.mjs'
import {pack} from '../src/core/backup.mjs'
import {practical} from '../src/core/practicals.mjs'
import {questions} from '../src/core/questions.mjs'
const from='2026-12-19'
test('Each of the 112 exam tasks can supply a pinned exercise or a standalone decision',()=>{
  assert.deepEqual(pins,data,'Refresh scripts/activities.mjs')
  assert.equal(openSkills(initial(from)).length,112)
  for(const item of objectives) {
    const s=initial(from)
    s.pins=[item.id]
    const entry=pendingPin(s)
    assert.equal(entry.pin,item.id)
    const details=pinDetail(item.id)
    assert.ok(details.exercises.every(practical))
    assert.ok(details.ids.every(id=>!questions[id].caseId&&!questions[id].form))
    if(entry.action)assert.ok(practical(entry.action),item.id)
    else assert.ok(entry.picks.length)
    const app=ready(s,from)
    const work=plan(app,route(app.profile,from),catalog)
    const row=[...work.tasks,...work.optional].find(t=>t.pinned)
    assert.ok(row,item.id)
    if(!entry.action)assert.deepEqual(row.options.ordered,entry.picks)
    assert.doesNotThrow(()=>pack(app))
  }
  assert.equal(pinDetail('constructor'),null)
})
test('Personalized practice uses room in the normal schedule without exposing an exam item',()=>{
  const s=initial(from)
  for(const i of firstEncounters(s))assert.ok(!questions[i].caseId&&!questions[i].form)
  const simulation=simulate({from,errors:5})
  const {dated,totals}=simulation
  assert.deepEqual(dated.flatMap(day=>day.earlier),[])
  assert.equal(dated[0].total,180)
  assert.ok(dated.every(d=>d.total<=180))
  assert.ok(dated.at(-1).total<=45)
  assert.deepEqual(dated.filter(d=>d.completed.some(key=>key.startsWith('paper/'))).map(d=>d.day),['2026-12-27','2026-12-29'])
  assert.equal(totals.reflect,2)
  assert.equal(totals.lab,24)
  assert.equal(totals.incident,19)
  assert.equal(totals.assemble,8)
  assert.equal(totals.compare,8)
  assert.ok(totals.retry>0)
  assert.ok(totals.case>0)
  assert.deepEqual(openSkills(simulation.s),[])
  assert.deepEqual(objectives.filter(o=>['open','read'].includes(activityLevel(simulation.s,o))),[])
})
test('A learner with no misses can use the time reserved for debrief to explore other skills',()=>{
  const {s,dated,totals}=simulate({from})
  assert.equal(totals.reflect,0)
  assert.equal(totals.retry,0)
  for(const d of dated.filter(d=>['a','b'].includes(d.id))) {
    assert.ok(d.planned.includes('reflect/after-'+d.id))
    assert.ok(d.completed.every(k=>!k.startsWith('reflect/')))
    assert.ok(d.total<=d.available)
  }
  assert.deepEqual(openSkills(s),[])
  assert.equal(totals.paper,2)
})
test('Review days use gaps from missed sessions and respect per-date holiday limits',()=>{
  const {s,dated}=simulate({from,overrides:{'2026-12-24':30,'2026-12-25':15},errors:8})
  assert.ok(dated[5].total<=30&&dated[6].total<=15)
  assert.ok(dated.every(d=>d.completed.length>0&&d.earlier.length===0))
  assert.ok(dated.some(d=>d.completed.includes('gaps/'+d.day)))
  assert.ok(dated[6].completed.some(k=>!k.startsWith('cards/')&&!k.startsWith('review/')))
  assert.ok(openSkills(s).length<10)
  const absent=simulate({from,errors:4,skip:[3]})
  assert.ok(absent.dated[3].skipped)
  assert.ok(absent.dated.slice(4).some(d=>d.completed.includes('incident/3.1')))
  assert.ok(absent.dated.every(d=>d.skipped||d.total<=d.available))
})
test('Cross-day plans keep completed examples, weak areas and backups stable',()=>{
  const tomorrow='2026-12-20'
  let s=ready(initial(from),from)
  s=mark(s,'lab/join',{count:6,hits:6},from)
  s=ready(s,tomorrow)
  const start=structuredClone(s.plans[tomorrow])
  assert.ok(!start.pool.includes('lab/join'))
  assert.ok(start.pool.length)
  s=ready(mark(s,start.pool[0],{count:1,hits:1},tomorrow),tomorrow)
  assert.deepEqual(s.plans[tomorrow],start)
  for(const patch of [
    {pool:['paper/a']},{pool:['lab/join','lab/join']},{action:'lab/join',pin:'5.1-03'},
    {caseId:'unknown'},{pin:'3.8-01',picks:['p01']},{sweep:['a01']},{sweep:['cp-rail-review']}
  ]){
    const changed=structuredClone(s)
    Object.assign(changed.plans[tomorrow],patch)
    assert.throws(()=>pack(changed),/review schedule/)
  }
})
test('Short and extended plans stay date-bounded under varied study budgets',()=>{
  for(const [days,minutes] of [[1,15],[3,30],[4,60],[5,90],[6,120],[9,150],[10,180],[13,210],[21,240]]){
    const {dated,s}=simulate({days,minutes,errors:4,priority:'balanced',checkBackup:false})
    assert.equal(dated.length,days)
    assert.ok(dated.every(d=>d.total<=d.available&&d.completed.length>0),days+' days, '+minutes+' minutes')
    assert.ok(dated.every(d=>!d.completed.some(k=>k.startsWith('paper/'))||minutes>=80))
    assert.doesNotThrow(()=>pack(s))
  }
})
