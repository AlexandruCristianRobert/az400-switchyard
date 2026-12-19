import {test} from 'node:test'
import assert from 'node:assert/strict'
import {summary,reflection,acknowledge,reflectionKey,repair,groups,tagsFor} from '../src/core/results.mjs'
import {initial,begin,finish,editSession,reviewRows} from '../src/core/state.mjs'
import {questions,forms} from '../src/core/questions.mjs'
import {dueIds} from '../src/core/memory.mjs'
import {localDay,plus} from '../src/core/dates.mjs'

const now=new Date('2026-12-19T13:00:00').getTime()
const day=localDay(now)
const solved=(form='a',exceptions=[])=>{
  let s=begin(initial(day),{form},now)
  const {id,rows}=s.active
  for(const [i,row] of rows.entries()){
    if(exceptions[i]==='blank') continue
    const q=questions[row.id]
    s=editSession(s,id,{jump:i},now+12000)
    const wrong=q.correct.map(n=>(n+1)%q.options.length)
    const messed=exceptions[i]==='miss'
    s=editSession(s,id,{question:q.id,answer:messed?wrong:q.correct,toggle:exceptions[i]==='flag',
      confidence:exceptions[i]==='guess'?0:exceptions[i]==='unknown'?undefined:2,check:true},now+12001)
  }
  return finish(s,id,now+120000)
}
test('An omitted timed confidence rating does not invent a learner judgment',()=>{
  const s=solved('a',['unknown','flag'])
  const r=s.history[0]
  assert.equal(summary(r).hits,40)
  assert.equal(summary(r).unsureRight,0)
  assert.equal(r.rows[0].confidence,null)
  assert.equal(s.records[r.rows[0].id].uncertain,false)
  assert.equal(summary(r).review,1)
  assert.deepEqual(reviewRows(r),[r.rows[1]])
})
test('Report separates confident errors, guesses and blanks, and totals once per answer',()=>{
  const s=solved('b',['miss','blank','guess','flag'])
  const r=s.history[0]
  const u=summary(r)
  assert.equal(u.hits,38)
  assert.equal(u.percent,95)
  assert.equal(u.blind,1)
  assert.equal(u.blanks,1)
  assert.equal(u.unsureRight,1)
  assert.equal(u.review,4)
  assert.equal(u.scores.reduce((a,t)=>a+t.total,0),40)
  assert.equal(u.scores.reduce((a,t)=>a+t.hits,0),38)
  assert.deepEqual(groups.map(([id,text,f])=>[id,r.rows.filter(f).length]),[
    ['review',4],['blind',1],['wrong',2],['guess',1],['flag',1],['all',40]])
  assert.equal(s.records[r.rows[1].id],undefined)
  assert.equal(tagsFor(r.rows[0])[0],'Confident miss')
  assert.equal(tagsFor(r.rows[1])[0],'Incomplete')
  assert.deepEqual(dueIds(s.records,day),[r.rows[0].id])
})
test('Reconsidering a miss never turns it into a first try or delayed success',()=>{
  const s=solved('a',['miss','guess'])
  const r=s.history[0]
  const {records,history}=s
  const key=reflectionKey(r)
  const q=questions[r.rows[0].id]
  const v=acknowledge(s,r.id,q.id,q.correct,day)
  assert.ok(!v.done[key])
  assert.equal(reflection(v,r).next.id,r.rows[1].id)
  assert.equal(acknowledge(v,r.id,q.id,q.correct),v)
  const done=acknowledge(v,r.id,r.rows[1].id)
  assert.equal(done.done[key].count,2)
  assert.equal(done.done[key].hits,1)
  assert.equal(done.done[key].retried,1)
  assert.equal(done.drafts[key],undefined)
  assert.equal(done.history,history)
  assert.deepEqual(done.records,{...records,[q.id]:{...records[q.id],due:plus(day,1),repaired:day}})
  assert.equal(dueIds(done.records,day).includes(q.id),false)
  assert.ok(dueIds(done.records,plus(day,1)).includes(q.id))
  assert.equal(done.records[q.id].right,false)
  assert.equal(done.records[q.id].confidence,2)
  assert.equal(done.records[q.id].retained,0)
  assert.equal(done.records[q.id].tries,1)
  assert.equal(acknowledge(done,r.id,r.rows[1].id),done)
})
test('Reject empty or invalid retries. A complete placement report needs no maintenance.',()=>{
  const a=solved('a',['miss']),r=a.history[0]
  assert.equal(acknowledge(a,r.id,r.rows[0].id,[]),a)
  assert.equal(acknowledge(a,r.id,'fake'),a)
  assert.equal(acknowledge(a,'999',r.rows[0].id),a)
  const b=solved('placement')
  assert.equal(summary(b.history[0]).review,0)
  assert.equal(summary(b.history[0]).target,undefined)
})
