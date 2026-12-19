import test from 'node:test'
import assert from 'node:assert/strict'
import {appliedPrompt} from '../src/review/applied.mjs'
import {briefCues} from '../src/review/applied-briefs.mjs'
import {peerCues} from '../src/review/applied-peer.mjs'
import {assemblyCues,comparisonCues,writingCues} from '../src/review/applied-labs.mjs'
import {pairedCues,slotCues,rolloutCues,timingCues} from '../src/review/applied-simulations.mjs'
import {initial,mark} from '../src/core/state.mjs'
import {evidenceFor,practical,beginRetry} from '../src/core/practicals.mjs'
import activities from '../src/data/activities.json' with {type:'json'}
import {shorts,shortKey,updateBrief} from '../src/learn/objectives.mjs'
import {peer,peerKey,updatePeer} from '../src/review/proposals.mjs'
import {builds,comparisons,puzzleKey,updatePuzzle} from '../src/labs/fragment.mjs'
import {workshops} from '../src/author/menu.mjs'
import {exercises} from '../src/author/content.mjs'
import {writingKey} from '../src/author/draft.mjs'
import {scenarios,traceSources,simulate as trace,updateTrace} from '../src/labs/paired.mjs'
import {canaryWindows,canarySources,evaluate,updateCanary} from '../src/labs/canary.mjs'
import {slotSteps,slotSources} from '../src/slots/mission.mjs'
import {updateSlot} from '../src/slots/progress.mjs'
import {lessons,transfers,timingSources} from '../src/timing/content.mjs'
import {updateTiming} from '../src/timing/progress.mjs'
import {missions,simulate,stages} from '../src/release/index.mjs'
import {sources} from '../src/release/material.mjs'
import {releaseKey,updateRelease} from '../src/release/progress.mjs'

