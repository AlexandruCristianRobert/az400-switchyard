import test from 'node:test'
import assert from 'node:assert/strict'
import {initial,ready,begin,editSession,finish,externalCompletion,mark,replan} from '../src/core/state.mjs'
import {plan,route} from '../src/core/route.mjs'
import {catalog,topicBy} from '../src/core/planner.mjs'
import {questions} from '../src/core/questions.mjs'
import {rated} from '../src/core/memory.mjs'
import {batch,updateCards} from '../src/learn/cardset.mjs'
import {pack,readBackup} from '../src/core/backup.mjs'
const day='2026-12-19',next='2026-12-20'
const now=day=>Date.parse(day+'T11:00:00')
const recover=s=>readBackup(pack(s)).state
const task=(s,date,key)=>{
  const {tasks,optional}=plan(s,route(s.profile,date),catalog)
  return [...tasks,...optional].find(x=>x.key===key)
}
const tick=(s,options,t)=>{
  s=begin(s,options,t)
  const {id,rows}=s.active
  for(const [i,row] of rows.entries()){
    if(i)s=editSession(s,id,{jump:i},++t)
    s=editSession(s,id,{question:row.id,answer:questions[row.id].correct,confidence:2,check:true},++t)
  }
  return finish(s,id,++t)
}
const timed=(s,key)=>{
  const t=task(s,next,key+'/'+next)
  return {key:t.key,title:t.title,...t.options}
}
const moved=s=>recover(ready(replan(s,{goal:'2027-01-03',priority:'balanced'},next),next))
test('Changing the teaching order keeps earlier lessons and the rehearsal dates in every length of sprint',()=>{
  for(const length of [4,6,7,9,10,11,12,18]){
    let s=initial(day)
    s.profile.goal=new Date(now(day)+length*86400000).toISOString().slice(0,10)
    for(let i=0;i<length;i++){
      const current=new Date(now(day)+i*86400000).toISOString().slice(0,10)
      const before=route(s.profile,current).days
      s=recover(replan(s,{priority:i%2?'pipelines':'balanced'},current))
      const after=route(s.profile,current).days
      assert.equal(after.length,before.length)
      assert.deepEqual(after.slice(0,i),before.slice(0,i))
      assert.deepEqual(after.filter(x=>!x.topics.length),before.filter(x=>!x.topics.length))
      assert.equal(new Set(after.flatMap(x=>x.topics)).size,19)
    }
    for(const bad of ['source',['teams','teams'],['unknown'],[3]]){
      assert.throws(()=>pack({...s,profile:{...s.profile,priorTopics:bad}}))
    }
  }
})
function withReviews(){
  let s=tick(ready(initial(day),day),{form:'placement'},now(day))
  for(const id of ['3.4-0','3.4-1','3.4-2','3.4-3','3.5-0','3.5-1','5.1-0','5.2-0'])s=rated(s,id,true,day)
  return ready(s,next)
}
test('A calendar change preserves completed morning review and recall details without giving credit for leftovers',()=>{
  let s=withReviews()
  const original=s.plans[next]
  s=tick(s,timed(s,'review'),now(next))
  assert.equal(s.done['review/'+next].count,8)
  for(const [index,card] of original.cards.entries()){
    s=updateCards(s,next,next,{type:'show',index,card})
    s=updateCards(s,next,next,{type:'rate',right:true,index,card})
  }
  const after=moved(s)
  assert.deepEqual(after.plans[next].due,original.due)
  assert.deepEqual(after.plans[next].cards,original.cards)
  assert.deepEqual(after.plans[next].replied,s.plans[next].replied)
  assert.match(task(after,next,'review/'+next).why,/8 earlier/)
  assert.match(task(after,next,'cards/'+next).title,/6 earlier/)
  assert.equal(batch(after,next,next).draft.index,6)
  assert.equal(batch(after,next).draft.order.length,2)
  assert.ok(after.plans[day])
})
test('Partially answered reviews and open sessions keep the same question IDs across a replan',()=>{
  let s=withReviews()
  const ids=s.plans[next].due
  s=tick(s,{ordered:ids.slice(0,3)},now(next))
  s=moved(s)
  assert.deepEqual(timed(s,'review').ordered,ids.slice(3,8))
  s=begin(s,timed(s,'review'),now(next)+5000)
  const active=ready(replan(s,{priority:'pipelines'},next),next)
  assert.deepEqual(timed(active,'review').ordered,s.active.rows.map(row=>row.id))
})
test('Completed and open pinned question sets cannot move to an unattempted objective',()=>{
  const base=ready({...initial(day),pins:['1.1-01','3.5-02']},next)
  const options=timed(base,'pin')
  const active=moved(begin(base,options,now(next)))
  assert.deepEqual(timed(active,'pin'),options)
  const finished=tick(base,options,now(next))
  const changed=moved(finished)
  assert.equal(changed.plans[next].pin,'1.1-01')
  assert.deepEqual(timed(changed,'pin'),options)
  assert.equal(task(changed,next,'pin/'+next).completed.hits,options.ordered.length)
  assert.equal(changed.records['cp-dark-launch'],undefined)
})
test('A completed challenge retains its topic and purpose when a new order changes the day',()=>{
  const s=mark(ready(initial(day),next),'hard/'+next,{count:5,hits:3,topic:'3.3'},next)
  const hard=task(moved(s),next,'hard/'+next)
  assert.equal(hard.why,topicBy['3.3'].name)
  assert.equal(hard.options.topic,'3.3')
})
test('Exam-day administrative checks apply to one appointment date',()=>{
  const first='2026-12-31',second='2027-01-05'
  const s=externalCompletion(ready(initial(day),first),'outside/details',true,first)
  const updated=ready(replan(s,{goal:second},first),second)
  assert.ok(!task(updated,second,'outside/details').completed)
  const complete=externalCompletion(updated,'outside/details',true,second)
  assert.equal(task(complete,second,'outside/details').completed.day,second)
  assert.equal(complete.done['outside/details'].first,first)
})
