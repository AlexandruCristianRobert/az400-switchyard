import test from 'node:test'
import assert from 'node:assert/strict'
import {mark,initial,ready,setDraft} from '../src/core/state.mjs'
import {statsFor,weak} from '../src/core/memory.mjs'
import {evidenceFor,beginRetry,practical,practiceQueue} from '../src/core/practicals.mjs'
import {route,plan} from '../src/core/route.mjs'
import {catalog} from '../src/core/catalog.mjs'
import {pack,readBackup} from '../src/core/backup.mjs'
import {updatePuzzle,comparisonBy} from '../src/labs/fragment.mjs'
import {updateLab} from '../src/labs/exercise.mjs'

const date='2026-12-19',next='2026-12-20'
const fresh=()=>ready(initial(date),date)
const recover=s=>readBackup(pack(s)).state
test('A completed lab followed by an edit and undo leaves no unfinished replay',()=>{
  const c=catalog.labs.join,key='lab/join'
  let s=updateLab(fresh(),c,{type:'edit',text:c.solution})
  s=updateLab(s,c,{type:'run'})
  const first=s.done[key]
  s=updateLab(s,c,{type:'edit',text:c.solution+' '})
  assert.ok(s.redo[key])
  s=recover(updateLab(s,c,{type:'edit',text:c.solution}))
  assert.deepEqual(s.done[key],first)
  assert.equal(s.last,null)
  assert.equal(practiceQueue(s).length,0)
})
test('An assisted reset can resume unchanged or be replaced with a fresh unaided attempt',()=>{
  const c=catalog.labs.join,key='lab/join'
  let s=updateLab(fresh(),c,{type:'solution'})
  s=updateLab(s,c,{type:'edit',text:c.solution})
  s=updateLab(s,c,{type:'run'})
  s=updateLab(s,c,{type:'reset'})
  assert.ok(s.drafts[key].revealed)
  assert.equal(beginRetry(s,key,date),s)
  s=recover(beginRetry(s,key,date,{discard:true}))
  assert.equal(s.drafts[key],undefined)
  assert.equal(s.last.key,key)
  s=updateLab(s,c,{type:'edit',text:c.solution})
  s=updateLab(s,c,{type:'run'})
  assert.equal(s.done[key].firstRevealed,true)
  assert.equal(s.done[key].assisted,false)
  assert.deepEqual(practiceQueue(s),[])
})
test('Practical evidence follows actual performance and excludes task, note and practice-set IDs',()=>{
  let s=fresh()
  for(const key of ['task/3.5','incident/3.5/no','test/placement','quiz/350','guide/3.2',
    'recall/1.1/'+date,'lab/invalid','lab/toString','__proto__','slot/','paper/a']){
    assert.equal(practical(key),null,key)
    s=mark(s,key,{topic:'3.4',count:3,hits:0},date)
  }
  assert.equal(weak(s).length,0)
  assert.equal(evidenceFor(s).length,0)
  for(const [key,expected] of [
    ['compare/condition','3.2'],['assemble/jobs','3.4'],['incident/2.1','2.1'],['slot','3.5'],
    ['paired','3.4'],['timing','3.4'],['rollout','3.5'],['lab/join','3.4'],['brief/3.4-08','3.4'],['peer/peer-5.2-a','5.2']
  ]) {
    const item=practical(key)
    assert.equal(item.topic,expected)
    s=mark(s,key,{count:3,hits:1},date)
  }
  assert.equal(statsFor(s)['3.4'].returns,5)
  assert.equal(weak(s)[0].id,'3.4')
  assert.equal(practiceQueue(s).length,10)
})
test('A missed applied exercise becomes an actionable delayed retry, keeping the original result',()=>{
  const key='compare/condition'
  const original=mark(fresh(),key,{count:3,hits:0,topic:'3.2',firstHits:0},date)
  let s=ready(original,next)
  const r=route(s.profile,next)
  const planned=state=>plan(state,r,catalog).tasks.find(t=>t.kind==='retry')
  assert.equal(planned(s).url,'#/retry/compare/condition')
  assert.equal(weak(s)[0].id,'3.2')
  assert.equal(weak(s)[0].seen,0)
  s=recover(beginRetry(s,key,next))
  assert.equal(planned(s).url,'#/compare/condition')
  assert.equal(s.last.key,key)
  assert.equal(beginRetry(s,key,next),s)
  const x=comparisonBy.condition
  for(const [group,index] of [x.cases[0][1],x.cases[1][1],x.clue].entries()) s=updatePuzzle(s,x,{type:'pick',group,index})
  assert.equal(s.done[key].hits,0)
  s=mark(updatePuzzle(s,x,{type:'check'}),key,{...s.done[key],day:next,hits:3},next)
  assert.equal(s.last,null)
  assert.equal(planned(s).completed.hits,3)
  assert.equal(s.done[key].firstHits,0)
  assert.deepEqual(s.redo,{})
  assert.deepEqual(practiceQueue(s),[])
  assert.deepEqual(weak(s),[])
})
test('Starting over after opening a solution allows a clean attempt with the first evidence intact',()=>{
  const c=catalog.labs.join
  const key='lab/join'
  let s=updateLab(fresh(),c,{type:'solution'})
  s=updateLab(s,c,{type:'edit',text:c.solution})
  s=updateLab(s,c,{type:'run'})
  assert.equal(practiceQueue(s)[0].key,key)
  assert.ok(s.done[key].firstRevealed)
  s=recover(beginRetry(s,key,date))
  assert.equal(s.drafts[key],undefined)
  s=updateLab(s,c,{type:'edit',text:c.solution})
  assert.equal(s.last.key,key)
  s=updateLab(s,c,{type:'run'})
  assert.equal(s.done[key].assisted,false)
  assert.equal(s.done[key].firstAssisted,true)
  assert.equal(s.done[key].firstRevealed,true)
  assert.equal(practiceQueue(s).length,0)
  assert.deepEqual(recover(s).redo,{})
})