const day='2026-12-19'
const fresh=()=>initial(day)
const solved=(key,extra={})=>mark(fresh(),key,{hits:1,count:1,...extra},day)
const sameKeys=(cues,source)=>assert.deepEqual(Object.keys(cues).sort(),source.map(x=>x.id).sort())
const privateText='MY_PRIVATE_DRAFT_483'
function checkText(prompt,answer,where='') {
  assert.match(prompt,/\?$/,where)
  assert.match(answer,/\.$/,where)
  assert.ok(prompt.length>25&&prompt.length<=200,prompt)
  assert.ok(answer.length>20&&answer.length<=200,answer)
  assert.ok(!/\r|\n|undefined|\[object Object\]/.test(prompt+answer),where)
}
function check(card,where='') {
  assert.ok(card,'No recall prompt for '+where)
  const {prompt,answer,source}=card
  checkText(prompt,answer,where)
  assert.ok(!JSON.stringify(card).includes(privateText),where)
  assert.match(source.url,/^https:\/\//)
  assert.ok(source.label.trim().length>0)
  return card
}
function current(s,key) {
  const item=evidenceFor(s).find(x=>x.key===key)
  assert.ok(item,'Activity was not saved '+key)
  return check(appliedPrompt(s,item),key)
}
function matches(s,key,expected,refs) {
  const [prompt,answer,i=0]=expected
  assert.deepEqual(current(s,key),{prompt,answer,source:Array.isArray(refs)?refs[i]:refs})
}

test('All 124 supported activities have distinct oral prompts even when the saved draft is gone',()=>{
  sameKeys(briefCues,shorts)
  sameKeys(peerCues,peer)
  sameKeys(assemblyCues,builds)
  sameKeys(comparisonCues,comparisons)
  sameKeys(writingCues,workshops)
  assert.equal(pairedCues.length,scenarios.length)
  assert.equal(rolloutCues.length,canaryWindows.length)
  assert.equal(slotCues.length,slotSteps.length)
  assert.equal(timingCues.length,transfers.length)
  const keys=[
    ...Object.entries(activities).flatMap(([kind,rows])=>Object.keys(rows).map(id=>kind+'/'+id)),
    ...workshops.map(x=>writingKey(x.id)),...missions.map(x=>releaseKey(x.id)),
    'paired','timing','slot','rollout'
  ]
  assert.equal(keys.length,124)
  const done=keys.reduce((s,key)=>mark(s,key,{count:2,hits:1},day),fresh())
  const snapshot=structuredClone(done)
  const items=evidenceFor(done)
  assert.equal(items.length,keys.length)
  const cards=items.map(x=>check(appliedPrompt(done,x),x.key))
  assert.equal(new Set(cards.map(c=>c.prompt)).size,items.length)
  assert.deepEqual(done,snapshot)
  for(const x of items) {
    const changed=appliedPrompt(done,x)
    changed.source.label='altered'
    assert.notEqual(appliedPrompt(done,x).source.label,'altered')
  }
})

test('All short lessons select the first missed field, with a matching explanation and reference',()=>{
  for(const lesson of shorts)for(let mask=0;mask<4;mask++){
    let s=updateBrief(fresh(),lesson,{type:'begin'})
    for(const [field,f] of lesson.fields.entries()) {
      const index=(mask&(1<<field))?(f.correct+1)%3:f.correct
      s=updateBrief(s,lesson,{type:'select',field,index})
    }
    s=updateBrief(s,lesson,{type:'check'})
    matches(s,shortKey(lesson.id),briefCues[lesson.id][mask===2?1:0],lesson.source)
  }
})

test('Every peer verdict and reason leads to the relevant cue without echoing private notes',()=>{
  for(const p of peer)for(const verdict of [true,false])for(let choice=0;choice<p.choices.length;choice++) {
    let s=updatePeer(fresh(),p,{type:'verdict',value:verdict})
    s=updatePeer(s,p,{type:'reason',value:choice})
    s=updatePeer(s,p,{type:'note',value:privateText})
    s=updatePeer(s,p,{type:'check'})
    matches(s,peerKey(p),peerCues[p.id][Number(verdict===p.agreed)],p.source)
  }
})

test('All comparison combinations select the relevant case or contrast both when only the clue was missed',()=>{
  for(const x of comparisons)for(let code=0;code<27;code++) {
    let s=fresh()
    const answers=[code%3,Math.floor(code/3)%3,Math.floor(code/9)]
    for(const [group,index] of answers.entries())s=updatePuzzle(s,x,{type:'pick',group,index})
    s=updatePuzzle(s,x,{type:'check'})
    const n=answers[0]!==x.cases[0][1]?0:answers[1]!==x.cases[1][1]?1:2
    matches(s,puzzleKey(x),comparisonCues[x.id][n],x.sources)
  }
})

test('The eight rebuilds and ten blank-file workshops distinguish assisted syntax from unaided transfer',()=>{
  for(const assisted of [true,false]){
    for(const x of builds){
      let s=assisted?updatePuzzle(fresh(),x,{type:'hints'}):fresh()
      for(let index=0;index<x.slots.length;index++)s=updatePuzzle(s,x,{type:'toggle',index})
      s=updatePuzzle(s,x,{type:'check'})
      matches(s,puzzleKey(x),assemblyCues[x.id][assisted?0:1],x.source)
    }
    for(const x of exercises){
      const key=writingKey(x.id)
      const s=solved(key,{assisted})
      s.drafts[key]={step:'done',independent:{text:privateText}}
      matches(s,key,writingCues[x.id][assisted?0:1],x.sources)
    }
  }
})

test('An incorrect prediction on either platform leads back to that specific trigger, ref or guard',()=>{
  for(let miss=-1;miss<scenarios.length;miss++)for(const target of [0,1]) {
    let s=fresh()
    for(const [i,x] of scenarios.entries()) {
      for(const platform of [0,1]) {
        const index=(trace(x,platform).output+Number(i===miss&&platform===target))%3
        s=updateTrace(s,{type:'pick',platform,index})
      }
      s=updateTrace(s,{type:'submit'})
      if(i+1<scenarios.length)s=updateTrace(s,{type:'next'})
    }
    matches(s,'paired',pairedCues[miss<0?2:miss],traceSources)
  }
})

test('Each missed canary gate becomes a fresh question about that threshold after the retry succeeds',()=>{
  for(let miss=-1;miss<canaryWindows.length;miss++) {
    let s=fresh()
    for(const [i,w] of canaryWindows.entries()) {
      const {action,reason}=evaluate(w)
      if(i===miss){
        s=updateCanary(s,{type:'action',value:action==='hold'?'advance':'hold'})
        s=updateCanary(s,{type:'reason',value:reason})
        s=updateCanary(s,{type:'check'})
        s=updateCanary(s,{type:'retry'})
      }
      s=updateCanary(s,{type:'action',value:action})
      s=updateCanary(s,{type:'reason',value:reason})
      s=updateCanary(s,{type:'check'})
      s=updateCanary(s,{type:'next'})
    }
    matches(s,'rollout',rolloutCues[miss<0?1:miss],canarySources)
  }
})

test('Slot recalls use the specific missed field from the first-pass log across all eight operations',()=>{
  for(let miss=-1;miss<slotSteps.length;miss++)for(const field of [0,1]) {
    let s=fresh()
    for(const [i,x] of slotSteps.entries()){
      for(const [f,item] of x.fields.entries()) {
        const value=(item.correct+Number(i===miss&&field===f))%3
        s=updateSlot(s,{type:'select',field:f,value},day)
      }
      s=updateSlot(s,{type:'check'},day)
      if(i===miss){
        s=updateSlot(s,{type:'retry'},day)
        for(const [f,item] of x.fields.entries())
          s=updateSlot(s,{type:'select',field:f,value:item.correct},day)
        s=updateSlot(s,{type:'check'},day)
      }
      s=updateSlot(s,{type:'next'},day)
    }
    matches(s,'slot',miss<0?slotCues[1][1]:slotCues[miss][field],slotSources)
  }
})

function timed(guided,independent) {
  let s=fresh(),n=0
  for(const l of lessons) {
    for(const step of l.steps) {
      const index=(step.correct+Number(n++===guided))%step.choices.length
      s=updateTiming(s,{type:'choose',index},day)
      s=updateTiming(s,{type:'reveal'},day)
      s=updateTiming(s,{type:'advance'},day)
    }
    s=updateTiming(s,{type:'edit',index:0},day)
    s=updateTiming(s,{type:'advance'},day)
  }
  for(const [i,t] of transfers.entries()){
    s=updateTiming(s,{type:'choose',index:(t.correct+Number(i===independent))%t.choices.length},day)
    s=updateTiming(s,{type:i===transfers.length-1?'finish':'advance'},day)
  }
  return s
}
test('Timing prioritizes the independent transfer error and otherwise addresses a missed guided prediction',()=>{
  const guidedCues=[0,0,0,1,2,2]
  for(let guided=-1;guided<guidedCues.length;guided++)for(let independent=-1;independent<3;independent++) {
    const expected=independent>=0?independent:guidedCues[guided]??0
    matches(timed(guided,independent),'timing',timingCues[expected],timingSources)
  }
})

function releaseRun(id,missed=[]) {
  let s=fresh()
  const key=releaseKey(id)
  for(const [seen,stage] of stages.entries()) {
    const {step}=simulate(id,s.drafts[key]?.picks)
    const pick=missed.includes(stage.id)?step.options.find(x=>x.id!==step.correct).id:step.correct
    s=updateRelease(s,id,{type:'pick',seen,id:pick},day)
    s=updateRelease(s,id,{type:'commit',seen,id:pick},day)
    s=updateRelease(s,id,{type:'continue',seen:seen+1},day)
  }
  return s
}
test('Release recall follows the actual missed step and its reference or uses the final counterfactual for a perfect run',()=>{
  for(const m of missions) {
    const key=releaseKey(m.id)
    const perfect=releaseRun(m.id)
    const cue=current(perfect,key)
    const run=simulate(m.id,perfect.drafts[key].picks)
    assert.ok(cue.prompt.includes(run.summary.recall))
    assert.equal(cue.answer,run.summary.answer)
    assert.deepEqual(cue.source,sources.action)
    const labels=new Set()
    for(const x of stages){
      const s=releaseRun(m.id,[x.id])
      const row=simulate(m.id,s.drafts[key].picks).history.find(z=>!z.right)
      const actual=current(s,key)
      assert.equal(row.step.id,x.id)
      assert.deepEqual(actual.source,row.source)
      labels.add(actual.prompt)
    }
    assert.equal(labels.size,7)
  }
})
test('Consequences of earlier release choices change later approval and traffic recall',()=>{
  const key=releaseKey('exchange')
  const early=current(releaseRun('exchange',['approval']),key)
  const late=current(releaseRun('exchange',['jobs','approval']),key)
  assert.match(early.answer,/Iris/)
  assert.match(late.answer,/Noah/)
  assert.match(current(releaseRun('refunds',['identity','approval']),releaseKey('refunds')).answer,/Approve now/)
  for(const {id} of missions){
    const stale=current(releaseRun(id,stages.map(x=>x.id)),releaseKey(id))
    assert.match(stale.prompt,/600/)
    assert.match(stale.answer,/Hold/)
    assert.deepEqual(stale.source,sources.action)
  }
})

test('All 297 oral checks are concise, unique and usable without private drafts or an open activity',()=>{
  const prompts=[
    ...Object.values(briefCues),...Object.values(peerCues),...Object.values(assemblyCues),
    ...Object.values(comparisonCues),...Object.values(writingCues),pairedCues,...slotCues,rolloutCues,timingCues
  ].flat().map(([prompt,answer])=>{
    checkText(prompt,answer)
    return prompt
  })
  for(const {id} of missions){
    const key=releaseKey(id)
    const paths=[[],...stages.map(x=>[x.id]),['jobs','approval'],stages.map(x=>x.id)]
    for(const picks of paths)prompts.push(current(releaseRun(id,picks),key).prompt)
  }
  assert.equal(prompts.length,297)
  assert.equal(new Set(prompts).size,prompts.length)
})

test('Active retries, invalid saved paths and unsupported keys do not expose draft content or random topic cards',()=>{
  const key='release/exchange'
  const first=releaseRun('exchange',['jobs'])
  const initialCard=current(first,key)
  assert.match(initialCard.prompt,/partial success/)
  const retry=beginRetry(first,key,day)
  const fallback=current(retry,key)
  retry.drafts[key]=releaseRun('exchange',['approval']).drafts[key]
  assert.deepEqual(current(retry,key),fallback)
  assert.notDeepEqual(initialCard,fallback)
  const later=solved(key)
  later.drafts[key]={picks:Array(7).fill(privateText)}
  assert.deepEqual(current(later,key),fallback)
  for(const invalid of [null,undefined,{},'peer',practical('lab/join'),practical('incident/3.4'),
    {key:'__proto__',kind:'__proto__'},{kind:'brief',key:'brief/constructor'},
    {key:'slot/',kind:'slot'},{key:'release/refunds/other',kind:'release'},
    {kind:'slot',key:'timing'},{kind:'abc',key:'abc/3.4'},
    {kind:'write',key:'write/missing'},{kind:'release',key:'release/unknown'}])
    assert.equal(appliedPrompt(fresh(),invalid),null)
})
