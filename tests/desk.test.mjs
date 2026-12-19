import test from 'node:test'
import assert from 'node:assert/strict'
import {initial,mark} from '../src/core/state.mjs'
import {recordAttempt} from '../src/core/memory.mjs'
import {peer,peerScore,openPeer,peerKey,newPeer,updatePeer} from '../src/review/proposals.mjs'
import {notebookEntry,queue,activityScores,plannedReviewOptions} from '../src/review/desk.mjs'
import {questions,topics,forms} from '../src/core/questions.mjs'
import {objectives,guideLink,selectObjectives,objectiveLinks,activityLevel,shorts,shortBy,shortKey,togglePin,newBrief,updateBrief} from '../src/learn/objectives.mjs'
test('Every skill in the objective explorer has a timed-paper-independent applied exercise',()=>{
  const counts={}
  for(const item of objectives) {
    const links=objectiveLinks(item)
    const active=links.filter(x=>['question','incident','peer','lab','brief'].includes(x.kind))
    if(!active.length) counts[item.id]=item.title
    for(const entry of active) if(entry.kind==='question') assert.ok(!questions[entry.id].form)
  }
  assert.deepEqual(counts,{})
  assert.equal(guideLink(objectives[0],'1.1').startsWith('#/guide/1.1'),true)
})
test('All supplemental lessons check both decisions and preserve original results and pinned scopes',()=>{
  assert.equal(shorts.length,54)
  let s=initial()
  for(const x of shorts) {
    const key=shortKey(x.id)
    s=togglePin(s,x.id)
    s=updateBrief(s,x,{type:'select',field:0,index:2})
    assert.equal(s.drafts[key],undefined)
    s=updateBrief(s,x,{type:'begin'})
    s=updateBrief(s,x,{type:'select',field:0,index:(x.fields[0].correct+1)%3})
    s=updateBrief(s,x,{type:'check'})
    assert.equal(s.done[key],undefined)
    s=updateBrief(s,x,{type:'select',field:1,index:x.fields[1].correct})
    s=updateBrief(s,x,{type:'check'})
    assert.equal(s.done[key].hits,1)
    assert.equal(notebookEntry(key).topic,x.topic)
    s=updateBrief(s,x,{type:'reset'})
    for(const [field,item] of x.fields.entries()) s=updateBrief(s,x,{type:'select',field,index:item.correct})
    s=updateBrief(s,x,{type:'check'})
    assert.equal(s.done[key].hits,2)
    assert.equal(s.done[key].firstHits,1)
  }
  assert.equal(selectObjectives(s,{status:'pins'}).length,shorts.length)
  assert.equal(selectObjectives(s,{status:'unfinished',shortOnly:true}).length,0)
  assert.equal(selectObjectives(s,{scope:'3',shortOnly:true}).length,17)
  assert.equal(selectObjectives(s,{scope:'1',shortOnly:true}).length,11)
  assert.equal(selectObjectives(s,{query:'CalVer'}).length>0,true)
})
test('Reading, answering, retaining and then slipping leave distinct evidence',()=>{
  const item=objectives.find(o=>o.activities.some(a=>a.kind==='guide')&&o.activities.some(a=>a.kind==='question'))
  const q=item.activities.find(a=>a.kind==='question').id
  const g=item.activities.find(a=>a.kind==='guide').id
  let s=initial()
  assert.equal(activityLevel(s,item),'open')
  s=mark(s,'guide/'+g)
  assert.equal(activityLevel(s,item),'read')
  s.records[q]=recordAttempt(undefined,{confidence:2,right:true},'2026-12-19')
  assert.equal(activityLevel(s,item),'tried')
  s.records[q]=recordAttempt(s.records[q],{confidence:2,right:true},'2026-12-20')
  assert.equal(activityLevel(s,item),'retained')
  s.records[q]=recordAttempt(s.records[q],{confidence:2,right:false},'2026-12-22')
  assert.equal(activityLevel(s,item),'repair')
})
test('Peer review locks verdict and reason only after deliberate submission',()=>{
  for(const t of topics){
    let s=initial()
    const first=openPeer(s,t.id)
    const key=peerKey(first)
    s=updatePeer(s,first,{type:'reason',value:1})
    assert.equal(s.drafts[key],undefined)
    s=updatePeer(s,first,{type:'verdict',value:!first.agreed})
    s=updatePeer(s,first,{type:'check'})
    assert.equal(s.done[key],undefined)
    s=updatePeer(s,first,{type:'reason',value:first.correct})
    s=updatePeer(s,first,{type:'check'})
    assert.equal(s.done[key].hits,1)
    assert.equal(s.done[key].reason,true)
    assert.equal(s.done[key].verdict,false)
    assert.notEqual(openPeer(s,t.id).id,first.id)
    assert.equal(notebookEntry(key).title,first.subject)
    assert.equal(activityScores(s)[t.id].peer.length,1)
    assert.equal(updatePeer(s,first,{type:'verdict',value:first.agreed}),s)
  }
})
test('Review groups take the last flag and distinguish blanks from incorrect attempts',()=>{
  const [a,b,c]=forms.placement
  const s=initial()
  s.history=[{rows:[{id:a,blank:false,flag:false},{id:b,blank:true,flag:true}]},{rows:[{id:a,blank:true,flag:true}]}]
  const today='2026-12-20'
  s.records[a]=recordAttempt(undefined,{right:false,confidence:2},today)
  s.records[c]=recordAttempt(undefined,{right:true,confidence:0},today)
  const q=queue(s,today)
  assert.deepEqual(q.blind,[a])
  assert.deepEqual(q.flagged,[b])
  assert.deepEqual(q.blanks,[b])
  assert.deepEqual(q.unsure,[c])
  assert.deepEqual(q.upcoming,[c])
  const plan={tasks:[{kind:'review',key:'review/'+today,title:'Recall',options:{ordered:[a]}}]}
  assert.equal(plannedReviewOptions(plan,q.due).key,'review/'+today)
})
