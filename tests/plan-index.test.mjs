import test from 'node:test'
import assert from 'node:assert/strict'
import data from '../src/data/itinerary.json' with {type:'json'}
import {itinerary} from '../scripts/plan-index.mjs'
import {questions,topicBy,keys,forms,selectQuestions,extra,questionOrder,isRight,completeAnswer} from '../src/core/questions.mjs'
import {catalog} from '../src/core/catalog.mjs'
import * as planIndex from '../src/core/planner.mjs'
import {plan,route} from '../src/core/route.mjs'
import {initial,ready} from '../src/core/state.mjs'
test('The lightweight planner matches all current titles, test cases and answer keys',()=>{
  assert.deepEqual(data,JSON.parse(JSON.stringify(itinerary)),'Regenerate the schedule index using node scripts/plan-index.mjs')
  assert.deepEqual(Object.keys(planIndex.questions),keys)
  assert.deepEqual(planIndex.forms,forms)
  assert.deepEqual(planIndex.topicBy,topicBy)
  assert.deepEqual(new Set(selectQuestions({},{limit:1000})),new Set(extra.filter(q=>!q.caseId).map(q=>q.id)))
  for(const name of Object.keys(forms)){
    assert.deepEqual(selectQuestions({},{ids:forms[name]}),[])
    assert.equal(selectQuestions({},{ids:forms[name],limit:100,saved:true}).length,forms[name].length)
  }
})
test('Every exercise receives identical ordering and scoring with or without the lesson text',()=>{
  for(const id of keys) {
    const full=questions[id], index=planIndex.questions[id]
    assert.equal(full.topic,index.topic)
    assert.equal(full.options.length,index.size)
    assert.equal(full.kind,index.kind)
    assert.ok(!index.prompt&&!index.options&&!index.exhibit)
    for(const n of [0,.222,.8,.99]) {
      const order=questionOrder(full,()=>n)
      assert.deepEqual(questionOrder(index,()=>n),order)
      for(const choice of [[],[null],full.correct,order,order.slice(0,full.correct.length),[full.options.length]]){
        assert.equal(completeAnswer(index,choice),completeAnswer(full,choice),id)
        assert.equal(isRight(index,choice),isRight(full,choice),id)
      }
    }
  }
})
test('The day preview and calendar use the same content and duration with the full or compact catalog',()=>{
  const date='2026-12-19'
  const s=ready(initial(date),date)
  const r=route(s.profile,date)
  for(const d of r.days) assert.deepEqual(plan(s,r,planIndex.catalog,d),plan(s,r,catalog,d))
})
