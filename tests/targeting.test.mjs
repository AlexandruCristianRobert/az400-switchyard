import test from 'node:test'
import assert from 'node:assert/strict'
import {initial,ready,begin,finish,editSession,replan} from '../src/core/state.mjs'
import {failedRetries,acknowledge} from '../src/core/results.mjs'
import {catalog,questions,forms} from '../src/core/planner.mjs'
import {coaching,related} from '../src/coach/index.mjs'
import {transferFor,validPair} from '../src/core/targeting.mjs'
import {plan,route} from '../src/core/route.mjs'
import {pack,readBackup} from '../src/core/backup.mjs'
import {simulate} from '../scripts/schedule.mjs'
import {recap} from '../src/review/recap.mjs'

const date='2026-12-19',eve='2026-12-30'
const now=day=>Date.parse(day+'T11:00:00')
const task=(s,date,id)=>plan(s,route(s.profile,date),catalog).tasks.find(t=>t.id===id)
const options=x=>({...x.options,title:x.title,key:x.key})
const fresh=()=>ready(initial(date),date)
const recover=s=>readBackup(pack(s)).state
function answer(id,wrong){
  const q=questions[id]
  const a=q.correct.slice()
  if(wrong){
    if(q.kind==='match'||q.kind==='sequence')a.push(a.shift())
    else a[0]=Array.from({length:q.size},(_,i)=>i).find(i=>!q.correct.includes(i))
  }
  return a
}
function attempt(s,options,missed=[],time=now(date),opts={}){
  s=begin(s,options,time)
  const {id,rows}=s.active
  for(const [i,row] of rows.entries()){
    if(i)s=editSession(s,id,{jump:i},++time)
    if(opts.skip?.includes(row.id))continue
    s=editSession(s,id,{question:row.id,answer:answer(row.id,missed.includes(row.id)),
      confidence:opts.unsure?.includes(row.id)?1:2,toggle:opts.flag?.includes(row.id),check:true},++time)
  }
  return finish(s,id,++time)
}
const placement=missed=>attempt(fresh(),{form:'placement'},missed)
test('The compact index only offers explicitly matched follow-ups from the standalone library',()=>{
  for(const q of Object.values(questions)){
    assert.equal(q.concept,coaching(q.id).concept)
    assert.deepEqual(q.links,related(q.id,{limit:100}))
    for(const id of q.links)assert.ok(validPair({id,from:q.id}),q.id+' → '+id)
    assert.ok(!validPair({id:q.id,from:q.id}))
  }
})
for(const from of forms.placement){
  test(from+' gets a genuinely new, matched question after a single miss across 200 question draws',()=>{
    const s=placement([from])
    const target=task(s,date,'target')
    const {pair}=target.options
    assert.equal(pair.from,from)
    assert.ok(questions[from].links.includes(pair.id))
    assert.ok(target.why.includes(questions[from].concept))
    let seed=147
    const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
    for(let i=0;i<200;i++){
      const started=begin(s,options(target),now(date)+500+i,rng)
      const ids=started.active.rows.map(row=>row.id)
      assert.equal(ids.length,5)
      assert.equal(new Set(ids).size,5)
      assert.equal(ids[0],pair.id)
      assert.ok(ids.every(id=>!forms.placement.includes(id)&&!forms.a.includes(id)&&!forms.b.includes(id)))
      if(i)continue
      const restored=recover(started)
      assert.deepEqual(task(restored,date,'target').options.pair,pair)
      assert.deepEqual(restored.active.pair,pair)
    }
    const scored=attempt(s,options(target),[],now(date)+1000)
    const again=recover(scored)
    assert.deepEqual(again.history[0].pair,pair)
    assert.deepEqual(again.records[from],s.records[from])
    assert.deepEqual(task(again,date,'target').options.pair,pair)
  })
}
test('Never repeat a sibling the learner has already seen, leak an exam paper, or substitute an unlinked question',()=>{
  const s=placement(['p04'])
  const target=task(s,date,'target')
  assert.equal(target.topic,'3.2')
  const pair=target.options.pair
  assert.equal(pair.id,'cp-matrix-finish')
  assert.equal(questions[pair.id].topic,'3.3')
  for(const key of ['picks','sweep'])assert.equal(transferFor(s,date,{[key]:[pair.id]},{placement:true}),undefined)
  const repeated=attempt(s,{ordered:[pair.id]},[],now(date)+500)
  assert.equal(task(repeated,date,'target').options.pair,undefined)
  assert.throws(()=>begin(repeated,options(target)),/follow-up/)
  const started=begin(s,options(target))
  for(const id of [forms.a[0],forms.b[0],'p07','cp-runtime-structure','toString']){
    assert.throws(()=>begin(s,{...options(target),pair:{...pair,id}}))
    assert.throws(()=>pack({...started,active:{...started.active,pair:{...pair,id}}}))
  }
})
test('Keep the original score and prior misses while targeting only the failed retry in this check',()=>{
  let s=placement(['p01','p06'])
  const result=s.history[0],key='reflect/'+result.id
  s=acknowledge(s,result.id,'p01',answer('p01'),date)
  assert.equal(task(s,date,'target').options.pair.from,'p06')
  assert.equal(s.records.p01.due,'2026-12-20')
  s=recover(acknowledge(s,result.id,'p06',answer('p06',true),date))
  assert.equal(task(s,date,'target').options.pair.from,'p06')
  assert.equal(s.history[0].hits,8)
  assert.deepEqual(failedRetries(s,s.history[0]).map(r=>r.id),['p06'])
  assert.deepEqual(s.done[key].failed,['p06'])
  assert.equal(s.done[key].hits,1)
  assert.equal(s.done[key].retried,2)
  assert.equal(s.records.p06.tries,1)
  assert.equal(s.records.p06.due,date)
  assert.equal(s.records.p01.right,false)
  for(const failed of ['p06',['p07'],['p06','p06'],['p06','p01'],['bad'],{}]){
    assert.throws(()=>pack({...s,done:{...s.done,[key]:{...s.done[key],failed}}}))
  }
})
test('Reloading in the middle keeps failed retries, ignoring skipped retries and original answers which were never marked',()=>{
  let s=attempt(fresh(),{form:'placement'},['p01'],now(date),{flag:['p04'],unsure:['p06']})
  const result=s.history[0],key='reflect/'+result.id
  s=recover(acknowledge(s,result.id,'p06',answer('p06',true),date))
  assert.deepEqual(s.drafts[key].failed,['p06'])
  assert.equal(task(s,date,'target').options.pair.from,'p06')
  assert.throws(()=>pack({...s,drafts:{[key]:{...s.drafts[key],failed:['p01']}}}))
  s=acknowledge(s,result.id,'p04',null,date)
  s=recover(acknowledge(s,result.id,'p01',null,date))
  assert.equal(s.done[key].retried,1)
  assert.deepEqual(s.done[key].failed,['p06'])
  assert.equal(s.records.p06.right,true)
  const legacy=structuredClone(s)
  delete legacy.done[key].failed
  assert.deepEqual(failedRetries(recover(legacy),result),[])
})
test('Day-before practice returns to all eight misses on B in twenty different runs without adding new material',()=>{
  let repeated=0
  for(let i=0;i<20;i++){
    const {s,dated}=simulate({errors:5,randomSeed:i*777+1,checkBackup:false})
    const paper=s.history.find(h=>h.form==='b')
    const missed=paper.rows.filter(r=>!r.right).map(r=>r.id)
    assert.equal(missed.length,8)
    const {due,closing}=s.plans[eve]
    const observed=s.history.filter(r=>['review/'+eve,'mix/'+eve].includes(r.key)).flatMap(h=>h.rows.map(r=>r.id))
    assert.deepEqual([...observed].sort(),missed.sort())
    assert.equal(due.length,3)
    assert.equal(closing.length,5)
    assert.equal(dated.at(-1).id,'final')
    assert.ok(dated.at(-1).total<=45)
    repeated+=observed.length
    if(i===0)recover(s)
  }
  assert.equal(repeated,160)
})
test('A guessed answer that failed on retry comes before corrected misses in the final practice and recap',()=>{
  const day='2026-12-29'
  const [guess,...misses]=forms.b.slice(0,9)
  let s=attempt(fresh(),{form:'b'},misses,now(day),{unsure:[guess]})
  const paper=s.history[0]
  for(const id of [guess,...misses])s=acknowledge(s,paper.id,id,answer(id,id===guess),day)
  s=recover(ready(s,eve))
  assert.equal(s.plans[eve].due[0],guess)
  for(const report of [recap(s,day,eve),recap(s,'',eve)]){
    assert.equal(report.cards[0].id,guess)
    assert.equal(report.cards[0].label,'Missed retry')
    assert.equal(report.correct,32)
  }
  assert.equal(s.history[0].hits,32)
  assert.equal(s.records[guess].right,true)
  s=attempt(s,{ordered:[guess]},[],now(eve))
  assert.equal(recap(s,day,eve).cards[0].label,'Missed retry')
  assert.equal(recap(s,'',eve).cards.find(c=>c.id===guess),undefined)
})
test('Only attempted questions are eligible on exam eve, even when a paper is mostly blank',()=>{
  const noHistory=ready(fresh(),eve)
  assert.deepEqual(noHistory.plans[eve].closing,[])
  assert.equal(task(noHistory,eve,'mix'),undefined)
  const ids=forms.b
  const s=ready(attempt(fresh(),{form:'b'},ids.slice(0,2),now('2026-12-29'),{skip:ids.slice(5),flag:[ids[2]]}),eve)
  const {due,closing}=s.plans[eve]
  assert.deepEqual(due,ids.slice(0,3))
  assert.deepEqual(closing,ids.slice(3,5))
  assert.deepEqual(task(s,eve,'mix').options.ordered,closing)
  assert.throws(()=>pack({...s,plans:{...s.plans,[eve]:{...s.plans[eve],closing:[ids[9]]}}}))
  assert.throws(()=>pack({...s,plans:{...s.plans,[eve]:{...s.plans[eve],closing:[due[0]]}}}))
  const changed=recover(replan(s,{priority:'balanced'},eve))
  assert.deepEqual(task(changed,eve,'mix').options.ordered,closing)
  let partial=attempt(s,{ordered:[closing[0]]},[closing[0]],now(eve))
  assert.deepEqual(task(partial,eve,'mix').options.ordered,closing.slice(1))
  partial=recover(attempt(partial,options(task(partial,eve,'mix')),[],now(eve)+500))
  assert.equal(partial.done['mix/'+eve].count,2)
  assert.equal(partial.done['mix/'+eve].hits,1)
  assert.equal(partial.done['review/'+eve],undefined)
  assert.ok(task(partial,eve,'mix').completed)
})
