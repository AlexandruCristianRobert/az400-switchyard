import test from 'node:test'
import assert from 'node:assert/strict'
import {initial,ready,begin,finish,editSession,keepReports} from '../src/core/state.mjs'
import {acknowledge} from '../src/core/results.mjs'
import {setCause,causes} from '../src/core/reflection.mjs'
import {forms,questions,domains} from '../src/core/questions.mjs'
import {questions as catalog} from '../src/core/planner.mjs'
import {pack,readBackup} from '../src/core/backup.mjs'
import {comparePapers,reportLink,compareLink} from '../src/practice/rehearsals.mjs'

const date='2026-12-27'
const now=Date.parse(date+'T09:00:00')
const fresh=()=>ready(initial(date),date,now)
const restore=s=>readBackup(pack(s)).state
function paper(s,form,changes={},duration=80){
  const time=now+s.history.length*86400000
  s=begin(s,{form},time)
  const {id,rows}=s.active
  for(const [i,row] of rows.entries()){
    const n=time+Math.floor(i*duration*60000/40)
    const q=questions[row.id]
    const mode=changes[row.id]||changes['*']||''
    const answer=q.correct.slice()
    if(mode==='miss'||mode==='blind')answer[0]=q.options.findIndex((_,k)=>!answer.includes(k))
    const confidence=mode==='unsure'?1:mode==='miss'?null:2
    s=editSession(s,id,{jump:i},n)
    if(mode!=='skip')s=editSession(s,id,{question:q.id,answer,confidence,toggle:mode==='flag'},n)
  }
  return restore(finish(s,id,time+duration*60000,duration===80))
}
const choose=(id,topic)=>forms[id].find(x=>questions[x].topic===topic)
const A=choose('a','3.4'),B=choose('b','3.4')
const a2=choose('a','4.1'),b2=choose('b','3.5')
test('Only submitted papers appear. Active or unattempted forms yield no item references or prompts',()=>{
  let s=begin(fresh(),{form:'a'},now)
  const empty=comparePapers(s)
  assert.equal(empty.available.length,0)
  assert.deepEqual(empty.prompts,[])
  assert.deepEqual(empty.repeats,[])
  assert.deepEqual(empty.reasons,[])
  s=finish(s,s.active.id,now+60000)
  const blank=comparePapers(s)
  assert.equal(blank.available.length,1)
  assert.equal(blank.papers[0].attempted,false)
  assert.equal(blank.papers[0].details.blanks,40)
  assert.equal(blank.papers[1].result,undefined)
  assert.equal(blank.prompts.length,0)
  assert.equal(blank.repeats.length,0)
  assert.equal(blank.scores.length,5)
  assert.ok(blank.scores.every(d=>!d.counts[1]))
})

test('The first answered run remains the default. A blank exit and a retake are labelled separately',()=>{
  let s=paper(fresh(),'b',{'*':'skip'})
  const blank=s.history[0].id
  s=paper(s,'b',{[B]:'blind'},63)
  const first=s.history[0].id
  s=paper(s,'b',{},50)
  const last=s.history[0].id
  const p=comparePapers(s).available[0]
  assert.equal(p.result.id,first)
  assert.equal(p.first,false)
  assert.equal(p.details.hits,39)
  assert.equal(p.elapsed,63)
  assert.equal(comparePapers(s,{b:last}).available[0].details.hits,40)
  assert.equal(comparePapers(s,{b:blank}).available[0].details.hits,0)
  assert.equal(comparePapers(s,{b:'other'}).available[0].result.id,first)
  const old=Array.from({length:95},(_,i)=>({id:'s'+i,rows:[]}))
  const keep=keepReports([...old,...s.history])
  assert.equal(keep.length,80)
  for(const id of [blank,first,last])assert.ok(keep.some(r=>r.id===id))
})

