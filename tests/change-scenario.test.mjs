import assert from 'node:assert/strict'
import test from 'node:test'
import {newSituations,related} from '../src/coach/index.mjs'
import {keys,forms,questions,selectQuestions} from '../src/core/questions.mjs'
import {initial,begin,editSession,finish} from '../src/core/state.mjs'
import {recordAttempt} from '../src/core/memory.mjs'
import {readBackup,pack} from '../src/core/backup.mjs'
import {extensions,followUps} from '../src/extensions/index.mjs'
const date='2026-12-19'
const now=Date.parse(date+'T15:00:00+02:00')
const attempt=(right=false,confidence=2)=>recordAttempt(undefined,{right,confidence},date)
const isolated=(records)=>({...initial(date),records})
test('506 separate question records each have a new situation after a first confident miss',()=>{
  assert.equal(keys.length,506)
  assert.equal(followUps.size,61)
  assert.equal(extensions.length,95)
  const prompt=q=>q.prompt.replace(/\s+/g,' ').trim().toLowerCase()
  assert.equal(new Set(keys.map(id=>prompt(questions[id]))).size,keys.length)
  for(const id of keys) {
    const s=isolated({[id]:attempt()})
    const [item]=newSituations(s)
    assert.equal(item?.from,id)
    assert.notEqual(item.id,id)
    assert.ok(related(id).includes(item.id))
    assert.ok(!questions[item.id].form&&!questions[item.id].caseId)
  }
})
test('The reserve remains independent of the general bank and all three forms',()=>{
  const all=selectQuestions({},{limit:999})
  for(const q of extensions) {
    assert.equal(questions[q.original].topic,q.topic,q.id)
    assert.ok(!all.includes(q.id)&&!Object.values(forms).flat().includes(q.id))
    assert.deepEqual(related(q.original),followUps.get(q.original))
    for(const id of related(q.id)){
      assert.equal(questions[id].topic,q.topic)
      assert.ok(!questions[id].form&&!questions[id].caseId)
    }
  }
})
test('New situations give priority to confident misses, then mistakes, guesses and recent corrections',()=>{
  const records={
    p01:attempt(true,1),p02:attempt(false,0),p03:attempt(true),p04:attempt(true,null),
    p05:attempt(false,2),p06:recordAttempt(attempt(false,2),{right:true,confidence:2},date),
    p07:attempt(true,0)
  }
  const s=isolated(records)
  const set=newSituations(s)
  assert.equal(set.length,5)
  assert.equal(new Set(set.map(x=>x.id)).size,5)
  assert.deepEqual(set.map(x=>x.from).slice(0,2),['p05','p02'])
  assert.deepEqual(set.at(-1).from,'p06')
  assert.deepEqual(newSituations(s,{limit:0}),[])
  assert.deepEqual(newSituations(s,{limit:2}),set.slice(0,2))
  assert.deepEqual(newSituations(s,{rows:[{id:'p01'}]}).map(x=>x.from),['p01'])
  assert.deepEqual(newSituations(s,{rows:[{id:'p03'}]}),[])
})
test('One alternative per source uses a new question, without repeating a source from the session or an active row',()=>{
  const s=isolated({p02:attempt()})
  assert.deepEqual(newSituations(s),[{from:'p02',id:'xr-p02-1'}])
  const active=begin(s,{ordered:['xr-p02-1']})
  assert.deepEqual(newSituations(active),[{from:'p02',id:'xr-p02-2'}])
  assert.deepEqual(newSituations(active,{rows:[{id:'p02'},{id:'xr-p02-2'}]}),[])
  const past=isolated({...s.records,'xr-p02-1':attempt(true),'xr-p02-2':attempt(true)})
  assert.deepEqual(newSituations(past),[])
})
test('Every extension can be answered, graded and restored without affecting the original score, queue or review date',()=>{
  for(const q of extensions) {
    const record=attempt()
    let s=isolated({[q.original]:record})
    s=begin(s,{ordered:[q.id],title:'Changed scenarios'},now)
    const patch={question:q.id,answer:q.correct.slice(),confidence:2,check:true}
    s=editSession(s,s.active.id,patch,now+1000)
    s=finish(s,s.active.id,now+2000)
    assert.deepEqual(s.records[q.original],record)
    assert.equal(s.records[q.id].right,true)
    assert.equal(s.records[q.id].retained,0)
    assert.equal(s.history[0].hits,1)
    assert.deepEqual(readBackup(pack(s)).state,JSON.parse(JSON.stringify(s)))
  }
})
