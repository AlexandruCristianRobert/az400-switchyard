import test from 'node:test'
import assert from 'node:assert/strict'
import {runningGuide,filled,takeSplits,timeline} from '../src/core/pacing.mjs'
import {begin,editSession,finish,initial,ready} from '../src/core/state.mjs'
import {questions} from '../src/core/planner.mjs'
import {pack,readBackup} from '../src/core/backup.mjs'

const date='2026-12-27'
const start=new Date(date+'T09:00:00').getTime()
const at=n=>start+n*60000
const fresh=(form='a')=>begin(ready(initial(date),date,start),{form},start)
const restore=s=>readBackup(pack(s)).state
const action=(s,n,change)=>editSession(s,s.active.id,change,at(n))
const respond=(s,n,which,blank=false)=>{
  const {id}=s.active.rows[which]
  s=action(s,n,{jump:which})
  return action(s,n,{question:id,answer:blank?[]:questions[id].correct})
}

test('A pace guide shows the optional first-pass target and never hints at correctness',()=>{
  let s=fresh()
  const guide=runningGuide(s.active,start)
  assert.deepEqual(guide,{complete:0,open:40,seconds:4800,left:4320,target:9,count:5,each:108})
  s=action(s,2,{showPace:true})
  const q=questions[s.active.rows[0].id]
  const wrong=q.correct.slice()
  wrong[0]=Array.from({length:q.size},(_,i)=>i).find(i=>!q.correct.includes(i))
  s=action(s,3,{question:q.id,answer:wrong,confidence:2})
  assert.equal(filled(s.active),1)
  s=restore(s)
  assert.equal(s.active.showPace,true)
  const before=runningGuide(s.active,at(5))
  s=respond(s,4,0)
  assert.deepEqual(runningGuide(s.active,at(5)),before)
  assert.ok(!s.active.rows.some(row=>row.checked||row.right!=null))
  assert.deepEqual(s.records,{})
  const late=runningGuide(s.active,at(75))
  assert.equal(late.left,0)
  assert.equal(late.seconds,300)
  assert.equal(late.each,7)
  assert.equal(late.target,undefined)
  assert.equal(late.count,40)
  assert.equal(runningGuide(s.active,at(82)).each,0)
})

test('Closing, returning, using review or clearing an answer preserves all timed checkpoints',()=>{
  let s=respond(fresh('b'),3,0)
  s=restore(s)
  s=respond(s,9,1)
  assert.deepEqual(s.active.splits,[1])
  s=respond(s,18,0,true)
  s=action(s,18,{review:true})
  assert.deepEqual(s.active.splits,[1,2])
  s=restore(s)
  s=action(s,46,{review:false})
  assert.deepEqual(s.active.splits,[1,2,1,1,1])
  s=respond(s,50,2)
  const before=JSON.stringify(s.active)
  assert.equal(takeSplits(s.active,at(47)),s.active)
  assert.equal(JSON.stringify(s.active),before)
  s=restore(ready(restore(s),date,at(100)))
  const result=s.history[0]
  assert.equal(result.automatic,true)
  assert.equal(result.hits,2)
  assert.deepEqual(result.splits,[1,2,1,1,1,2,2,2])
  const path=timeline(result)
  assert.deepEqual(path.slice(1,-1).map(x=>x.target),[5,10,15,20,25,30,35,40])
  assert.deepEqual(path.at(-1),{at:80,n:2,target:40,final:true})
  assert.equal(s.history.length,1)
})

test('An early submission stops the chart at the real submission time, even on a split',()=>{
  for(const end of [0,2.1,9,18,39,71.5,72,72.5,80]){
    let s=fresh()
    for(let i=0;i<40;i++)s=respond(s,0,i)
    assert.equal(runningGuide(s.active,start).each,0)
    s=restore(finish(s,s.active.id,at(end)))
    const points=timeline(s.history[0])
    assert.equal(points.at(-1).at,end)
    assert.equal(points.at(-1).n,40)
    assert.ok(points.every(p=>p.at<=end))
    if(end)assert.equal(new Set(points.map(p=>p.at)).size,points.length)
    assert.equal(s.history[0].hits,40)
  }
})

test('A split describes completed answers. A partial multiple selection does not count',()=>{
  let s=fresh()
  const i=s.active.rows.findIndex(row=>questions[row.id].correct.length>1)
  const id=s.active.rows[i].id
  s=action(s,1,{jump:i})
  s=action(s,5,{question:id,answer:questions[id].correct.slice(0,1)})
  assert.equal(filled(s.active),0)
  s=respond(s,15,i)
  s=action(s,21,{review:true})
  assert.deepEqual(s.active.splits,[0,1])
  assert.equal(runningGuide(s.active,at(21)).complete,1)
})

test('Backups reject impossible counts without inventing timing for older or untimed attempts',()=>{
  for(const bad of [[-1],[41],[1.5],[1,null],Array(9).fill(0),'0']){
    const s=fresh()
    s.active.splits=bad
    assert.throws(()=>pack(s),/pacing/)
  }
  const old=fresh()
  delete old.active.splits
  const scoring=ready(restore(old),date,at(81))
  assert.deepEqual(timeline(restore(scoring).history[0]),[])
  const done=finish(fresh(),String(start),at(12))
  done.history[0].splits=[1,1,1]
  assert.throws(()=>pack(done),/pacing/)
  const s=action(fresh('placement'),2,{showPace:true})
  assert.equal(s.active.splits,undefined)
  assert.equal(s.active.showPace,undefined)
  s.active.splits=[]
  assert.throws(()=>pack(s),/pacing/)
})
