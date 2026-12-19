import test from 'node:test'
import assert from 'node:assert/strict'
import {objectiveBy,objectiveLinks,evidence,activityLevel,objectives} from '../src/learn/objectives.mjs'
import {initial,mark} from '../src/core/state.mjs'
import {practical} from '../src/core/practicals.mjs'
test('The objective list links to four working simulations and uses their outcomes',()=>{
  const sims=objectives.flatMap(objectiveLinks).filter(x=>x.kind==='sim')
  assert.deepEqual([...new Set(sims.map(x=>x.id))].sort(),['paired','rollout','slot','timing'])
  assert.deepEqual(objectiveLinks(objectiveBy['3.5-07']).filter(x=>x.kind==='sim').map(x=>x.id),['rollout','slot'])
  for(const entry of sims) {
    assert.ok(practical(entry.id)?.url?.startsWith('#/'))
    assert.equal(evidence(mark(initial(),entry.id,{hits:3,count:4}),entry),'repair')
    assert.equal(evidence(mark(initial(),entry.id,{hits:4,count:4,assisted:true}),entry),'helped')
  }
  assert.equal(activityLevel(mark(initial(),'timing',{hits:3,count:3}),objectiveBy['3.4-04']),'tried')
})
