import assert from 'node:assert/strict'
import test from 'node:test'
import {ready,initial,mark,externalCompletion,begin,editSession,finish} from '../src/core/state.mjs'
import {plan,route} from '../src/core/route.mjs'
import {questions,extra} from '../src/core/questions.mjs'
import {catalog} from '../src/core/catalog.mjs'
import {recordAttempt,dueIds} from '../src/core/memory.mjs'
import {plannedReviewOptions} from '../src/review/desk.mjs'
import {pack,readBackup} from '../src/core/backup.mjs'
import {peer,peerKey,updatePeer} from '../src/review/proposals.mjs'
import {practiceQueue} from '../src/core/practicals.mjs'
const day='2026-12-19',next='2026-12-20'
const morning=d=>Date.parse(d+'T09:00:00')
const fresh=()=>ready(initial(day),day,morning(day))
const p=(s,d=next)=>plan(s,route(s.profile,d),catalog)
const clean=s=>readBackup(pack(s)).state
let count=0
function grade(s,options,date=day,skip=-1){
  const time=morning(date)+(count++)*30000
  s=begin(s,options,time)
  const {id,rows}=s.active
  for(const [i,row] of rows.entries()){
    if(i>0)s=editSession(s,id,{jump:i},time+10)
    const q=questions[row.id]
    let answer=q.correct.slice()
    if(i===skip) answer[0]=row.order.find(i=>!q.correct.includes(i))
    s=editSession(s,id,{question:q.id,answer,confidence:2,check:true},time+11)
  }
  return finish(s,id,time+15)
}
const sample=extra.filter(q=>!q.caseId&&q.kind==='single').slice(0,12).map(q=>q.id)
const due=n=>ready(grade(fresh(),{ordered:sample.slice(0,n)}),next,morning(next))
test('A mixed queue credits partial work on the planned review without changing the order or adding extra items',()=>{
  let s=due(12)
  const key='review/'+next
  const morningList=p(s).next.options.ordered
  assert.equal(morningList.length,8)
  s=clean(grade(s,{ordered:[sample[0],sample[1],sample[9]]},next,1))
  assert.equal(s.done[key],undefined)
  const partial=p(s)
  assert.deepEqual(partial.next.options.ordered,morningList.slice(2))
  const options=plannedReviewOptions(partial,dueIds(s.records,next))
  assert.equal(options.key,key)
  assert.equal(options.ordered.length,6)
  s=clean(grade(s,options,next))
  assert.equal(s.done[key].count,8)
  assert.equal(s.done[key].hits,7)
  assert.equal(s.history[0].rows.length,6)
  assert.deepEqual(dueIds(s.records,next).filter(id=>morningList.includes(id)),[sample[1]])
  assert.equal(p(s).tasks.find(t=>t.key===key).completed.hits,7)
})
test('Finishing all planned decisions in individual sets earns day credit without a second run',()=>{
  let s=due(2)
  for(const id of sample.slice(0,2))s=clean(grade(s,{ordered:[id]},next))
  assert.deepEqual(dueIds(s.records,next),[])
  const review=p(s).tasks.find(t=>t.kind==='review')
  assert.equal(review.completed.count,2)
  assert.equal(review.completed.hits,2)
  assert.notEqual(p(s).next.key,review.key)
  assert.equal(s.log[next].filter(k=>k===review.key).length,1)
  s=grade(s,{ordered:[sample[0]]},next,0)
  assert.equal(s.done[review.key].hits,2)
})
test('An open review has a fixed order and cannot complete from a checked answer until submission',()=>{
  let s=due(2)
  const t=p(s).next
  s=begin(s,{key:t.key,...t.options},morning(next))
  const row=s.active.rows[0]
  s=editSession(s,s.active.id,{answer:questions[row.id].correct,question:row.id,check:true},morning(next)+200)
  assert.deepEqual(p(s).next.options.ordered,t.options.ordered)
  assert.equal(s.done[t.key],undefined)
})
test('A future case selected from a preview keeps its credit when it is finished early and on the assigned day',()=>{
  for(const date of ['2026-12-27','2026-12-28','2026-12-29']) {
    let s=fresh()
    const r=route(s.profile,day)
    const d=r.days.find(d=>d.date===date)
    const before=plan(s,r,catalog,d)
    const item=before.tasks.find(t=>t.kind==='case')
    assert.ok(item)
    s=clean(grade(s,{...item.options,key:item.key,plannedFor:date}))
    const after=plan(s,r,catalog,d)
    assert.equal(after.finished,1)
    assert.equal(after.tasks.find(t=>t.kind==='case').key,item.key)
    s=clean(grade(s,{ordered:item.options.ordered,key:item.key}))
    assert.equal(plan(s,r,catalog,d).tasks.find(t=>t.kind==='case').key,item.key)
    s=ready(s,date,morning(date))
    assert.equal(s.plans[date].caseId,item.id)
    assert.equal(s.done[item.key].plannedFor,date)
  }
})
test('Pruning history retains the first and latest papers, while a debrief placeholder cannot become the next task',()=>{
  let s=grade(fresh(),{form:'a'},day,0)
  const first=s.history[0].id
  s=grade(s,{form:'a'},day,1)
  const latest=s.history[0].id
  s=grade(s,{form:'b'})
  for(let i=0;i<83;i++)s=grade(s,{ordered:[sample[0]]})
  s=clean(s)
  assert.equal(s.history.length,80)
  assert.deepEqual(s.history.filter(h=>h.form==='a').map(h=>h.id),[latest,first])
  const pA=p(s,'2026-12-27')
  assert.equal(pA.next.key,'reflect/'+latest)
  assert.ok(!pA.tasks.some(t=>t.preview))
  const emptyHistory=p({...s,history:[]},'2026-12-27')
  assert.ok(!emptyHistory.next?.preview)
})
test('Only external resources accept manual credit and removing that credit also corrects the activity log',()=>{
  const key='reflect/423423'
  const s=mark(fresh(),key,{hits:5,count:7,retried:6},day)
  assert.equal(externalCompletion(s,key,false),s)
  assert.equal(externalCompletion(s,'lab/join',true),s)
  const step='outside/demo'
  const x=externalCompletion(s,step,true,day)
  assert.equal(externalCompletion(x,step,true,day),x)
  assert.deepEqual(externalCompletion(x,step,false,next),s)
  assert.deepEqual(externalCompletion(externalCompletion(fresh(),step,true,day),step,false,day).log,{})
})
test('An imported question without first-attempt evidence stays unclassified on a successful retry',()=>{
  const previous={...recordAttempt(undefined,{right:false,confidence:0},day),first:null}
  const x=recordAttempt(previous,{right:true,confidence:2},next)
  assert.equal(x.first,null)
})

