import {test} from 'node:test'
import assert from 'node:assert/strict'
import {initial} from '../src/core/state.mjs'
import {lessons,transfers} from '../src/timing/content.mjs'
import {validTimingDraft} from '../src/timing/model.mjs'
import {updateTiming} from '../src/timing/progress.mjs'

const date='2026-12-19'
const fire=(s,type,index,day=date)=>updateTiming(s,{type,index},day)
const restore=s=>JSON.parse(JSON.stringify(s))

function guided(s) {
  for(const [lesson,l] of lessons.entries()) {
    for(const [step,item] of l.steps.entries()) {
      s=restore(fire(s,'choose',item.correct))
      const d=s.drafts.timing
      assert.equal(d.pick,item.correct)
      assert.equal(d.lesson,lesson)
      assert.equal(d.step,step)
      assert.ok(validTimingDraft(d))
      s=restore(fire(s,'reveal'))
      assert.ok(validTimingDraft(s.drafts.timing))
      s=fire(s,'advance')
    }
    s=restore(fire(s,'edit',0))
    assert.ok(validTimingDraft(s.drafts.timing))
    s=fire(s,'advance')
  }
  return s
}

function independent(s,n) {
  for(const [i,t] of transfers.entries()) {
    if(i<2) assert.equal(fire(s,'finish'),s)
    s=restore(fire(s,'choose',i<n?t.correct:(t.correct+1)%3))
    if(i<2) s=fire(s,'advance')
  }
  return s
}

test('setDraft records a resumable location and mark waits for explicit final submission',()=>{
  let s=initial(date)
  assert.equal(fire(s,'finish'),s)
  s=guided(s)
  assert.match(s.last.day,/^\d{4}-\d{2}-\d{2}$/)
  assert.deepEqual(s.last,{key:'timing',title:'Variable timing',url:'#/timing',day:s.last.day})
  assert.equal(s.drafts.timing.phase,'transfer')
  assert.deepEqual(s.done,{})
  s=independent(s,2)
  assert.deepEqual(s.done,{})
  assert.deepEqual(s.log,{})
  s=fire(s,'finish')
  assert.equal(s.last,null)
  assert.equal(s.drafts.timing.phase,'review')
  assert.deepEqual(s.done.timing,{
    topic:'3.4',hits:2,count:3,day:date,first:date,firstHits:2,solvedBefore:false
  })
  assert.deepEqual(s.log[date],['timing'])
  assert.deepEqual(s.records,{})
  assert.deepEqual(s.history,[])
  assert.equal(fire(s,'finish'),s)
})

test('replays retain a first score of zero and never double-credit a day',()=>{
  const attempt=(s,n,day)=>fire(independent(guided(s),n),'finish',null,day)
  const first=attempt(initial(date),0,date)
  const again=fire(first,'replay')
  assert.deepEqual(again.done,first.done)
  assert.equal(again.drafts.timing.phase,'trace')
  assert.equal(again.done.timing.hits,0)
  const second=attempt(again,3,date)
  assert.equal(second.done.timing.firstHits,0)
  assert.equal(second.done.timing.hits,3)
  assert.equal(second.done.timing.solvedBefore,true)
  assert.deepEqual(second.log[date],['timing'])
  const third=attempt(fire(second,'replay'),1,'2026-12-20')
  assert.equal(third.done.timing.first,date)
  assert.equal(third.done.timing.firstHits,0)
  assert.equal(third.done.timing.day,'2026-12-20')
  assert.equal(third.done.timing.hits,1)
  assert.deepEqual(third.log['2026-12-20'],['timing'])
})

test('an invalid draft cannot be completed by an old submit event',()=>{
  const s=initial(date)
  s.drafts.timing={phase:'transfer',step:2,transfer:[1,1,1]}
  assert.equal(fire(s,'finish'),s)
  const next=fire(s,'choose',0)
  assert.ok(validTimingDraft(next.drafts.timing))
  assert.equal(next.drafts.timing.phase,'trace')
  assert.deepEqual(next.done,{})
})
