// Walk through a complete day in a disposable browser. The default uses the
// actual study duration. QA_ACCELERATED=1 advances the browser clock instead.
import assert from 'node:assert/strict'
import {appendFile} from 'node:fs/promises'
import {setTimeout as delay} from 'node:timers/promises'
import {harness,state,route,button,qaDir,shot,widthOk} from './qa.mjs'
import {runTask,verify} from './journey.mjs'
import {plan,route as schedule} from '../src/core/route.mjs'
import {catalog} from '../src/core/catalog.mjs'
import {paceKey} from '../src/core/pace.mjs'
import {lessons} from '../src/timing/content.mjs'
import {lessonBy} from '../src/core/questions.mjs'
import {pack,readBackup} from '../src/core/backup.mjs'

const fast=process.env.QA_ACCELERATED==='1'
const today='2026-12-19'
const name='study-day'+(fast?'-fast':'')
const env=await harness({port:4878})
const p=await env.tab({width:1366,height:840})
const origin=Date.now()
const minute=60000
const now=()=>p.evaluate(()=>Date.now())
const clock=()=>p.evaluate(k=>JSON.parse(sessionStorage.getItem(k)),paceKey)
async function log(txt) {
  const line=new Date().toISOString()+' · '+txt
  console.log(line)
  await appendFile(qaDir+'/'+name+'.log',line+'\n')
}
async function waitUntil(ms) {
  const rest=ms-await now()
  if(rest>0) {
    if(fast){await p.clock.fastForward(Math.ceil(rest));await p.waitForTimeout(100)}
    else await delay(rest)
  }
}
async function study(t,start) {
  const stop=start+t.time*minute
  const pauseCount={incident:4,lab:1,brief:1,peer:1,paired:6,rollout:8,slot:8,
    timing:lessons.reduce((a,x)=>a+x.steps.length,0),recall:lessonBy[t.id]?.recall.length}
  if(['test','drill','review'].includes(t.kind)) {
    await p.locator('.question-input').waitFor()
    pauseCount[t.kind]=(await state(p)).active.rows.length
  }
  const span=pauseCount[t.kind]||0
  let step=0
  async function pause(){
    step++
    if(step===1)await widthOk(p,'working on '+t.key)
    await waitUntil(start+t.time*minute*step/(span+.25))
    if(step===1&&t.kind==='test'){
      await p.reload()
      await p.locator('.question-input').waitFor()
      assert.equal((await state(p)).active.index,0)
      assert.ok(await clock())
    }
    if(t.kind==='lab') {
      const current=await state(p)
      assert.ok(current.drafts[t.key],'Missing editor draft for '+t.key)
      assert.deepEqual(readBackup(pack(current)).state,current)
    }
  }
  if(span===0)await waitUntil(start+t.time*minute*.75)
  assert.ok(runTask[t.kind],'Unknown task type '+t.kind)
  await runTask[t.kind](p,t.id,pause)
  assert.equal(step,span)
  await p.locator('.next .button.primary').waitFor()
  const record=await verify(p,t.key)
  await log('Completed '+t.key+' · '+(record.hits!=null?record.hits+'/'+record.count:'saved')+' · progress export restored')
  await waitUntil(stop)
}
async function rest(i) {
  await p.locator('.next').getByRole('button',{name:'5 min break'}).click()
  await p.locator('.pace-strip.taking').waitFor()
  const b=await clock()
  assert.equal(b.mode,'break')
  assert.equal(b.full,5*minute)
  await waitUntil(b.end-2*minute)
  await p.reload()
  await p.locator('.pace-strip.taking').waitFor()
  assert.deepEqual(await clock(),b)
  await waitUntil(b.end+1000)
  await p.locator('.pace-strip.reached .pace-time').getByText('00:00').waitFor()
  await button(p,'End break').click()
  assert.equal(await clock(),null)
  await route(p,'','.agenda')
  assert.equal(await p.locator('.block.finished').count(),i+1)
  await log('Five-minute break survived refresh and returned to the next block')
}
try {
  const local=await p.evaluate(()=>new Date().toLocaleDateString('sv-SE'))
  if(fast)await p.clock.install({time:new Date(today+'T09:00:00+02:00')})
  else if(local!==today)await p.clock.setSystemTime(new Date(today+'T09:00:00+02:00'))
  await env.open(p,'','.agenda')
  const s=await state(p)
  assert.equal(s.profile.since,today)
  const calendar=schedule(s.profile,today)
  const day=plan(s,calendar,catalog,calendar.today)
  assert.equal(day.total,180)
  assert.equal(day.breaks,10)
  assert.deepEqual(day.groups.map(g=>g.time),[50,61,59])
  await log('Starting '+day.tasks.length+' tasks, '+day.total+' minutes, '+(fast?'accelerated':'real clock'))
  for(const [i,g] of day.groups.entries()) {
    await button(p,'Study timer').click()
    await p.locator('.pace-list').waitFor()
    assert.equal(await p.locator('.pace-list li').count(),g.items.length)
    await p.locator('dialog .button.primary').click()
    await p.locator('.pace-strip').waitFor()
    const c=await clock()
    assert.deepEqual(c.keys,g.items.map(t=>t.key))
    assert.equal(c.full,g.time*minute)
    await log('Started '+g.title+' · '+g.time+' minutes')
    let cursor=c.end-c.full
    for(const [j,t] of g.items.entries()){
      if(j)await p.locator('.next .button.primary').click()
      await study(t,cursor)
      cursor+=t.time*minute
      assert.equal((await clock()).end,c.end)
    }
    await waitUntil(c.end+900)
    await p.locator('.pace-strip.reached .pace-time').getByText('00:00').waitFor()
    await shot(p,name+'-block-'+(i+1),false)
    if(i!==day.groups.length-1)await rest(i)
  }
  await button(p,'End study timer').click()
  await route(p,'','.agenda')
  await p.reload()
  await p.locator('.agenda').waitFor()
  assert.equal(await p.locator('.block.finished').count(),3)
  const after=await state(p)
  const finished=plan(after,calendar,catalog,calendar.today)
  assert.equal(finished.finished,day.tasks.length)
  assert.equal(finished.remaining,0)
  assert.equal(finished.next,undefined)
  assert.equal(after.history.length,3)
  assert.equal(Object.keys(after.records).length,25)
  assert.deepEqual(readBackup(pack(after)).state,after)
  env.clean()
  await shot(p,name+'-end')
  await log('PASS · '+finished.finished+' activities, 25 distinct answers, two breaks · '+Math.round((Date.now()-origin)/1000)+' wall seconds')
} catch(error) {
  await shot(p,name+'-error',false).catch(()=>{})
  await log('FAILED '+p.url()+' '+String(error.message).slice(0,600)+' '+env.errors.join(', '))
  throw error
} finally {await env.close()}