test('Leaving yesterday’s final feedback open overnight cannot award today’s delayed review',()=>{
  const q=questions[sample[0]]
  let s=begin(fresh(),{ordered:[q.id]},morning(day))
  s=editSession(s,s.active.id,{answer:q.correct,confidence:2,question:q.id,check:true},morning(day)+1000)
  s=ready(s,next,morning(next))
  s=finish(s,s.active.id,morning(next)+200)
  assert.equal(s.records[q.id].day,day)
  assert.equal(s.done['review/'+next],undefined)
  assert.deepEqual(p(s).next.options.ordered,[q.id])
})
test('Direct replays remain resumable, preserve the original outcome and clear their reminder on completion',()=>{
  const x=peer[0],key=peerKey(x)
  let s=fresh()
  function act(type,value) {s=updatePeer(s,x,{type,value})}
  act('verdict',!x.agreed)
  act('reason',(x.correct+1)%x.choices.length)
  act('check')
  assert.equal(s.done[key].hits,0)
  act('reset')
  act('note','An unfinished attempt')
  s=clean(s)
  assert.equal(practiceQueue(s)[0].active,true)
  assert.equal(s.last.key,key)
  assert.equal(s.drafts[key].note,'An unfinished attempt')
  act('verdict',x.agreed)
  act('reason',x.correct)
  act('check')
  assert.deepEqual(practiceQueue(s),[])
  assert.equal(s.done[key].hits,2)
  assert.equal(s.done[key].firstHits,0)
  assert.equal(s.last,null)
})
