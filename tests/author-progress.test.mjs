import test from 'node:test'
import assert from 'node:assert/strict'
import {exercises} from '../src/author/content.mjs'
import {workshops} from '../src/author/menu.mjs'
import {validWritingDraft,writingDraft,writingKey} from '../src/author/draft.mjs'
import {updateWriting} from '../src/author/progress.mjs'
import {ready,initial} from '../src/core/state.mjs'
import {practiceQueue,practical,beginRetry} from '../src/core/practicals.mjs'
import {plan,route,activityUrl} from '../src/core/route.mjs'
import {catalog} from '../src/core/planner.mjs'
import {pack,readBackup} from '../src/core/backup.mjs'
import {simulate} from '../scripts/schedule.mjs'

const date='2026-12-19'
const fresh=()=>ready(initial(date),date)
const recover=s=>readBackup(pack(s)).state
function practice(s,e,action,extra={}) {
  const d=writingDraft(s,e.id)
  const step=d.step
  const text=d[step]?.text
  const changed=updateWriting(s,e.id,{step,text,type:action,...extra},date)
  if(changed!==s){
    assert.ok(validWritingDraft(e.id,writingDraft(changed,e.id)))
    assert.equal(recover(changed).last?.key,changed.last?.key)
  }
  return changed
}
for(const e of exercises){
  const key=writingKey(e.id)
  test(e.id+' teaches three subgoals, detects a wrong fragment, saves both phases and separates guided help from independent evidence',()=>{
    let s=fresh()
    const send=(...args)=>{s=practice(s,e,...args)}
    const current=()=>writingDraft(s,e.id)
    assert.equal(e.example.walk.length,3)
    assert.equal(practical(key).topic,e.topic)
    assert.equal(practical(key).url,'#/'+key)
    for(const i of [1,2,0,2]) {
      send('line',{index:i})
      assert.equal(current().index,i)
      assert.equal(s.last.key,key)
    }
    send('start')
    assert.equal(current().guided.text,e.guided.starter)
    assert.equal(practice(s,e,'independent'),s)
    send('hint')
    send('reveal')
    send('check')
    assert.equal(current().guided.attempts,1)
    assert.equal(current().guided.passed,false)
    assert.equal(practice(s,e,'check'),s)
    send('edit',{text:e.guided.solution})
    assert.equal(practice(s,e,'check',{text:e.guided.starter}),s)
    send('check')
    assert.equal(current().guided.passed,true)
    assert.equal(s.done[key],undefined)
    assert.equal(practice(s,e,'edit',{text:''}),s)
    send('independent')
    assert.equal(current().independent.text,'')
    assert.equal(practice(s,e,'check'),s)
    assert.equal(practice(s,e,'start'),s)
    send('edit',{text:e.guided.solution})
    send('check')
    assert.equal(current().independent.passed,false)
    send('restore')
    assert.equal(current().independent.attempts,1)
    s=recover(s)
    send('edit',{text:e.independent.solution})
    send('check')
    assert.equal(current().step,'done')
    assert.equal(s.last,null)
    assert.equal(practice(s,e,'check'),s)
    assert.equal(s.done[key].guidedHelp,true)
    assert.equal(s.done[key].firstAttempts,2)
    assert.equal(s.done[key].assisted,false)
    assert.equal(practiceQueue(s).length,0)
    send('repeat')
    assert.equal(current().step,'independent')
    assert.ok(current().guided.passed)
    assert.ok(s.redo[key])
    assert.equal(current().independent.text,'')
    send('pattern')
    send('restore')
    send('edit',{text:e.independent.solution})
    send('check')
    assert.equal(s.done[key].assisted,true)
    assert.equal(s.done[key].firstAssisted,false)
    assert.equal(s.done[key].firstAttempts,2)
    assert.equal(practiceQueue(s)[0].key,key)
    assert.equal(writingDraft(beginRetry(s,key,date),e.id).step,'tour')
    send('repeat')
    send('edit',{text:e.independent.solution})
    send('check')
    assert.equal(practiceQueue(s).length,0)
    assert.equal(s.done[key].firstAttempts,2)
    assert.equal(s.done[key].attempts,1)
    assert.deepEqual(recover(s).drafts[key],current())
  })
}

test('Malformed or impossible writing states cannot be restored',()=>{
  const base=fresh()
  const e=exercises[0],key=writingKey(e.id)
  const start=practice(base,e,'start')
  const d=writingDraft(start,e.id)
  for(const entry of [{...d,step:'done'},{...d,index:-1},{...d,index:3},
    {...d,guided:null},{...d,guided:{...d.guided,attempts:-1}},{...d,guided:{...d.guided,passed:true}},
    {...d,guided:{...d.guided,hints:3}},{...d,guided:{...d.guided,pattern:1}},{...d,guided:{...d.guided,text:'a'.repeat(16001)}}]){
    assert.equal(validWritingDraft(e.id,entry),false)
    assert.throws(()=>pack({...base,drafts:{[key]:entry}}))
  }
  assert.equal(practice(start,e,'edit',{text:'q'.repeat(16001)}),start)
  assert.equal(updateWriting(start,'bad',{type:'check',step:'guided'},date),start)
  assert.equal(validWritingDraft('constructor',d),false)
})
test('Each workshop belongs to one primary teaching day without extending the study budget',()=>{
  const s=fresh(),r=route(s.profile,date)
  const scheduled=r.days.map(day=>plan(s,r,catalog,day))
  const list=scheduled.flatMap(p=>[...p.tasks,...p.optional]).filter(t=>t.kind==='write')
  assert.equal(list.length,workshops.length)
  for(const x of workshops) {
    const row=list.find(t=>t.id===x.id)
    assert.equal(row.title,x.title)
    assert.equal(row.time,x.minutes)
    assert.equal(activityUrl(row),'#/write/'+x.id)
  }
  assert.ok(scheduled.every(p=>p.total<=180))
})
test('A three-hour sprint with every fifth answer missed includes a full dependency graph and rolling deployment from memory',()=>{
  const {s}=simulate({minutes:180,errors:5,checkBackup:false})
  for(const key of ['write/gh-join','write/rolling'])assert.ok(s.done[key],key)
  for(const id of Object.keys(catalog.labs))assert.ok(s.done['lab/'+id],id)
})
