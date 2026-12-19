// End-to-end test of the optional pace guide using actual elapsed time.
// Set QA_ACCELERATED=1 for the shorter deterministic browser-clock version.
import assert from 'node:assert/strict'
import {appendFile,readFile} from 'node:fs/promises'
import {setTimeout as delay} from 'node:timers/promises'
import {harness,state,answer,button,link,widthOk,shot,qaDir} from './qa.mjs'
import {pack,readBackup} from '../src/core/backup.mjs'
import {timeline} from '../src/core/pacing.mjs'

const fast=process.env.QA_ACCELERATED==='1'
const env=await harness({port:fast?4873:4874})
const tag='guided-paper'+(fast?'-fast':'')
const now=()=>fast?p.evaluate(()=>Date.now()):Date.now()
const wall=Date.now()
let p
async function report(title) {
  const msg=new Date().toISOString()+' · '+title
  console.log(msg)
  await appendFile(qaDir+'/'+tag+'.log',msg+'\n')
}
async function fresh(mobile,time){
  p=await env.tab(mobile?{mobile,width:360,height:740}:{width:1400,height:925})
  if(fast)await p.clock.install({time:new Date(time)})
}
async function waitUntil(t){
  const remain=t-await now()
  if(remain<0)return
  if(fast){await p.clock.fastForward(remain);await p.waitForTimeout(100)}
  else await delay(remain)
}
async function transfer(mobile){
  const old=p
  const before=await state(p)
  await p.locator('header a[href="#/settings"]').click()
  const [backup]=await Promise.all([p.waitForEvent('download'),button(p,'Download backup').click()])
  const file=await backup.path()
  const raw=await readFile(file,'utf8')
  assert.deepEqual(readBackup(raw).state,before)
  await fresh(mobile,await now())
  await env.open(p,'settings','.backups')
  await p.locator('input[type=file]').setInputFiles(file)
  await button(p,'Restore and replace').click()
  await p.getByText('Restored the selected Switchyard backup.').waitFor()
  await p.reload()
  await p.locator('.backups').waitFor()
  assert.deepEqual(await state(p),before)
  await old.context().close()
  await link(p,'Return to paper').click()
  await p.locator('.paper-pace').waitFor()
  await widthOk(p,'new device')
  await report('Restored the original clock and '+before.active.splits.length+' checkpoints on '+(mobile?'mobile':'desktop'))
}

try{
  await fresh(false,wall)
  await env.open(p,'paper/b','.paper-prep')
  await button(p,'Start timed paper').click()
  await p.locator('.question-input').waitFor()
  const {started,deadline,id}= (await state(p)).active
  assert.equal(deadline-started,80*60000)
  await button(p,'Show pace guide').click()
  await p.locator('.paper-pace').waitFor()
  assert.match(await p.locator('.paper-pace').innerText(),/5 answered by minute 9/)
  await report('Started 80-minute rehearsal with guide · ends '+new Date(deadline).toISOString())
  for(let i=0;i<40;i++){
    const at=i<36?i*120:72*60+30+(i-36)*70
    await waitUntil(started+at*1000+1000)
    if(i===11||i===28) {
      await p.reload()
      await p.locator('.paper-pace').waitFor()
    }
    const before=(await state(p)).active
    assert.equal(before.index,i)
    assert.equal(before.deadline,deadline)
    assert.equal(before.showPace,true)
    assert.ok(!before.rows.some(row=>row.checked||row.right!=null))
    if(i===36)assert.match(await p.locator('.paper-pace').innerText(),/Check incomplete answers first/)
    if(i===18){
      await p.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight))
      await p.locator('.clock-on-scroll').waitFor()
      assert.match(await p.locator('.clock-on-scroll').innerText(),/18 \/ 40 answered/)
      await shot(p,tag+'-pinned',false)
      await p.evaluate(()=>scrollTo(0,0))
      await p.locator('.clock-on-scroll').waitFor({state:'hidden'})
    }
    await answer(p,{right:i%7!==0,confidence:i%5===1?1:i%4===0?null:2,flag:i%5===0})
    const after=(await state(p)).active
    if(i===4||i===19||i===36)await shot(p,tag+'-'+(i+1),false)
    if(i%5===4||after.splits.length!==before.splits.length)await report((i+1)+' answered · checkpoints ['+after.splits.join(', ')+']')
    if(i===8){
      await button(p,'Save & exit').click()
      await link(p,'Return to paper').waitFor()
      await waitUntil(started+(at+60)*1000)
      await link(p,'Return to paper').click()
      await p.locator('.paper-pace').waitFor()
    }
    if(i===12||i===27)await transfer(i===12)
  }
  await p.locator('.paper-board').waitFor()
  assert.match(await p.locator('.paper-pace').innerText(),/Every question has an answer/)
  const splits=[5,9,14,18,23,27,32,36]
  assert.deepEqual((await state(p)).active.splits,splits)
  await button(p,/Flagged \(/).click()
  assert.equal(await p.locator('.paper-index button').count(),8)
  await waitUntil(deadline-60000)
  await p.reload()
  await p.locator('.paper-board').waitFor()
  assert.equal((await state(p)).active.id,id)
  await report('Review board and pacing intact with one minute left')
  await waitUntil(deadline+4000)
  await p.locator('.result-lead').waitFor()
  const s=readBackup(pack(await state(p))).state
  assert.equal(s.active,null)
  assert.equal(s.history[0].id,id)
  assert.equal(s.history[0].automatic,true)
  assert.equal(s.history[0].hits,34)
  assert.deepEqual(s.history[0].splits,splits)
  assert.equal(timeline(s.history[0]).at(-1).n,40)
  await link(p,/Review pace and compare/).click()
  await p.locator('.pace-plot').waitFor()
  assert.match(await p.locator('.pace-result').innerText(),/4 incomplete at minute 72/)
  await p.locator('.pace-table summary').click()
  assert.deepEqual(await p.locator('.pace-table tr td:first-of-type').allTextContents(),[...splits,40].map(String))
  await shot(p,tag+'-complete')
  await widthOk(p,'pace report')
  env.clean()
  await report('PASS · '+(fast?'accelerated':'real clock')+' · '+Math.round((Date.now()-wall)/1000)+' wall seconds · 34/40 · eight exact checkpoints, deadline and chart verified')
}catch(e){
  if(p)await shot(p,tag+'-error').catch(()=>{})
  await report('FAILED '+e.message+' '+env.errors.join(', '))
  throw e
} finally {await env.close()}
