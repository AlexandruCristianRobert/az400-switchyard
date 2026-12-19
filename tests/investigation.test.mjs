import assert from 'node:assert/strict'
import {test} from 'node:test'
import {incidents} from '../src/incidents/index.mjs'
import {initial} from '../src/core/state.mjs'
import {firstTry,openStory,transition,updateStory} from '../src/learn/investigation.mjs'
const day='2026-12-19'
test('A learner needs both the evidence and the action, can retry one, and can never skip a decision',()=>{
  for(const story of incidents) {
    const step=story.steps[0]
    const before=openStory(story)
    assert.equal(before,transition(story,before,{type:'finish'}))
    let d=transition(story,before,{type:'open'})
    d=transition(story,d,{type:'pick',index:step.correct})
    assert.equal(transition(story,d,{type:'check'}),d)
    d=transition(story,d,{type:'read',id:story.evidence.find(x=>x.id!==step.evidence).id})
    d=transition(story,d,{type:'cite'})
    d=transition(story,d,{type:'check'})
    assert.equal(d.checked,true)
    assert.equal(d.log[0].correct,false)
    assert.equal(d,transition(story,d,{type:'next'}))
    d=transition(story,d,{type:'retry'})
    assert.equal(d.pick,step.correct)
    assert.equal(d.cited,null)
    d=transition(story,d,{type:'read',id:step.evidence})
    d=transition(story,d,{type:'cite'})
    d=transition(story,d,{type:'check'})
    assert.ok(d.log[0].correct)
    assert.equal(d.log[0].attempts,2)
    assert.equal(firstTry(d),0)
    assert.equal(transition(story,d,{type:'next'}).step,1)
  }
})
test('Every case records unaided first choices, rubric self-assessment and independent transfer separately',()=>{
  for(const story of incidents) {
    let s=initial(day)
    const key='incident/'+story.id
    const fire=(type,opts={})=>{s=updateStory(s,story,{type,...opts},day)}
    const run=wrong=>{
      fire('open')
      for(const [index,step] of story.steps.entries()) {
        fire('read',{id:step.evidence})
        fire('cite')
        fire('pick',{index:step.correct})
        if(wrong&&index===0) fire('hint')
        fire('check')
        s=JSON.parse(JSON.stringify(s))
        fire('next')
      }
      fire('explanation',{text:'I looked at the log first.'})
      fire('reveal')
      fire('rubric',{index:0})
      fire('transfer')
      fire('pick',{index:wrong?(story.transfer.correct+1)%story.transfer.choices.length:story.transfer.correct})
      fire('finish')
    }
    run(true)
    assert.equal(s.done[key].hits,2)
    assert.equal(s.done[key].transfer,false)
    assert.equal(s.done[key].points,1)
    assert.equal(s.last,null)
    fire('restart')
    run(false)
    assert.equal(s.done[key].firstTransfer,false)
    assert.equal(s.done[key].transfer,true)
    assert.equal(s.done[key].firstHits,2)
    assert.equal(s.done[key].hits,3)
    assert.equal(s.log[day].length,1)
  }
})
