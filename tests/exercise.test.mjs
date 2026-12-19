import test from 'node:test'
import assert from 'node:assert/strict'
import {challenges} from '../src/core/catalog.mjs'
import {initial} from '../src/core/state.mjs'
import {labKey,labState,labMode,updateLab,lineDiff,frame,position,durationOf} from '../src/labs/exercise.mjs'
import {assess} from '../src/pipeline/index.mjs'

test('The editor accepts every solution and selects the first failing run after a broken edit',()=>{
  let s=initial()
  for(const c of challenges){
    const key=labKey(c)
    s=updateLab(s,c,{type:'run'})
    let d=labState(s,c)
    assert.equal(s.done[key],undefined,c.id)
    assert.equal(assess(c.id,d.ran).runs[d.run].passed,false,c.id)
    s=updateLab(s,c,{type:'edit',text:c.solution})
    d=labState(s,c)
    assert.equal(d.ran,c.starter)
    assert.equal(d.text,c.solution)
    assert.equal(s.last.key,key)
    s=updateLab(s,c,{type:'run'})
    assert.equal(s.done[key].hits,c.cases,c.id)
    assert.equal(s.done[key].firstAssisted,false,c.id)
    assert.equal(s.done[key].attempts,2)
    assert.equal(s.last,null)
    s=updateLab(s,c,{type:'reset'})
    assert.equal(s.done[key].count,c.cases)
    assert.equal(labState(s,c).text,c.starter)
  }
})
test('Reset does not erase hint or solution use, and never loses a prior outcome',()=>{
  const c=challenges[0],key=labKey(c)
  let s=initial()
  const send=(type,props={})=>{s=updateLab(s,c,{type,...props})}
  send('hint')
  send('hint')
  send('reset')
  assert.equal(labState(s,c).hints,2)
  assert.equal(labMode(labState(s,c)),'With hints')
  send('solution')
  send('reset')
  send('edit',{text:c.solution})
  send('run')
  assert.equal(s.done[key].firstAssisted,true)
  assert.equal(s.done[key].revealed,true)
  send('edit',{text:'jobs: ['})
  send('run')
  assert.equal(s.done[key].attempts,1)
  assert.equal(assess(c.id,labState(s,c).ran).passed,false)
  assert.equal(labMode(labState(s,c)),'Worked example')
  send('edit',{text:'x'.repeat(16001)})
  assert.equal(labState(s,c).text,'jobs: [')
})
test('The line diff recovers both original files including repeated YAML lines',()=>{
  for(const c of challenges) {
    const lines=lineDiff(c.starter,c.solution)
    assert.equal(lines.filter(l=>l.kind!=='added').map(x=>x.text).join('\n'),c.starter.trimEnd())
    assert.equal(lines.filter(l=>l.kind!=='removed').map(x=>x.text).join('\n'),c.solution.trimEnd())
    assert.equal(lines.some(l=>l.kind!=='same'),true)
  }
  assert.equal(lineDiff('a\n'.repeat(500),'x'),null)
})
test('Timeline waiting and running are half-open intervals. Skipped jobs do not animate.',()=>{
  const c=challenges[0],jobs=assess(c.id,c.solution).runs[0].jobs
  const pack=jobs.find(j=>j.name==='Package')
  assert.equal(durationOf(jobs),7)
  assert.equal(frame(pack,4),'waiting')
  assert.equal(frame(pack,5),'running')
  assert.equal(frame(pack,7),'succeeded')
  assert.equal(frame({...pack,status:'skipped'},0),'waiting')
  assert.equal(frame({...pack,status:'skipped'},5),'skipped')
  assert.equal(frame({...pack,result:'SucceededWithIssues'},7),'warning')
  const stage={name:'Prod',gate:'rejected',wait:2,start:5}
  assert.equal(frame({...pack,status:'skipped',stage:'Prod'},3,[stage]),'approval')
  assert.equal(position(1,2),'50%')
  assert.equal(position(-4,7),'0%')
  assert.equal(position(70,7),'100%')
})
