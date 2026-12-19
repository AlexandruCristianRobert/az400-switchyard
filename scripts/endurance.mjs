// A real-clock exam day resilience check. A persistent file checkpoint makes
// progress auditable without touching the application or a user's browser.
import {appendFile,mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {setTimeout as delay} from 'node:timers/promises'
import {harness,state,route,answer,button,link,qaDir,shot} from './qa.mjs'
import {pack,readBackup} from '../src/core/backup.mjs'
const env=await harness({port:4877})
const p=await env.tab()
const start=Date.now()
const fast=process.env.QA_ACCELERATED==='1'
if(fast) await p.clock.install({time:new Date()})
async function report(title) {
  const msg=new Date().toISOString()+' · '+title
  console.log(msg)
  await appendFile(qaDir+'/endurance'+(fast?'-fast':'')+'.log',msg+'\n')
}
async function waitUntil(t) {
  const ms=t-(fast?await p.evaluate(()=>Date.now()):Date.now())
  if(ms>0) {
    if(fast){await p.clock.fastForward(ms);await p.waitForTimeout(100)}
    else await delay(ms)
  }
}
async function exercise(form) {
  await env.open(p,'paper/'+form,'.paper-prep')
  await button(p,'Start timed paper').click()
  await p.locator('.question-input').waitFor()
  const active=(await state(p)).active
  const second=1000
  const minute=60*second
  const first=form==='a'
  await report('Opened '+form+' with '+active.rows.length+' rows, '+(active.deadline-active.started)/60000+' min')
  assert.equal(active.rows.length,40)
  assert.equal(active.deadline-active.started,80*minute)
  const reviewer=await env.tab({context:p.context()})
  await env.open(reviewer,'review','.review-lead')
  for(let i=0;i<40;i++) {
    await waitUntil(active.started+i*105*second)
    if(i===9||i===32){
      await p.reload()
      await p.locator('.question-input').waitFor()
      assert.equal((await state(p)).active.index,i)
    }
    const a=await state(p)
    assert.equal(a.active.deadline,active.deadline)
    assert.equal(a.active.index,i)
    assert.equal(a.active.rows.filter(x=>x.checked).length,0)
    await answer(p,{right:i%5!==2,confidence:i%3===0?null:i%5===1?0:2,flag:i%6===0})
    if(i%5===0||i===39) await report(form+' · saved '+(i+1)+' answers with no premature feedback')
    if(i===14) {
      await button(p,'Save & exit').click()
      await link(p,/Resume session/).first().waitFor()
      await waitUntil(active.started+i*105*second+46*second)
      await link(p,/Resume session/).first().click()
      await p.locator('.question-input').waitFor()
    }
  }
  assert.equal(await p.locator('.paper-index button').count(),40)
  await button(p,/Flagged \(/).click()
  assert.equal(await p.locator('.paper-index button').count(),7)
  const deadline=active.deadline
  await report(form+' · checked answer board and flag count')
  if(first) {
    await waitUntil(deadline-60000)
    assert.ok((await state(p)).active)
    await report('A remains open with one minute left')
    await waitUntil(deadline+4000)
  } else {
    await waitUntil(deadline-95000)
    await button(p,'Submit paper').click()
    await button(p,'Submit and score').click()
  }
  await p.locator('.result-lead').waitFor()
  let s=await state(p)
  assert.equal(s.active,null)
  assert.equal(s.history[0].automatic,first)
  assert.equal(s.history[0].hits,32)
  assert.equal(s.history.filter(x=>x.id===active.id).length,1)
  assert.ok(s.history[0].finished<=deadline)
  assert.equal(s.history[0].rows.filter(r=>r.flag).length,7)
  assert.equal(readBackup(pack(s)).state.history[0].id,active.id)
  await shot(p,'endurance-'+(fast?'fast-':'')+form)
  await report(form+' · score 32/40 saved once, '+(first?'automatic':'manual')+' submission. Backup round-trip passed.')
  await reviewer.close()
  await link(p,/Review \d+ decisions/).click()
  await p.locator('.reflection-card').waitFor()
  await button(p,'Show original answer').click()
  await button(p,'Mark reviewed').click()
  await p.reload()
  await p.locator('.reflection-card').waitFor()
  s=await state(p)
  assert.equal(s.drafts['reflect/'+active.id].seen.length,1)
  await report(form+' · debrief, refresh and resume passed')
  return active.started
}
try{
  const time=await exercise('a')
  await waitUntil(time+90*60000)
  await exercise('b')
  await waitUntil(time+180*60000)
  await env.open(p,'history','.session-list')
  const s=await state(p)
  assert.equal(s.history.length,2)
  assert.equal((await p.locator('.session-list .list-item').count()),2)
  assert.equal(Object.keys(s.records).length,80)
  env.clean()
  await report('PASS · '+(fast?'accelerated':'real clock')+' · '+Math.round((Date.now()-start)/1000)+' wall seconds')
}catch(e){
  await shot(p,'endurance-error'+(fast?'-fast':''))
  await report('FAILED '+e.message+' '+env.errors.join(', '))
  throw e
} finally {await env.close()}
