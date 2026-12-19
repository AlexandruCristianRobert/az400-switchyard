import {test} from 'node:test'
import assert from 'node:assert/strict'
import {catchup,windows,catchupTitle} from '../src/learn/catchup.mjs'
import {openSkills,pinDetail} from '../src/core/refresh.mjs'
import {route} from '../src/core/route.mjs'
import {ready,initial,mark,begin,finish,editSession} from '../src/core/state.mjs'
import {pack,readBackup} from '../src/core/backup.mjs'
import {questions} from '../src/core/planner.mjs'
import {simulate} from '../scripts/schedule.mjs'

const date='2026-12-19'
const fresh=()=>ready(initial(date),date)
const ids=s=>openSkills(s).map(x=>x.id)
const choose=(s,minutes=10,scope=ids(s),day=date)=>catchup(s,route(s.profile,day),scope,minutes)
function answer(s,set,now){
  s=begin(s,{ordered:set.chosen.map(x=>x.id),title:catchupTitle},now)
  const {id,rows}=s.active
  for(const [i,row] of rows.entries()){
    if(i)s=editSession(s,id,{jump:i},++now)
    s=editSession(s,id,{question:row.id,answer:questions[row.id].correct,confidence:2,check:true},++now)
  }
  return finish(s,id,++now)
}

test('Catch-up offers two independent choices and leaves the plan untouched',()=>{
  const s=fresh(),before=JSON.stringify(s)
  for(const min of windows) {
    const {chosen,exercise,time}=choose(s,min)
    assert.equal(chosen.length,Math.floor(min/2))
    assert.ok(time<=min&&exercise.item.time<=min)
    assert.equal(new Set(chosen.map(x=>x.id)).size,chosen.length)
    assert.equal(new Set(chosen.map(x=>x.task)).size,chosen.length)
    assert.equal(new Set(chosen.map(x=>x.topic)).size,chosen.length)
    assert.equal(chosen[0].topic,'3.4')
    for(const x of chosen){
      assert.ok(pinDetail(x.task).ids.includes(x.id))
      assert.equal(questions[x.id].group,'library')
    }
  }
  assert.equal(choose(s).exercise.item.url,'#/lab/join')
  assert.throws(()=>choose(s,8))
  assert.equal(JSON.stringify(s),before)
})
test('Filtered, pinned and partially completed skills get relevant choices within the time window',()=>{
  const s=fresh()
  s.pins=['4.1-01']
  assert.equal(choose(s).chosen[0].task,'4.1-01')
  const visible=ids(s).filter(k=>k.startsWith('3.4-'))
  const pick=choose(s,20,visible)
  assert.ok(pick.chosen.length>1&&pick.chosen.every(x=>visible.includes(x.task)))
  assert.ok(visible.includes(pick.exercise.task))
  s.drafts['lab/gh-needs']={text:'jobs:'}
  assert.equal(choose(s,20,visible).exercise.item.key,'lab/gh-needs')
  assert.equal(choose(s,5,['3.4-04']).exercise,undefined)
  assert.ok(choose(s,20,['3.4-04']).exercise)
  for(const skill of ids(s)){
    const {chosen,exercise}=choose(s,20,[skill])
    assert.ok(chosen.length||exercise,skill+' needs a short practice option')
    if(exercise)assert.ok(exercise.label&&exercise.item.time<=20)
  }
})
test('Questions already reserved for today or in progress never appear in a catch-up set',()=>{
  const s=fresh()
  const original=choose(s).chosen
  const exclude=original.map(x=>x.id)
  s.plans[date].sweep=exclude.slice(0,2)
  s.plans[date].picks=exclude.slice(2,4)
  const saved=begin(s,{ordered:exclude.slice(4)})
  assert.ok(choose(saved).chosen.every(x=>!exclude.includes(x.id)))
  const done=answer(fresh(),choose(fresh()),Date.parse(date+'T09:00:00'))
  assert.ok(choose(done).chosen.every(x=>!done.records[x.id]))
  assert.equal(readBackup(pack(done)).state.history[0].title,catchupTitle)
})
test('A learner with several short days can catch up without sacrificing a planned review or a rehearsal',()=>{
  const overrides={'2026-12-23':90,'2026-12-24':60,'2026-12-25':15,'2026-12-26':90}
  const when='2026-12-29'
  for(const errors of [3,4,7]){
    const learner=simulate({overrides,errors,randomSeed:errors*283+117,skip:[11]})
    let s=learner.s
    const plans=JSON.stringify(s.plans)
    const papers=JSON.stringify(s.history.filter(x=>x.deadline))
    let now=Date.parse(when+'T16:30:00'),attempts=0
    assert.ok(ids(s).length)
    while(ids(s).length){
      const before=ids(s).length
      const choice=choose(s,20,ids(s),when)
      if(choice.chosen.length) s=answer(s,choice,now)
      else {
        const {key,topic}=choice.exercise.item
        s=mark(s,key,{topic,count:1,hits:1},when)
      }
      now+=1200000
      assert.ok(ids(s).length<before)
      assert.ok(++attempts<20)
    }
    assert.equal(JSON.stringify(s.plans),plans)
    assert.equal(JSON.stringify(s.history.filter(x=>x.deadline)),papers)
    assert.equal(s.history.filter(x=>x.deadline).length,2)
    assert.equal(ids(readBackup(pack(s)).state).length,0)
  }
})