test('Topic patterns distinguish misses on both papers from guesses, blanks and repeats on one paper',()=>{
  assert.ok(A&&B&&a2&&b2)
  const first=paper(fresh(),'a',{[A]:'miss',[a2]:'blind'})
  const s=paper(first,'b',{[B]:'miss',[b2]:'skip',[choose('b','4.1')]:'unsure'})
  const data=comparePapers(s)
  assert.deepEqual(data.repeats.map(t=>t.id),['3.4'])
  assert.deepEqual(data.repeats[0].misses.map(x=>x.row.id),[A,B])
  assert.equal(data.prompts[0].topic,'3.4')
  assert.equal(data.prompts.length,3)
  assert.equal(new Set(data.prompts.map(x=>x.topic)).size,3)
  for(const p of data.prompts){
    assert.equal(p.row.id,p.report.rows[p.number-1].id)
    assert.equal(reportLink(p.report,p.number),'#/report/'+p.report.id+'/q-'+p.number)
    assert.equal(compareLink(p.report),'#/practice/rehearsals/'+p.report.id)
    assert.ok(p.tip.check.prompt&&p.tip.check.answer)
    if(p.fresh){
      assert.ok(!s.records[p.fresh])
      assert.ok(['reserve','library'].includes(catalog[p.fresh].group))
      assert.ok(catalog[p.row.id].links.includes(p.fresh))
    }
  }
  assert.equal(data.scores.length,domains.length)
  for(const i of [0,1]){
    assert.equal(data.scores.reduce((n,x)=>n+x.counts[i].total,0),40)
    assert.equal(data.scores.reduce((n,x)=>n+x.counts[i].hits,0),data.papers[i].result.hits)
    assert.equal(data.scores.find(d=>d.id==='3').counts[i].total,21)
  }
  const clean=paper(s,'b')
  const later=comparePapers(clean)
  assert.equal(later.repeats.length,1)
  assert.ok(later.resolved>=1)
  assert.ok(!later.prompts.some(p=>p.row.id===B))
  assert.equal(comparePapers(clean,{b:clean.history[0].id}).repeats.length,0)
})

test('A learner-reported cause remains local to the chosen paper without changing marks or the due queue',()=>{
  const base=paper(fresh(),'b',{[B]:'flag',[b2]:'blind'})
  const id=base.history[0].id
  for(const [reason,entry] of Object.entries(causes)){
    const s=restore(setCause(base,id,B,reason))
    const data=comparePapers(s)
    assert.equal(data.reasons[0].id,reason)
    assert.equal(data.reasons[0].action,entry.action)
    assert.deepEqual(data.reasons[0].items.map(x=>x.row.id),[B])
    assert.equal(data.papers[1].details.hits,39)
    assert.deepEqual(s.records,base.records)
    assert.deepEqual(s.done,base.done)
    assert.deepEqual(s.log,base.log)
    assert.deepEqual(restore(setCause(s,id,B,null)),base)
  }
  for(const reason of ['no','constructor','prototype','__proto__',45]){
    assert.equal(setCause(base,id,B,reason),base)
    const invalid=structuredClone(base)
    invalid.history[0].rows.find(r=>r.id===B).cause=reason
    assert.throws(()=>pack(invalid),/reflection choice/)
  }
  const certain=forms.b.find(x=>x!==B&&x!==b2)
  assert.equal(setCause(base,id,certain,'rule'),base)
  assert.equal(setCause(base,'missing',B,'rule'),base)
  assert.equal(setCause(base,id,'none','rule'),base)
  const active=begin(base,{form:'a'},now+1)
  active.active.rows[0].cause='time'
  assert.throws(()=>pack(active),/reflection choice/)
})

test('Failing a retry of a guessed-right answer takes precedence over a recurring topic',()=>{
  let s=paper(paper(fresh(),'a',{[A]:'blind'}),'b',{[B]:'blind',[b2]:'unsure'})
  const q=questions[b2]
  const wrong=q.correct.slice()
  wrong[0]=q.options.findIndex((_,i)=>!wrong.includes(i))
  s=restore(acknowledge(s,s.history[0].id,b2,wrong,'2026-12-28'))
  const check=comparePapers(s)
  assert.equal(check.prompts[0].row.id,b2)
  assert.equal(check.prompts[0].retry,true)
  assert.equal(check.repeats.length,1)
  assert.equal(check.repeats[0].id,'3.4')
})
