import test from 'node:test'
import assert from 'node:assert/strict'
import {parse} from 'yaml'
import {initial} from '../src/core/state.mjs'
import {builds,comparisons,openPuzzle,solvedPuzzle,marks,playPuzzle,puzzleKey,updatePuzzle} from '../src/labs/fragment.mjs'

test('Each puzzle has one explicit brief, four fragments and one named distractor',()=>{
  assert.equal(builds.length,8)
  for(const x of builds){
    assert.equal(x.pieces.length,5)
    assert.equal(x.slots.length,4)
    assert.equal(x.reasons.length,4)
    assert.equal(new Set(x.pieces).size,5)
    assert.ok(x.rule&&x.wrong&&x.source.url.startsWith('https://'))
    const pieces=x.pieces.slice(0,4)
    const result=[x.before,...pieces].filter(Boolean).join('\n')
    if(x.language==='yaml') {
      const file=parse(result)
      if(x.id==='jobs') assert.deepEqual(file.jobs[2].dependsOn,['Fares','Tickets'])
      else {assert.equal(file.jobs.package.needs,'test');assert.deepEqual(file.on.push.branches,['main'])}
    }
    const key=puzzleKey(x)
    let s=initial()
    for(const n of [2,3,4,0]) s=updatePuzzle(s,x,{type:'toggle',index:n})
    s=updatePuzzle(s,x,{type:'check'})
    assert.equal(s.done[key],undefined)
    assert.equal(s.drafts[key].checked,true)
    assert.equal(s.drafts[key].first,0)
    for(const type of ['retry','clear','hints']) s=updatePuzzle(s,x,{type})
    for(const n of [1,0,2,3]) s=updatePuzzle(s,x,{type:'toggle',index:n})
    s=updatePuzzle(s,x,{type:'move',index:0,direction:1})
    s=updatePuzzle(s,x,{type:'check'})
    assert.equal(solvedPuzzle(x,s.drafts[key]),true)
    assert.equal(s.done[key].firstHits,0)
    assert.equal(s.done[key].assisted,true)
    assert.equal(s.done[key].attempts,2)
  }
})
test('Paired decisions require a separate reason and keep the original score on retries',()=>{
  assert.equal(comparisons.length,8)
  for(const x of comparisons){
    assert.equal(x.options.length,3)
    assert.equal(x.clues.length,3)
    assert.equal(x.cases.length,2)
    assert.notEqual(x.cases[0][1],x.cases[1][1])
    const key=puzzleKey(x)
    const correct=[...x.cases.map(c=>c[1]),x.clue]
    let s=initial()
    for(const [group,index] of correct.slice(0,2).entries()) s=updatePuzzle(s,x,{type:'pick',group,index})
    s=updatePuzzle(s,x,{type:'check'})
    assert.equal(s.done[key],undefined)
    s=updatePuzzle(s,x,{type:'pick',group:2,index:(x.clue+1)%3})
    s=updatePuzzle(s,x,{type:'check'})
    assert.equal(s.done[key].hits,2)
    s=updatePuzzle(s,x,{type:'restart'})
    for(const [group,index] of correct.entries()) s=updatePuzzle(s,x,{type:'pick',group,index})
    s=updatePuzzle(s,x,{type:'check'})
    assert.equal(s.done[key].firstHits,2)
    assert.equal(s.done[key].hits,3)
  }
})
test('Reordering checks bounds, never duplicates an index and is non-mutating',()=>{
  const x=builds[0]
  const initialDraft=openPuzzle(x,()=>.999)
  assert.notDeepEqual(initialDraft.order.slice(0,4),[0,1,2,3])
  let d=playPuzzle(x,initialDraft,{type:'toggle',index:2})
  assert.equal(playPuzzle(x,d,{type:'move',index:0,direction:-1}),d)
  assert.equal(playPuzzle(x,d,{type:'move',index:2,direction:1}),d)
  assert.equal(playPuzzle(x,d,{type:'toggle',index:7}),d)
  assert.deepEqual(playPuzzle(x,d,{type:'toggle',index:2}).answers,[])
  assert.deepEqual(initialDraft.answers,[])
})
