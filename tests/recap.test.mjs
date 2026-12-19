import test from 'node:test'
import assert from 'node:assert/strict'
import {mark,initial,ready,begin,saveNote} from '../src/core/state.mjs'
import {recordAttempt,rated} from '../src/core/memory.mjs'
import {recap,plainReview,recapDays} from '../src/review/recap.mjs'
import {pack,readBackup} from '../src/core/backup.mjs'
import {coaching} from '../src/coach/index.mjs'
import {questions} from '../src/core/questions.mjs'
import {catalog} from '../src/core/catalog.mjs'
import {simulate} from '../scripts/schedule.mjs'

const date='2026-12-19',next='2026-12-20'
const fresh=()=>ready(initial(date),date)
test('Five spoken prompts derive only from completed work, prioritise errors and omit any questions in an active set',()=>{
  let s=fresh()
  assert.deepEqual(recap(s,'',date).cards,[])
  const ids=['p01','p02','p03','p04','p05','p06','p07','p08','p09','p10']
  for(const [i,id] of ids.entries())s.records[id]=recordAttempt(null,{right:i<8,confidence:i===7?0:i===8?1:2},date)
  s=saveNote(s,'p10','This text is private. Keep it off the printed page.')
  const before=structuredClone(s)
  const report=recap(s,date,date)
  assert.equal(report.answered,10)
  assert.equal(report.correct,8)
  assert.equal(report.confidentMiss,1)
  assert.equal(report.uncertain,1)
  assert.equal(report.cards.length,5)
  assert.deepEqual(report.cards.slice(0,3).map(c=>c.id),['p10','p09','p08'])
  const copy=plainReview(report)
  assert.ok(copy.includes(coaching('p10').check.prompt))
  assert.ok(copy.includes(coaching('p10').check.answer))
  assert.ok(copy.includes(questions.p10.source.url))
  assert.ok(!copy.includes(s.notes.p10))
  assert.deepEqual(before,s)
  const active=begin(s,{ordered:['p10','p09','p08']},Date.parse(date+'T12:00:00'))
  assert.equal(recap(active,'',date).answered,7)
  assert.ok(recap(active,date,date).cards.every(x=>!active.active.rows.some(row=>row.id===x.id)))
})
test('Daily results respect the day of the attempt and ignore future dates',()=>{
  const {s}=simulate({days:3,errors:4,checkBackup:false})
  const first=recap(s,date,next),all=recap(s,'',next)
  assert.ok(first.answered>0)
  assert.ok(first.cards.every(c=>c.day===date))
  assert.ok(all.cards.every(c=>c.day<=next))
  assert.deepEqual(recapDays(s,next),[next,date])
  assert.ok(all.answered>=first.answered)
  assert.deepEqual(recap(s,'2026-12-21',next).cards,[])
})
test('A learner with only a lab, investigation or a self-rated recall can still use the day recap',()=>{
  for(const [prefix,list] of [['lab',catalog.labs],['incident',catalog.stories]])for(const [id,x] of Object.entries(list)){
    const s=mark(fresh(),prefix+'/'+id,{topic:x.topic||id,assisted:true},date)
    const r=recap(s,date,date)
    assert.equal(r.cards.length,1)
    assert.ok(r.cards[0].answer)
    assert.ok(r.cards[0].source.url)
    assert.equal(r.practicals,1)
    assert.equal(r.independent,0)
  }
  const oral=rated(fresh(),'3.4-0',false,date)
  assert.equal(recap(oral,date,date).cards.length,1)
  assert.equal(recap(oral,date,date).oral,1)
  assert.deepEqual(recapDays(oral,date),[date])
})
test('Every registered question can produce a recap prompt, explanation and legitimate follow-up',()=>{
  for(const [id,q] of Object.entries(questions)){
    const s=fresh()
    s.records[id]=recordAttempt(null,{right:false,confidence:2},date)
    const report=recap(s,'',date)
    const x=report.cards[0]
    assert.equal(x.id,id)
    assert.equal(x.topic,q.topic)
    assert.ok(x.prompt&&x.answer&&x.concept&&x.source.url)
    assert.ok(questions[x.follow]&&!questions[x.follow].form&&!questions[x.follow].caseId)
    assert.ok(!plainReview(report).includes('undefined'))
  }
})
test('The complete daily course keeps recaps bounded and restorable',()=>{
  const original=simulate({errors:5,checkBackup:false}).s
  const s=readBackup(pack(original)).state
  for(const d of recapDays(s,'2026-12-31')){
    const r=recap(s,d,'2026-12-31')
    assert.ok(r.cards.length>0&&r.cards.length<=5)
    assert.equal(new Set(r.cards.map(c=>c.prompt)).size,r.cards.length)
    assert.ok(r.cards.every(c=>c.url.startsWith('#/')))
    assert.deepEqual(r,recap(original,d,'2026-12-31'))
  }
})
