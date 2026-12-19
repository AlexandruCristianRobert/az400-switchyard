// Cancel, resume and accept a new scheduled session in a disposable profile.
// Then move forward using the browser's clock, preserving a future recall draft.
import assert from 'node:assert/strict'
import {harness,state,answer,route,link,button,widthOk,shot} from './qa.mjs'

const env=await harness({port:4908})
const time='2026-12-19T10:00:00+02:00'
const task=(p,key)=>p.locator('[data-task="'+key+'"] .task')
const select=async(p,id)=>{
  await route(p,'route/skills/'+id,'.skill-main')
  await p.locator('.skill-main>.split>small').filter({hasText:'Skill '+id}).waitFor()
}
async function follow(p){
  await env.open(p)
  await button(p,/Start check/).click()
  await answer(p,{right:false})
  const first=(await state(p)).active
  assert.equal(first.index,1)
  const pending='target/2026-12-20'
  const open=async()=>{
    await select(p,'3.3')
    const row=task(p,pending)
    if(!await row.isVisible())await p.locator('.skill-tasks .optional summary').click()
    await row.click()
    await p.locator('dialog[open]').waitFor()
  }
  await open()
  await button(p,'Cancel').click()
  assert.equal(await p.locator('.following').count(),0)
  assert.deepEqual((await state(p)).active,first)
  await open()
  await link(p.locator('dialog[open]'),'Resume session').click()
  await p.locator('.question-input').waitFor()
  assert.equal(await p.locator('.following').count(),0)
  assert.deepEqual((await state(p)).active,first)
  await open()
  await button(p,'Start a new session').click()
  await p.locator('.question-input').waitFor()
  const next=(await state(p)).active
  assert.equal(next.key,pending)
  assert.equal(next.plannedFor,'2026-12-20')
  await p.reload()
  await p.locator('.question-input').waitFor()
  assert.equal((await state(p)).active.plannedFor,'2026-12-20')
  for(const _ of next.rows)await answer(p)
  await p.locator('.result-lead').waitFor()
  await p.locator('.following a[href="#/day/2026-12-20"]').click()
  await p.locator('.agenda').waitFor()
  assert.equal((await state(p)).done[pending].plannedFor,'2026-12-20')
  await widthOk(p,'new session finished')
}
async function earlier(p){
  await env.open(p,'settings','.backups')
  await p.getByRole('checkbox',{name:'Larger text'}).check()
  await select(p,'3.4')
  await p.locator('.skill-days button').last().click()
  const recall='recall/3.4/2026-12-30'
  const row=task(p,recall)
  assert.equal(await row.getAttribute('href'),'#/'+recall)
  await row.click()
  await p.locator('.recall-pane textarea').fill('I need the result of both jobs')
  await p.reload()
  await p.locator('.recall-pane textarea').waitFor()
  assert.equal(await p.locator('.recall-pane textarea').inputValue(),'I need the result of both jobs')
  await link(p,'Today').click()
  await button(p,/Start check/).click()
  for(let i=0;i<10;i++)await answer(p,{right:i!==0})
  await p.locator('.result-lead').waitFor()
  const before=await state(p)
  await p.clock.setSystemTime(new Date('2026-12-20T08:20:00+02:00'))
  await p.reload()
  await link(p,'Study plan').click()
  await button(p,'Edit plan').click()
  await p.getByRole('combobox',{name:'Usual study time per day'}).selectOption('30')
  await button(p,'Save plan').click()
  await p.locator('dialog[open]').waitFor({state:'hidden'})
  await p.getByRole('combobox',{name:'Jump to a study day'}).selectOption('2026-12-19')
  await p.locator('.landscape').getByText(/2026 · 3h/).waitFor()
  const after=await state(p)
  assert.equal(after.profile.minutes,30)
  assert.equal(after.profile.overrides['2026-12-19'],180)
  assert.deepEqual(after.history,before.history)
  await p.clock.setSystemTime(new Date('2026-12-30T10:30:00+02:00'))
  await p.reload()
  await select(p,'3.4')
  await p.locator('.skill-days button').last().click()
  if(!await row.isVisible())await p.locator('.skill-tasks .optional summary').click()
  await row.click()
  await p.locator('.recall-pane textarea').waitFor()
  assert.equal(await p.locator('.recall-pane textarea').inputValue(),'I need the result of both jobs')
  assert.equal((await state(p)).plans['2026-12-30'].recall,'3.4')
  await widthOk(p,'early draft preserved')
}
try {
  for(const width of [1340,320]){
    for(const run of [follow,earlier]){
      const p=await env.tab({width,height:width===320?690:900,mobile:width===320,time})
      try{await run(p);console.log('PASS',width,run.name)}
      catch(e){await shot(p,'handoff-error-'+width,false);console.log(p.url());throw e}
      finally{await p.context().close()}
    }
  }
  env.clean()
} finally{await env.close()}
