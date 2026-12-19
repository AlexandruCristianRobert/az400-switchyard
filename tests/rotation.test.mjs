import test from 'node:test'
import assert from 'node:assert/strict'
import {ready,initial,mark} from '../src/core/state.mjs'
import {recordAttempt,weak} from '../src/core/memory.mjs'
import {practiceFocus,openSkills} from '../src/core/refresh.mjs'
import {questions,selectQuestions} from '../src/core/planner.mjs'
import {route,plan} from '../src/core/route.mjs'
import {catalog} from '../src/core/catalog.mjs'
import {simulate} from '../scripts/schedule.mjs'

const date='2026-12-19'
const qFor=topic=>Object.values(questions).filter(q=>q.topic===topic&&q.group==='library').map(q=>q.id)
test('Repeated practice in one weak topic leaves room for a different error while mornings revisit urgent misses',()=>{
  let s=initial(date)
  const yaml=qFor('3.4'),auth=qFor('4.1')
  for(const id of yaml.slice(0,10))s.records[id]=recordAttempt(null,{right:false,confidence:2},date)
  s.records[auth[0]]=recordAttempt(null,{right:false,confidence:1},date)
  assert.equal(weak(s)[0].id,'3.4')
  for(const d of [date,'2026-12-20'])s=mark(s,'target/'+d,{topic:'3.4',count:5,hits:0},d)
  const today='2026-12-21'
  s=ready(s,today)
  const t=plan(s,route(s.profile,today),catalog)
  assert.equal(t.tasks.find(x=>x.id==='target').topic,'4.1')
  assert.ok(t.tasks.find(x=>x.kind==='review').options.ordered.every(id=>yaml.includes(id)))
  assert.equal(practiceFocus(s,{date:today},[]),undefined)
})
test('Personalized practice uses fresh, due, early and same-day examples in that order',()=>{
  const [fresh,eligible,early,today]=qFor('3.4')
  const rows={[eligible]:{day:'2026-12-18',due:date},[early]:{day:'2026-12-16',due:'2026-12-22'},[today]:{day:date,due:date}}
  const actual=selectQuestions(rows,{topic:'3.4',ids:[early,today,eligible,fresh],today:date,limit:4})
  assert.deepEqual(actual,[fresh,eligible,early,today])
})
test('Across realistic mistake patterns the target changes, held-out papers stay in the plan and all 112 skills get practice',()=>{
  for(const [randomSeed,errors] of [[1,5],[778,8],[1555,5],[2332,2]]){
    const {s,unique,totals}=simulate({randomSeed,errors,checkBackup:false})
    const targets=Object.keys(s.done).filter(k=>k.startsWith('target/')).sort().map(k=>s.done[k].topic)
    assert.ok(new Set(targets).size>=5,targets.join(' '))
    assert.ok(!targets.some((k,i)=>i>1&&k===targets[i-1]&&k===targets[i-2]))
    assert.ok(unique>=185)
    assert.equal(totals.paper,2)
    assert.deepEqual(openSkills(s),[])
  }
})
