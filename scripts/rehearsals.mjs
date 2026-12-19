// Synthetic completed papers in disposable browser profiles, followed by
// the actual learner-facing controls at desktop and small mobile widths.
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {harness,state,answer,button,link,widthOk,shot,route} from './qa.mjs'
import {begin,initial,ready,editSession,finish,storageKey} from '../src/core/state.mjs'
import {questions} from '../src/core/questions.mjs'
import {comparePapers,reportLink} from '../src/practice/rehearsals.mjs'
import {setCause} from '../src/core/reflection.mjs'
import {pack,readBackup} from '../src/core/backup.mjs'
const env=await harness({port:4872})
const axe=createRequire(import.meta.url).resolve('axe-core/axe.min.js')
const issues=[]
const date='2026-12-19'
const t=Date.parse('2026-12-27T09:00:00Z')
const day=86400000
function fixture(large){
  let s=ready(initial(date),date)
  if(large)s.profile.large=true
  for(const [form,now,interval,skip,period] of [['a',t,5,4,115],['b',t+day,8,2,92],['a',t+day*2,9,0,85]]){
    s=begin(s,{form},now)
    const {id,rows}=s.active
    for(const [i,row] of rows.entries()){
      const at=now+i*period*1000
      const q=questions[row.id]
      const answer=q.correct.slice()
      if(i%interval===0||i===1)answer[0]=row.order.find(k=>!answer.includes(k))
      s=editSession(s,id,{jump:i},at)
      if(i>=40-skip)continue
      s=editSession(s,id,{question:q.id,answer,confidence:i%4===2?0:2,toggle:i%11===1},at)
    }
    s=finish(s,id,Math.min(now+4800000,now+period*41000))
    s=setCause(s,id,rows[1].id,'clue')
    s=setCause(s,id,rows.at(-1).id,'time')
  }
  return readBackup(pack(s)).state
}
async function inspect(p,name){
  await widthOk(p,name)
  if(process.env.QA_AXE==='0')return
  if(!await p.evaluate(()=>!!window.axe))await p.addScriptTag({path:axe})
  const checks=await p.evaluate(async()=>{
    const result=await window.axe.run({
      runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa','best-practice']},
      resultTypes:['violations']
    })
    return result.violations.map(v=>[v.id,v.nodes.length,v.nodes[0].target,v.nodes[0].failureSummary])
  })
  if(checks.length){issues.push({name,checks});console.log(name,checks)}
}
let p
async function scenario(width){
  const small=width<=400
  const base=fixture(small)
  p=await env.tab({width,height:small?723:960,time:'2026-12-29T14:00:00Z',mobile:small})
  await env.open(p,'practice/rehearsals','.attempt-pair')
  assert.equal(await p.locator('.pace-plot,.recall-prompt,.answer-jump').count(),0)
  await p.evaluate(([key,raw])=>localStorage.setItem(key,raw),[storageKey,JSON.stringify(base)])
  await p.reload()
  await p.locator('.pace-result').waitFor()
  const original=comparePapers(base)
  const item=original.prompts[0]
  assert.ok(original.repeats.length)
  assert.equal(await p.locator('.repeat-group').count(),original.repeats.length)
  assert.equal(await p.locator('.attempt-mark').count(),2)
  assert.equal(await p.locator('.paired-meter').count(),10)
  assert.equal(await p.locator('select').inputValue(),base.history.at(-1).id)
  assert.ok((await p.locator('.recall-prompt').innerText()).includes('Changed scenario'))
  assert.match(await p.locator('.recall-lead h2').innerText(),new RegExp(item.name.slice(0,6)))
  assert.equal(await p.locator('.reasoning').count(),0)
  await inspect(p,'both-'+width)
  await shot(p,'both-'+width)
  await button(p,'Show reasoning').click()
  await p.locator('.reasoning').waitFor()
  await p.locator('.pace-table summary').click()
  await p.locator('.reason-report summary').first().click()
  await p.locator('.recall-order summary').click()
  await inspect(p,'explain-'+width)
  assert.ok((await p.locator('.reasoning').innerText()).length>40)
  await link(p,'Open original question').click()
  await p.locator('.review-question').waitFor()
  assert.equal(new URL(p.url()).hash,reportLink(item.report,item.number))
  assert.equal(await p.locator('.review-question').innerText(),'Question '+item.number+' of 40')
  await button(p,'Show original answer').click()
  await button(p,'Misread YAML').click()
  assert.equal(await button(p,'Misread YAML').getAttribute('aria-pressed'),'true')
  await inspect(p,'cause-'+width)
  const tagged=readBackup(pack(await state(p))).state
  assert.deepEqual(tagged.records,base.records)
  assert.deepEqual(tagged.done,base.done)
  assert.equal(tagged.history.find(r=>r.id===item.report.id).rows[item.number-1].cause,'yaml')
  await p.reload()
  await button(p,'Show original answer').click()
  assert.equal(await button(p,'Misread YAML').getAttribute('aria-pressed'),'true')
  await button(p,'Forgot the rule').click()
  assert.equal(await button(p,'Misread YAML').getAttribute('aria-pressed'),'false')
  await button(p,'Forgot the rule').click()
  assert.equal(await button(p,'Forgot the rule').getAttribute('aria-pressed'),'false')
  await button(p,'Misread YAML').click()
  await link(p,'Compare rehearsals').click()
  await p.locator('.pace-plot').waitFor()
  assert.match(await p.locator('.reason-report').innerText(),/Misread YAML/)
  const later=base.history[0]
  await p.getByLabel('Attempt for Paper A').selectOption(later.id)
  assert.match(await p.locator('.attempt-mark').first().innerText(),new RegExp(later.hits+'\\s*/'))
  await link(p,'View Paper A result').click()
  await link(p,/Review pace and compare/).click()
  assert.equal(await p.locator('select').inputValue(),later.id)
  await route(p,'history','.session-list')
  await link(p,'Compare rehearsals').click()
  await p.locator('.pace-plot').waitFor()
  assert.equal(await p.locator('select').inputValue(),base.history.at(-1).id)
  const before=await state(p)
  for(let i=0;i<original.prompts.length;i++){
    await button(p,'Show reasoning').click()
    await p.locator('.reasoning').waitFor()
    if(i===1){
      await button(p,'Previous').click()
      await button(p,'Show reasoning').click()
      await button(p,'Next decision').click()
      await button(p,'Show reasoning').click()
    }
    await button(p,i===original.prompts.length-1?'Finish recall':'Next decision').click()
  }
  await button(p,'Start over').waitFor()
  assert.deepEqual((await state(p)).records,before.records)
  const fresh=original.prompts.filter(x=>x.fresh).map(x=>x.fresh)
  assert.ok(fresh.length)
  await button(p,/Try \d+ new question/).click()
  await p.locator('.question-input').waitFor()
  assert.deepEqual((await state(p)).active.rows.map(row=>row.id),fresh)
  for(const id of fresh)await answer(p)
  assert.ok((await state(p)).history[0].hits===fresh.length)
  await p.clock.fastForward(day)
  await route(p,'practice/rehearsals','.pace-plot')
  assert.match(await p.locator('.recall-prompt').innerText(),/From your paper/)
  assert.equal(await button(p,/Try \d+ new question/).count(),0)
  await button(p,'Show reasoning').click()
  await p.locator('.reasoning').waitFor()
  assert.ok((await p.locator('.reasoning').innerText()).length>40)
  await inspect(p,'eve-'+width)
  env.clean()
  console.log('PASS '+width+' two forms, repeats, domain bars, pace chart, reasoning, exact question links, local causes, matched practice, light review')
  await p.context().close()
}
try{
  for(const width of [1420,320])await scenario(width)
  assert.deepEqual(issues,[])
}catch(e){
  if(p&&!p.isClosed())await shot(p,'rehearsal-error')
  console.log('At',p?.url(),env.errors)
  throw e
} finally {await env.close()}
