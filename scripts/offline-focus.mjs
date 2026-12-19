// A 45-minute real study window on a small touch viewport, followed by a
// 5-minute break. QA_ACCELERATED=1 advances only the temporary browser clock.
import assert from 'node:assert/strict'
import {appendFile} from 'node:fs/promises'
import {setTimeout as delay} from 'node:timers/promises'
import {harness,state,route,button,link,qaDir,widthOk,shot} from './qa.mjs'
import {drill,story,lab,verify} from './journey.mjs'
import {paceKey} from '../src/core/pace.mjs'
const fast=process.env.QA_ACCELERATED==='1'
const today='2026-12-19'
const name='offline-focus'+(fast?'-fast':'')
const env=await harness({port:4909})
const p=await env.tab({width:375,height:790,mobile:true,serviceWorkers:'allow'})
const born=Date.now(),minute=60000
const now=()=>p.evaluate(()=>Date.now())
const clock=()=>p.evaluate(k=>JSON.parse(sessionStorage.getItem(k)),paceKey)
async function log(text){
  const line=new Date().toISOString()+' · '+text
  console.log(line)
  await appendFile(qaDir+'/'+name+'.log',line+'\n')
}
async function until(date){
  const ms=Math.ceil(date-await now())
  if(ms>0){
    if(fast){await p.clock.fastForward(ms);await p.waitForTimeout(100)}
    else await delay(ms)
  }
}
async function reload(selector){
  const s=await state(p),t=await clock()
  await p.reload({waitUntil:'domcontentloaded'})
  await p.locator(selector).first().waitFor()
  assert.equal(await p.evaluate(()=>navigator.onLine),false)
  assert.deepEqual(await clock(),t)
  assert.deepEqual(await state(p),s)
}
try{
  const time=new Date(today+'T10:00:00+02:00')
  if(fast)await p.clock.install({time})
  else if(await p.evaluate(()=>new Date().toLocaleDateString('sv-SE'))!==today)await p.clock.setSystemTime(time)
  await env.open(p,'settings','.offline-panel')
  await p.locator('.offline-panel .note.good').waitFor({timeout:180000})
  await p.waitForFunction(()=>navigator.serviceWorker.controller?.state==='activated')
  await p.getByRole('checkbox',{name:'Larger text'}).check()
  await route(p,'','.agenda')
  await button(p,'Study timer').click()
  await button(p,'45 min').click()
  await p.locator('dialog .button.primary').click()
  await p.locator('.question-input').waitFor()
  const t=await clock()
  assert.deepEqual(t.keys,['test/placement','incident/3.4','lab/join'])
  assert.equal(t.full,45*minute)
  await p.context().setOffline(true)
  await p.waitForFunction(()=>!navigator.onLine)
  await log('Offline · '+t.keys.join(', ')+' · '+(fast?'accelerated':'real clock'))
  const start=t.end-t.full
  let i=0
  await drill(p,'placement',async()=>{
    await until(start+ ++i*1.9*minute)
    if(i===4){
      await reload('.question-input')
      assert.equal((await state(p)).active.index,3)
      await log('Restored the fourth decision and the original timer without a network')
    }
  })
  await verify(p,'test/placement')
  await log('Placement completed offline')
  await until(start+20*minute)
  await p.locator('.next .button.primary').click()
  i=0
  await story(p,'3.4',async()=>{
    await until(start+(20+ ++i*4.25)*minute)
    if(i===2){
      await reload('.evidence-files')
      await log('Resumed midway through the incident with its evidence intact')
    }
  })
  await verify(p,'incident/3.4')
  await log('Finished the incident and its transfer decision')
  await until(start+38*minute)
  await p.locator('.next .button.primary').click()
  await lab(p,'join',async()=>{
    await until(start+41*minute)
    await reload('.editor-box .cm-content')
    assert.ok((await state(p)).drafts['lab/join'])
    await log('Local YAML draft and starter test survived reload')
    await until(start+43*minute)
  })
  await verify(p,'lab/join')
  await p.locator('.pace-strip.reached').waitFor()
  await until(t.end+1100)
  await p.locator('.pace-strip.reached .pace-time').getByText('00:00').waitFor()
  await p.locator('.next').getByRole('button',{name:'5 min break'}).click()
  await p.locator('.pace-strip.taking').waitFor()
  const rest=await clock()
  assert.equal(rest.full,5*minute)
  await until(rest.end-2*minute)
  await reload('.pace-strip.taking')
  await until(rest.end+1100)
  await p.locator('.pace-strip.reached .pace-time').getByText('00:00').waitFor()
  await button(p,'End break').click()
  assert.equal(await clock(),null)
  await link(p,'Today').click()
  await p.locator('.activity.current[data-task="assemble/jobs"]').waitFor()
  const before=await state(p)
  await p.context().setOffline(false)
  await p.reload()
  await p.locator('.activity.current[data-task="assemble/jobs"]').waitFor()
  assert.deepEqual(await state(p),before)
  await widthOk(p,'offline focus complete')
  await shot(p,name+'-complete',false)
  env.clean()
  await log('PASS · 45 minutes, three activities and one break · '+Math.round((Date.now()-born)/1000)+' wall seconds')
}catch(e){
  await shot(p,name+'-error',false).catch(()=>{})
  await log('FAILED '+p.url()+' '+String(e.message).slice(0,320))
  throw e
}finally{await env.close()}
