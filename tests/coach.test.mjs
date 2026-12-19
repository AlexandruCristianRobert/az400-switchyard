import {test} from 'node:test'
import assert from 'node:assert/strict'
import {coaching,coachRow,related} from '../src/coach/index.mjs'
import {forms,questions,lessonBy,keys} from '../src/core/questions.mjs'
import {begin,initial} from '../src/core/state.mjs'
import {summary} from '../src/core/results.mjs'
import {challenges,incidents} from '../src/core/catalog.mjs'
import {shorts,shortKey} from '../src/learn/objectives.mjs'
import {storyKey} from '../src/learn/investigation.mjs'
import {peer,peerKey} from '../src/review/proposals.mjs'
import {builds,comparisons,puzzleKey} from '../src/labs/fragment.mjs'
import {labKey} from '../src/labs/exercise.mjs'

const ids=keys
const urls=new Map([
  ['#/timing','timing'],['#/trace','paired'],['#/rollout','rollout'],['#/slot','slot'],
  ...challenges.map(x=>['#/lab/'+x.id,labKey(x)]),
  ...incidents.map(x=>['#/investigate/'+x.id,storyKey(x)]),
  ...shorts.map(x=>['#/brief/'+x.id,shortKey(x.id)]),
  ...peer.map(x=>['#/review/peer/'+x.id,peerKey(x)]),
  ...builds.map(x=>['#/build/'+x.id,puzzleKey(x)]),
  ...comparisons.map(x=>['#/compare/'+x.id,puzzleKey(x)]),
  ...Object.entries(lessonBy).flatMap(([topic,lesson])=>lesson.steps.map((_,i)=>['#/guide/'+topic+'/'+(i+1),'guide/'+topic]))
])

test('Each assessed decision has an original transfer prompt and a specific reachable activity',()=>{
  const prompts=new Set()
  const advice=new Set()
  for(const id of ids) {
    const card=coaching(id)
    assert.equal(card?.id,id,id)
    assert.equal(card.topic,questions[id].topic,id)
    assert.equal(urls.get(card.url),card.key,id+' '+card.url)
    assert.equal(card.kind,card.key.split('/')[0],id)
    assert.ok(card.concept&&card.concept.length<=64,id)
    assert.ok(card.action&&card.action.length<=32,id)
    assert.ok(card.advice.endsWith('.')&&card.advice.length<=170,id)
    assert.ok(card.check.prompt.endsWith('?')&&card.check.prompt.length<=260,id)
    assert.ok(card.check.answer.length>12&&card.check.answer.length<=285,id)
    assert.notEqual(card.check.prompt,questions[id].prompt,id)
    assert.ok(!prompts.has(card.check.prompt),id)
    prompts.add(card.check.prompt)
    advice.add(card.advice)
    for(const text of [card.advice,card.check.prompt,card.check.answer]) {
      const parts=text.split('`')
      assert.equal(parts.length%2,1,'Unbalanced inline code in '+id)
      assert.ok(parts.every((part,i)=>!(i%2)||part.trim()),'Empty inline code in '+id)
    }
  }
  assert.equal(prompts.size,ids.length)
  assert.equal(advice.size,ids.length)
})

test('Most transfer prompts require a prediction or explanation, with no predictable binary answer',()=>{
  const answers=ids.map(id=>coaching(id).check.answer)
  const yes=answers.filter(x=>/^Yes\b/i.test(x)).length
  const no=answers.filter(x=>/^No\b/i.test(x)).length
  assert.ok(yes+no<=answers.length*0.2)
  assert.ok(Math.abs(yes-no)<=Math.max(2,(yes+no)*0.2))
})

test('One error among correct answers in the same topic always leads back to that exact decision',()=>{
  for(const id of ids) {
    const peers=ids.filter(q=>questions[q].topic===questions[id].topic)
    const rows=peers.map(q=>({id:q,right:q!==id,confidence:2}))
    const result={rows,hits:rows.length-1}
    const {target}=summary(result)
    assert.equal(target.id,questions[id].topic,id)
    assert.equal(coachRow(result,target.id)?.id,id,id)
  }
})

test('Related practice is standalone, excludes current items and never reveals another assessment',()=>{
  for(const id of ids) {
    const pool=related(id,{limit:1000})
    assert.equal(pool.length,new Set(pool).size,id)
    assert.deepEqual(related(id),pool.slice(0,3))
    assert.deepEqual(related(id,{exclude:pool}),[])
    assert.deepEqual(related(id,{limit:0}),[])
    for(const pick of pool) {
      const others=pool.filter(x=>x!==pick)
      assert.deepEqual(related(id,{exclude:others}),[pick])
      assert.deepEqual(related(id,{records:{[pick]:{day:'2026-12-19'}}}),[...others,pick].slice(0,3))
    }
    for(const candidate of pool) {
      const q=questions[candidate]
      assert.notEqual(candidate,id)
      assert.ok(q&&!q.form&&!q.caseId,id+' → '+candidate)
    }
  }
})

