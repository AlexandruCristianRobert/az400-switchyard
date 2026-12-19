import test from 'node:test'
import assert from 'node:assert/strict'
import {contrasts} from '../src/dialect/examples.mjs'
import {draftFor,updateRound} from '../src/dialect/progress.mjs'
import {newRound,checked,side,ended,accepts,independent,correctCount,decks,keys,validRound,syntaxKey,resultKey,spell,syntaxSummary,validSyntaxRecord} from '../src/dialect/model.mjs'
import {initial,ready} from '../src/core/state.mjs'
import {route,plan,activityUrl} from '../src/core/route.mjs'
import {catalog} from '../src/core/planner.mjs'
import {pack,readBackup} from '../src/core/backup.mjs'
import {findActivities} from '../src/base/find.mjs'
import {recap,plainReview} from '../src/review/recap.mjs'

const date='2026-12-19',next='2026-12-20'
const setup=()=>ready(initial(date),date)
const recover=s=>readBackup(pack(s)).state
function send(s,name,type,text,day=date){
  const d=draftFor(s,name,day)
  const key=d.order[d.index]
  return updateRound(s,name,{type,text,index:d.index,key},day)
}
function round(s,deck,day=date,slips=false){
  let d=draftFor(s,deck,day)
  if(ended(d)){
    s=send(s,deck,'again',null,day)
    d=draftFor(s,deck,day)
  }
  for(const [index,key] of d.order.entries()){
    const {item,dest}=side(key)
    const word=slips&&index===0?'unknown':item[dest][0]
    const before=s
    s=send(s,deck,'edit',word,day)
    assert.notEqual(s,before)
    assert.equal(s.last.key,syntaxKey(deck))
    if(slips&&index===1)s=send(s,deck,'hint',null,day)
    assert.equal(send(s,deck,'check','outdated',day),s)
    s=send(s,deck,slips&&index===2?'reveal':'check',word,day)
    assert.equal(send(s,deck,'check',word,day),s)
    const checking=draftFor(s,deck,day)
    assert.ok(checked(checking))
    assert.ok(validRound(deck,checking))
    assert.equal(independent(key,checking.steps[index]),!slips||index>=3)
    assert.equal(s.syntax[key].right,!slips||index>=3)
    s=recover(send(s,deck,'next',null,day))
    assert.equal(s.drafts[syntaxKey(deck)].index,index+1)
  }
  assert.equal(s.last,null)
  assert.equal(s.done[resultKey(deck)].hits,slips?3:6)
  assert.equal(s.done[resultKey(deck)].count,6)
  return s
}

