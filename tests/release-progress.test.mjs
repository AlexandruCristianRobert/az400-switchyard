import test from 'node:test'
import assert from 'node:assert/strict'
import {initial,ready} from '../src/core/state.mjs'
import {practical,practiceQueue,beginRetry} from '../src/core/practicals.mjs'
import {pack,readBackup} from '../src/core/backup.mjs'
import {missions,simulate} from '../src/release/index.mjs'
import {releaseKey,releaseDraft,updateRelease,validReleaseDraft,alternate} from '../src/release/progress.mjs'
import {plan,route} from '../src/core/route.mjs'
import {catalog} from '../src/core/planner.mjs'
const day='2026-12-19'
const fresh=()=>ready(initial(day),day)
const restore=s=>readBackup(pack(s)).state
function play(s,id,misses) {
  const key=releaseKey(id)
  const original=s.done[key]
  for(let i=0;i<7;i++){
    const current=releaseDraft(s,id)
    const {step}=simulate(id,current.picks)
    const choice=misses.includes(i)?step.options.find(x=>x.id!==step.correct).id:step.correct
    const action=(type,seen=i)=>({type,seen,id:choice})
    assert.equal(updateRelease(s,id,action('commit'),day),s)
    s=restore(updateRelease(s,id,action('pick'),day))
    assert.equal(s.last.key,key)
    assert.equal(s.drafts[key].pending,choice)
    assert.equal(updateRelease(s,id,action('commit',i-1),day),s)
    s=restore(updateRelease(s,id,action('commit'),day))
    assert.equal(s.drafts[key].feedback,true)
    assert.equal(s.drafts[key].pending,null)
    assert.equal(s.drafts[key].picks.length,i+1)
    assert.deepEqual(s.done[key],original)
    assert.equal(updateRelease(s,id,action('commit'),day),s)
    assert.equal(updateRelease(s,id,action('pick',i+1),day),s)
    s=restore(updateRelease(s,id,action('continue',i+1),day))
    assert.equal(updateRelease(s,id,action('continue',i+1),day),s)
  }
  assert.equal(s.done[key].hits,7-misses.length)
  assert.equal(s.last,null)
  return s
}
for(const {id,title} of missions){
  const key=releaseKey(id)
  test(title+' keeps evidence and feedback until acknowledged, then a fresh run preserves its first mark',()=>{
    let s=play(fresh(),id,[0,1,3,4])
    assert.equal(practiceQueue(s)[0].key,key)
    assert.equal(practical(key).url,'#/'+key)
    s=restore(updateRelease(s,id,{seen:7,type:'write',text:'Think about sample size.'},day))
    assert.equal(s.drafts[key].text,'Think about sample size.')
    s=restore(updateRelease(s,id,{seen:7,type:'reveal'},day))
    assert.ok(s.drafts[key].reveal)
    assert.equal(updateRelease(s,id,{type:'write',text:'Other',seen:7},day),s)
    s=play(restore(beginRetry(s,key,day)),id,[])
    assert.equal(s.done[key].firstHits,3)
    assert.deepEqual(practiceQueue(s),[])
    s=restore(updateRelease(s,id,{seen:7,type:'reset'},day))
    assert.equal(s.done[key].hits,7)
    assert.equal(s.drafts[key].picks.length,0)
    assert.ok(s.redo[key])
    assert.equal(s.last.key,key)
  })
  test(title+' supports comparing decisions without changing a submitted run',()=>{
    const s=play(fresh(),id,[1,5,6])
    const snapshot=structuredClone(s)
    const {picks}=s.drafts[key]
    const before=alternate(id,picks)
    assert.deepEqual(before.path,picks)
    const best=alternate(id,picks,{},'best')
    assert.equal(best.run.hits,7)
    assert.equal(best.run.board.delay,0)
    assert.equal(best.run.board.traffic,id==='refunds'?0:25)
    const worst=alternate(id,picks,{},'delay')
    assert.equal(worst.run.board.traffic,10)
    assert.equal(worst.run.board.delay,34)
    assert.notEqual(worst.run.history[4].step.correct,best.run.history[4].step.correct)
    for(const mode of ['mine','delay','best'])for(const [i,h] of before.run.history.entries()){
      for(const choice of h.step.options){
        const {run,path}=alternate(id,picks,{[i]:choice.id},mode)
        assert.deepEqual(simulate(id,path),run)
        assert.equal(path[i],choice.id)
      }
    }
    assert.deepEqual(s,snapshot)
  })
  test(title+' rejects invalid pending decisions and forged or premature debriefs',()=>{
    const valid=releaseDraft(fresh(),id)
    assert.ok(validReleaseDraft(id,valid))
    for(const patch of [{feedback:true},{pending:'bad'},{picks:['unknown']},{picks:null},{text:'too early'},{reveal:true},{text:0}]){
      const d={...valid,...patch}
      assert.equal(validReleaseDraft(id,d),false)
      assert.throws(()=>pack({...fresh(),drafts:{[key]:d}}))
    }
    assert.throws(()=>alternate(id,[]))
    assert.equal(validReleaseDraft('constructor',valid),false)
  })
}
test('Both production exercises fit the pipeline-first schedule before the second rehearsal',()=>{
  const s=fresh(),r=route(s.profile,day)
  const rows=r.days.map(d=>plan(s,r,catalog,d))
  for(const m of missions) {
    const row=rows.find(p=>p.tasks.some(x=>x.key===releaseKey(m.id)))
    assert.ok(row)
    assert.ok(row.total<=180)
    assert.ok(row.date<'2026-12-29')
  }
})
