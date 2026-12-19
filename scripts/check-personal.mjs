import assert from 'node:assert/strict'
import {harness,state,answer,button,link,route,shot,widthOk} from './qa.mjs'
import {questions} from '../src/core/questions.mjs'
import {storageKey} from '../src/core/state.mjs'
import {coaching,related} from '../src/coach/index.mjs'
import {pack,readBackup} from '../src/core/backup.mjs'
import {simulate} from './schedule.mjs'

const date='2026-12-19'
const time=date+'T07:15:00Z'
const env=await harness({port:4858})
const restore=s=>readBackup(pack(s)).state
let p
async function review(row,correct){
  await p.locator('.reflection-card').waitFor()
  const q=questions[row.id]
  const choices=q.correct.slice()
  if(!correct){
    if(q.kind==='sequence'||q.kind==='match')choices.push(choices.shift())
    else choices[0]=row.order.find(i=>!q.correct.includes(i))
  }
  for(const [i,n] of choices.entries()){
    if(q.kind==='match')await p.locator('.question-input select').nth(i).selectOption(String(n))
    else await p.locator('.question-input .pick').nth(row.order.indexOf(n)).click()
  }
  await button(p,'Check retry').click()
  await p.getByText(correct?'Correct on the retry':'Check the rule below',{exact:true}).waitFor()
  await button(p,'Mark reviewed').click()
}
async function setLarge(){
  await route(p,'settings')
  await p.getByLabel('Larger text',{exact:false}).check()
  await route(p,'','[data-task]')
}
async function explore(width){
  p=await env.tab({width,height:width>500?922:702,time,mobile:width<500})
  await env.open(p)
  if(width<500)await setLarge()
  await button(p,/Start check/).click()
  for(let i=0;i<10;i++)await answer(p,{right:i!==0&&i!==5,confidence:2})
  const original=restore(await state(p)).history[0]
  assert.equal(original.hits,8)
  const [first,second]=[original.rows[0],original.rows[5]]
  await link(p,/Review 2 decisions/).click()
  await review(first,true)
  await p.locator('.review-question').filter({hasText:'Question 6 of 10'}).waitFor()
  await p.reload()
  await review(second,false)
  await p.getByRole('heading',{name:'Review complete'}).waitFor()
  const tip=p.locator('.repair-target')
  assert.match(await tip.innerText(),/Question 6/)
  assert.match(await tip.innerText(),/on the retry/)
  await p.getByText('1 retry missed',{exact:true}).waitFor()
  await p.getByText('In today’s plan',{exact:true}).waitFor()
  await widthOk(p,'new suggestion')
  await shot(p,'retry-'+width)
  await link(p,'Question 6').click()
  await p.getByText('Missed on retry',{exact:true}).waitFor()
  await p.reload()
  await p.getByText('Missed on retry',{exact:true}).waitFor()
  await p.locator('.review-question').filter({hasText:'Question 6 of 10'}).waitFor()
  await widthOk(p,'new retry filter')
  await route(p,'report/'+original.id,'.result-lead')
  await link(p,'Find this set in the plan').click()
  const task=p.locator('[data-task="target/'+date+'"]')
  await task.locator('.task-explainer').waitFor()
  await p.waitForFunction(()=>document.activeElement?.closest('[data-task]')?.dataset.task==='target/2026-12-19')
  assert.ok((await task.innerText()).includes(coaching(second.id).concept))
  await task.locator('.task').click()
  await p.locator('.question-input').waitFor()
  let s=restore(await state(p))
  assert.equal(s.active.pair.from,second.id)
  assert.ok(related(second.id).includes(s.active.rows[0].id))
  const id=s.active.pair.id
  await answer(p)
  await p.reload()
  for(let i=1;i<5;i++)await answer(p)
  await p.getByText('Applied in a new situation',{exact:true}).waitFor()
  await p.getByText('Compare the two questions',{exact:true}).click()
  await p.getByText('Different constraints',{exact:true}).waitFor()
  await widthOk(p,'new comparison')
  await shot(p,'paired-result-'+width)
  s=restore(await state(p))
  assert.equal(s.history[0].pair.id,id)
  assert.equal(s.history[1].hits,8)
  assert.equal(s.done['reflect/'+original.id].failed[0],second.id)
  assert.equal(s.records[first.id].due,'2026-12-20')
  assert.equal(s.records[second.id].due,date)
  assert.equal(s.records[second.id].right,false)
  assert.equal(s.records[id].right,true)
  env.clean()
  console.log('PASS '+width+' miss 1 and 6, repair 1, reopen retry 6, related question, original score unchanged after reload')
  await p.context().close()
}
async function lastDay(width){
  const final='2026-12-30'
  const {s}=simulate({errors:5,days:12,skip:[11],checkBackup:false})
  s.profile.large=width<500
  const misses=s.history.find(h=>h.form==='b').rows.filter(x=>!x.right).map(r=>r.id)
  p=await env.tab({width,height:width>500?922:702,time:final+'T07:15:00Z',mobile:width<500})
  await p.addInitScript(({key,data})=>{if(!localStorage.getItem(key))localStorage.setItem(key,data)},{key:storageKey,data:JSON.stringify(restore(s))})
  await env.open(p)
  await p.getByText('Revisit rehearsal decisions',{exact:true}).waitFor()
  await widthOk(p,'exam eve')
  await shot(p,'exam-eve-'+width)
  const actual=[]
  for(const key of ['review','mix']){
    await p.locator('[data-task="'+key+'/'+final+'"] .task').click()
    await p.locator('.question-input').waitFor()
    const {active}=restore(await state(p))
    assert.equal(active.rows.length,key==='review'?3:5)
    for(const row of active.rows){
      actual.push(row.id)
      await answer(p)
    }
    await route(p,'','[data-task]')
    await p.reload()
  }
  assert.deepEqual(actual.sort(),misses.sort())
  assert.equal(restore(await state(p)).done['mix/'+final].count,5)
  console.log('PASS '+width+' exam eve rechecks all eight misses, including after reload')
  env.clean()
  await p.context().close()
}
try{
  for(const w of [1350,320]){
    await explore(w)
    await lastDay(w)
  }
} catch(e){
  if(p&&!p.isClosed()){
    console.log(p.url(),(await p.locator('main').innerText({timeout:1500}).catch(()=>'' )).slice(0,600),env.errors)
    await shot(p,'personal-error',false)
  }
  throw e
} finally{await env.close()}
