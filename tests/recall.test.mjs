import test from 'node:test'
import assert from 'node:assert/strict'
import {dueCards,rated} from '../src/core/memory.mjs'
import {initial,ready,mark} from '../src/core/state.mjs'
import {plus} from '../src/core/dates.mjs'
import {plan,route} from '../src/core/route.mjs'
import {catalog} from '../src/core/catalog.mjs'
import {batch,promptFor,updateCards,anotherBatch} from '../src/learn/cardset.mjs'
import {pack,readBackup} from '../src/core/backup.mjs'

const date='2026-12-19'
const tomorrow=plus(date,1)
const fresh=()=>ready(initial(date),date)
const recover=s=>readBackup(pack(s)).state
function answer(s,day,right,target='') {
  const d=batch(s,day,target).draft
  const p={card:d.order[d.index],index:d.index}
  assert.ok(promptFor(p.card))
  const shown=updateCards(s,day,target,{...p,type:'show'})
  const result=updateCards(shown,day,target,{...p,type:'rate',right})
  assert.equal(result,updateCards(result,day,target,{...p,type:'rate',right}))
  return result
}
test('An oral answer only earns delayed credit on an eligible later day',()=>{
  let s=fresh()
  const key='3.4-0'
  for(const [offset,right,retained,due] of [
    [0,false,0,0],[0,true,0,1],[0,true,0,1],[1,true,1,4],[2,true,1,4],[4,true,2,10],[4,false,0,4]
  ]) {
    s=rated(s,key,right,plus(date,offset))
    assert.deepEqual(s.oral[key],{day:plus(date,offset),due:plus(date,due),right,retained})
  }
})
test('Rating four of five cards for later opens four real prompts on the same day',()=>{
  let s=fresh()
  for(let i=0;i<5;i++) s=rated(s,'3.4-'+i,i===2,date)
  s=mark(s,'recall/3.4/'+date,{count:5,hits:1},date)
  assert.deepEqual(batch(s,date).order,['3.4-0','3.4-1','3.4-3','3.4-4'])
  assert.equal(batch(s,date).draft.index,0)
  for(let i=0;i<4;i++) s=recover(answer(s,date,i!==2))
  assert.equal(s.done['recall/3.4/'+date].hits,1)
  assert.equal(s.done['cardset/'+date].hits,3)
  assert.deepEqual(dueCards(s.oral,date),['3.4-3'])
  s=anotherBatch(s,date)
  assert.deepEqual(batch(s,date).order,['3.4-3'])
  assert.equal(batch(s,date).draft.index,0)
})
test('The next morning gets one stable mixed recall round that survives partial completion and import',()=>{
  let s=fresh()
  for(const key of ['3.4-0','3.4-2','3.4-3','3.5-0','3.5-1','5.1-0','5.2-0']) s=rated(s,key,key!=='5.1-0',date)
  s=ready(s,tomorrow)
  const r=route(s.profile,tomorrow)
  const p=plan(s,r,catalog)
  const cards=p.tasks.find(t=>t.kind==='cards')
  assert.equal(cards.url,'#/recall/due/'+tomorrow)
  assert.equal(p.tasks[0].key,cards.key)
  const group=batch(s,tomorrow)
  assert.equal(group.order.length,6)
  assert.equal(group.order[0],'5.1-0')
  assert.equal(group.key,cards.key)
  const modified=updateCards(s,tomorrow,'',{type:'text',value:'only a local draft',index:0,card:group.order[0]})
  assert.equal(batch(recover(modified),tomorrow).draft.text,'only a local draft')
  for(let i=0;i<6;i++) {
    s=recover(answer(s,tomorrow,true,tomorrow))
    assert.deepEqual(batch(s,tomorrow,tomorrow).order,group.order)
    assert.equal(batch(s,tomorrow,tomorrow).draft.text,'')
  }
  assert.ok(plan(s,r,catalog).tasks[0].completed)
  assert.equal(batch(s,tomorrow).order.length,1)
  assert.equal(s.oral['3.4-0'].retained,1)
  assert.equal(s.oral['5.1-0'].retained,0)
})
test('Review more resumes an unfinished optional round, keeping text, ratings and order',()=>{
  let s=fresh()
  for(const key of ['3.4-0','3.4-1','3.4-2','3.4-3','3.5-0','3.5-1','5.1-0','5.2-0']) s=rated(s,key,true,date)
  s=ready(s,tomorrow)
  for(let i=0;i<6;i++)s=answer(s,tomorrow,true,tomorrow)
  s=answer(anotherBatch(s,tomorrow),tomorrow,true)
  const {order}=batch(s,tomorrow)
  assert.equal(order.length,2)
  s=recover(updateCards(s,tomorrow,'',{type:'text',value:'Look at the sample',card:order[1],index:1}))
  assert.equal(anotherBatch(s,tomorrow),s)
  assert.equal(batch(s,tomorrow).draft.text,'Look at the sample')
  assert.deepEqual(batch(s,tomorrow).draft.result,[true])
})
test('A dated recall draft keeps its text after midnight and after the goal is edited',()=>{
  let s=rated(fresh(),'3.4-0',false,date)
  s=updateCards(s,date,'',{type:'text',value:'optional',index:0,card:'3.4-0'})
  assert.equal(s.last.url,'#/recall/due/extra-'+date)
  s=ready(recover(s),tomorrow)
  assert.equal(batch(s,tomorrow,'extra-'+date).draft.text,'optional')
  assert.equal(batch(s,tomorrow).draft.text,'')
  s=updateCards(s,tomorrow,tomorrow,{type:'text',value:'scheduled',index:0,card:'3.4-0'})
  const after=ready({...s,plans:{}},plus(date,2))
  assert.equal(batch(after,plus(date,2),tomorrow).draft.text,'scheduled')
  assert.equal(batch(after,plus(date,2),'extra-'+date).draft.text,'optional')
  assert.equal(batch(after,plus(date,2)).draft.text,'')
})