test('Both directions, accepted alternatives and case-specific keys agree with the reference',()=>{
  assert.equal(keys.length,48)
  for(const key of keys){
    const {item,id,dest}=side(key)
    const x=contrasts.find(c=>c.id===id)
    assert.equal(item.topic,x.topic)
    assert.deepEqual(item[dest],[x[dest].answer,...x[dest].accept])
    for(const answer of item[dest]){
      assert.equal(accepts(key,' '+answer+' '),true)
      assert.equal(accepts(key,answer+':'),false)
    }
    assert.ok(!accepts(key,''))
    assert.ok(!accepts(key,undefined))
    assert.ok(!accepts(key,123))
    assert.ok(findActivities(x.title,'Labs').some(y=>y.path==='syntax/see/'+id),id)
  }
  for(const [k,v] of [['secret/azure','$(proofkey)'],['secret/github','secrets.pRoof_Key'],['workspace/azure','pipeline.workspace'],['emit/azure','isoutput']]){
    assert.ok(accepts(k,v),v)
  }
  for(const [k,v] of [['emit/github','github_output'],['workspace/github','github_workspace'],['secret/github','other.proof_key'],['join/azure','needs'],['join/github','dependsOn']]){
    assert.equal(accepts(k,v),false)
  }
})
test('Two ordinary rounds per group cover all 48 typed decisions with an independent record per side',()=>{
  let s=setup()
  for(const deck of decks.slice(0,4)){
    const direction=newRound(s,deck.id,date).order
    assert.equal(new Set(direction.map(k=>side(k).id)).size,6)
    assert.equal(direction.filter(k=>k.endsWith('/azure')).length,3)
    s=round(s,deck.id)
    assert.equal(correctCount(draftFor(s,deck.id,date)),6)
    assert.equal(syntaxSummary(s,date,deck.id).right,6)
    const second=newRound(s,deck.id,date).order
    assert.ok(direction.every(k=>!second.includes(k)))
    s=round(s,deck.id)
    assert.equal(s.done[resultKey(deck.id)].rounds,2)
  }
  assert.deepEqual(syntaxSummary(s,date),{missed:0,right:48,total:48,tried:48,due:0,retained:0})
  assert.equal(syntaxSummary(s,next).due,48)
  assert.deepEqual(s.records,{})
  assert.deepEqual(s.history,[])
  s=round(s,'mix',next)
  assert.equal(syntaxSummary(s,next).retained,6)
  assert.equal(syntaxSummary(s,next).due,42)
})
test('Hints, answers and corrections stay separate from a delayed recall and the first score',()=>{
  let s=round(setup(),'jobs',date,true)
  const mistakes=draftFor(s,'jobs',date).order.slice(0,3)
  assert.equal(syntaxSummary(s,date).missed,3)
  const report=recap(s,date,date)
  assert.equal(report.syntax,6)
  assert.equal(report.cards[0].label,'YAML to revisit')
  assert.ok(report.cards.every(c=>c.source.url.startsWith('https://')))
  assert.ok(!plainReview(report).includes('unknown'))
  assert.equal(report.answered,0)
  const mixed=newRound(s,'mix',date)
  assert.deepEqual(new Set(mixed.order.slice(0,3)),new Set(mistakes))
  assert.equal(new Set(mixed.order.map(k=>side(k).id)).size,6)
  s=round(s,'mix')
  assert.equal(syntaxSummary(s,date).missed,0)
  assert.equal(syntaxSummary(s,date).retained,0)
  s=round(s,'jobs')
  assert.equal(s.done['syntax/jobs'].firstHits,3)
  assert.equal(s.done['syntax/jobs'].hits,6)
  assert.equal(s.syntax[mistakes[0]].tries,2)
  const first=spell(null,true,date)
  const second=spell(first,true,date)
  assert.equal(second.due,next)
  const late=spell(second,true,next)
  assert.equal(late.due,'2026-12-23')
  assert.equal(late.retained,1)
  assert.equal(spell(late,true,'2026-12-21').due,late.due)
  assert.equal(spell(late,false,'2026-12-21').retained,0)
})
test('Unstarted sets, restored checks, older exports and invalid submissions keep the planner safe',()=>{
  const base=setup()
  delete base.syntax
  const older=recover(base)
  const d=draftFor(older,'jobs',date)
  assert.equal(updateRound(older,'mystery',{}),older)
  assert.equal(send(older,'jobs','edit','a'.repeat(89)),older)
  assert.equal(send(older,'jobs','check',''),older)
  assert.equal(updateRound(older,'jobs',{key:d.order[2],type:'next',index:0},date),older)
  let s=send(older,'jobs','edit','dependsOn')
  s=recover(send(s,'jobs','check','dependsOn'))
  const draft=s.drafts['spelling/jobs']
  assert.ok(checked(draft))
  assert.equal(send(s,'jobs','edit','foo'),s)
  assert.equal(send(s,'jobs','next').drafts['spelling/jobs'].index,1)
  for(const bad of [{order:[]},{order:Array(6).fill(d.order[0])},{index:4},{hint:true},{text:'b'},{steps:[{}]},{steps:[null]}]){
    assert.throws(()=>pack({...s,drafts:{'spelling/jobs':{...draft,...bad}}}))
  }
  assert.throws(()=>pack({...s,drafts:{'spelling/triggers':draft}}))
  assert.throws(()=>pack({...s,syntax:{bad:s.syntax[d.order[0]]}}))
  assert.equal(validSyntaxRecord(d.order[0],{...s.syntax[d.order[0]],tries:-1}),false)
  assert.equal(validSyntaxRecord(d.order[0],{...s.syntax[d.order[0]],level:0}),false)
})
test('The five comparison sets have one place each in the optional or required study plan',()=>{
  const s=setup(),r=route(s.profile,date)
  const tasks=r.days.flatMap(d=>{
    const p=plan(s,r,catalog,d)
    assert.ok(p.total<=180)
    return [...p.tasks,...p.optional].filter(x=>x.kind==='syntax')
  })
  assert.equal(tasks.length,5)
  for(const item of tasks)assert.equal(activityUrl(item),'#/syntax/'+item.id)
})