test('A confident variable timing error leads to the timing trace, with genuine alternatives',()=>{
  const result={rows:[
    {id:'p05',right:true,confidence:1},
    {id:'p01',right:false,confidence:2},
    {id:'p08',right:false,confidence:0}
  ]}
  const row=coachRow(result,'3.4')
  assert.equal(row.id,'p01')
  assert.equal(coaching(row.id).url,'#/timing')
  assert.deepEqual(related(row.id),['cp-expression-time','cp-runtime-structure'])
  assert.deepEqual(related(row.id,{exclude:['cp-expression-time']}),['cp-runtime-structure'])
  assert.deepEqual(related(row.id,{records:{'cp-expression-time':{day:'2026-12-19'}},limit:1}),['cp-runtime-structure'])
  assert.deepEqual(related(row.id,{records:{
    'cp-expression-time':{day:'2026-12-19',tries:1},'cp-runtime-structure':{day:'2026-12-16',tries:3}
  }}),['cp-runtime-structure','cp-expression-time'])
  assert.equal(coachRow(result,'4.2').id,'p08')
  assert.equal(coachRow(result,'1.1'),null)
})

test('Risk ordering prefers confident misses and remains stable for ties',()=>{
  const rows=[
    {id:'p10',right:true,confidence:2,flag:true},
    {id:'p09',right:false,blank:true},
    {id:'p08',right:true,confidence:0},
    {id:'p07',right:false,confidence:0},
    {id:'p06',right:false,confidence:2}
  ]
  for(let n=1;n<=rows.length;n++) assert.equal(coachRow({rows:rows.slice(0,n)}),rows[n-1])
  assert.equal(coachRow({rows:[...rows,{id:'p03',right:false,confidence:2}]}),rows.at(-1))
  assert.equal(coachRow({rows:[{id:'p09',right:true,confidence:2},{id:'p01',right:true,confidence:null}]}),null)
  assert.equal(coachRow({rows:[{id:'p01',answer:[]}]}),null)
  assert.equal(coachRow({rows:[null]}),null)
})

test('Unknown rows never receive filler and every concept has a hand-matched alternative',()=>{
  for(const id of ['','__proto__','constructor',undefined,'bad-card']) {
    assert.equal(coaching(id),null)
    assert.deepEqual(related(id),[])
    assert.equal(coachRow({rows:[{id,right:false,confidence:2}]}),null)
  }
  assert.deepEqual(related('p02'),['xr-p02-1','xr-p02-2'])
  assert.deepEqual(related('xr-p02-1'),['xr-p02-2'])
  for(const id of ids)assert.ok(related(id).length,id)
  assert.match(coaching('p02').check.prompt,/Was Ever/)
  assert.equal(coachRow(null),null)
})

test('A learner can start every follow-up set without seeing a form or case question',()=>{
  const s=initial('2026-12-19')
  const formsAndCases=new Set([...Object.values(forms).flat(),...ids.filter(id=>questions[id].caseId)])
  for(const id of ids) {
    const list=related(id)
    if(!list.length) continue
    const {active}=begin(s,{ordered:list,title:coaching(id).concept},1000,()=>0.5)
    assert.deepEqual(active.rows.map(row=>row.id),list)
    assert.ok(active.rows.every(row=>!formsAndCases.has(row.id)))
    assert.equal(active.deadline,null)
  }
})

test('Deployment, pipeline and identity mistakes route to the relevant practice',()=>{
  for(const [id,url] of [
    ['p01','timing'],['cp-expression-time','timing'],['cp-runtime-structure','lab/parameter'],
    ['cp-join','lab/join'],['cp-actions-dep','lab/gh-needs'],['a15','lab/signal'],
    ['cp-output-job','lab/output'],['cp-branch-only','lab/guard'],['a39','lab/gh-filters'],
    ['cp-dock-package','lab/artifact'],['cp-dock-report','lab/results'],
    ['b35','slot'],['cp-swap-back','slot'],['cp-slot-settings','slot'],
    ['cp-canary-errors','rollout'],['cp-traffic-mixture','rollout'],
    ['cp-environment-review','lab/gh-review'],['cp-vault-yaml','lab/gh-oidc'],
    ['cp-dependency-race','lab/gh-needs'],['cp-wind-storage','build/bicep'],
    ['cp-rail-review','review/peer/peer-2.1-b'],['cp-sky-query','build/kql'],
    ['a25','trace'],['a30','investigate/3.6'],['cp-stage-result','lab/signal'],
    ['cp-static-check','guide/3.7/2'],['cp-sky-trace','investigate/5.2'],
    ['xt-cp-range-read','brief/1.3-04'],['xr-b34-2','lab/artifact'],['xr-a37-2','guide/5.2/2']
  ]) assert.equal(coaching(id).url,'#/'+url,id)
})

test('Different decisions within the same pipeline objective use different exercises',()=>{
  assert.equal(questions.p01.topic,questions.a15.topic)
  assert.equal(questions.a15.topic,questions.a25.topic)
  assert.equal(coaching('p01').url,'#/timing')
  assert.equal(coaching('a15').url,'#/lab/signal')
  assert.equal(coaching('a25').url,'#/trace')
  assert.equal(related('a15')[0],'cp-stage-result')
  assert.deepEqual(related('a25'),['xr-a25-1','xr-a25-2'])
  assert.match(coaching('a15').check.answer,/dependencies\.Scan\.outputs/)
  assert.match(coaching('cp-stage-result').check.answer,/stageDependencies\.Build\.Pack\.outputs/)
})

test('Counterfactuals are independent of answers, hints and stored progress',()=>{
  const card=coaching('p01'),other=related('p01')
  assert.throws(()=>{card.check.answer='changed'},TypeError)
  assert.throws(()=>{card.url='#/session'},TypeError)
  other.reverse()
  assert.deepEqual(related('p01'),['cp-expression-time','cp-runtime-structure'])
  assert.equal(card.url,'#/timing')
  assert.deepEqual(related('p01',{exclude:other}),[])
  assert.deepEqual(related('p01',{limit:-1}),[])
})
