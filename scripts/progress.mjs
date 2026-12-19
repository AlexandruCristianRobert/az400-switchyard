// Exercise persistence errors against disposable Chromium storage. No personal
// browser or account is opened. All dates in this script are test dates.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {harness,state,answer,button,link,route,shot,widthOk} from './qa.mjs'
import {storageKey,initial,ready,saveNote} from '../src/core/state.mjs'
import {rated} from '../src/core/memory.mjs'
import {pack} from '../src/core/backup.mjs'
const env=await harness({port:4876})
const day='2026-12-19'
const earlier='2026-12-18'
const time=day+'T11:00:00+02:00'
const clean=initial(day)
const file=raw=>({name:'sample.json',mimeType:'application/json',buffer:Buffer.from(raw)})
async function select(p,raw){
  await p.locator('input[type=file]').setInputFiles(file(raw))
  await button(p,'Restore and replace').waitFor()
}
async function seed(p,raw) {
  await p.evaluate(([key,raw])=>localStorage.setItem(key,raw),[storageKey,raw])
  await p.reload({waitUntil:'domcontentloaded'})
  await p.locator('main h1').first().waitFor()
}
let p
try {
  p=await env.tab({time})
  await env.open(p,'settings','.backups')
  const corrupt=JSON.stringify({...clean,records:{p01:null},notes:{p01:'keep this'}})
  await seed(p,corrupt)
  await p.getByText('Save the original file first',{exact:true}).waitFor()
  const [backup]=await Promise.all([p.waitForEvent('download'),button(p,'Download original file').click()])
  assert.equal(await readFile(await backup.path(),'utf8'),corrupt)
  await route(p,'','.agenda')
  await button(p,/Start check/).click()
  await p.locator('.question-input').waitFor()
  assert.equal(await p.evaluate(k=>localStorage.getItem(k),storageKey),corrupt)
  await route(p,'settings','.backups')
  const restore=pack(saveNote(ready(clean,day),'p01','Saved rule'))
  await select(p,restore)
  await button(p,'Restore and replace').click()
  await p.getByText(/Restored the selected/).waitFor()
  assert.deepEqual((await state(p)).notes,{p01:'Saved rule'})
  await p.reload()
  await p.locator('.backups').waitFor()
  assert.equal(await button(p,'Download original file').count(),0)
  await widthOk(p,'restore')
  console.log('Unreadable file copied byte for byte, protected through normal study and replaced only on confirmation')
  await select(p,restore)
  const q=await env.tab({context:p.context(),time})
  await env.open(q,'paper/a','.paper-prep')
  await button(q,'Start timed paper').click()
  await q.locator('.countdown').waitFor()
  await answer(q,{advance:false,confidence:1})
  const active=(await state(q)).active
  await p.locator('.running-clock').waitFor()
  await button(p,'Restore and replace').click()
  await p.locator('.backups [role=alert]').getByText(/progress changed/i).waitFor()
  assert.deepEqual((await state(q)).active,active)
  await q.reload()
  await q.locator('.question-input').waitFor()
  assert.deepEqual((await state(q)).active,active)
  await q.close()
  console.log('Old confirmation rejected after a second tab started a paper and answered a question')
  await p.evaluate(()=>{
    const native=Storage.prototype.setItem
    window.restoreStorage=()=>{Storage.prototype.setItem=native}
    Storage.prototype.setItem=function(key,value){
      if(this===localStorage)throw new DOMException('QA full','QuotaExceededError')
      return native.call(this,key,value)
    }
  })
  await p.locator('.clear-local summary').click()
  await button(p,'Reset Switchyard').click()
  await p.locator('dialog input').fill('RESET')
  await button(p,'Clear my progress').click()
  await p.locator('.backups [role=alert]').getByText(/could not save/i).waitFor()
  assert.equal(await p.getByText(/Cleared Switchyard progress in this browser/).count(),0)
  assert.deepEqual((await state(p)).active,active)
  await p.evaluate(()=>window.restoreStorage())
  await button(p,'Reset Switchyard').click()
  await p.locator('dialog input').fill('RESET')
  await button(p,'Clear my progress').click()
  await p.getByText(/Cleared Switchyard progress in this browser/).waitFor()
  assert.equal((await state(p)).active,null)
  console.log('Confirmed reset handles a full disk and succeeds only when storage is writable')
  await p.context().close()
  p=await env.tab({time,width:375,height:720,mobile:true})
  await env.open(p,'review','.review-lead')
  const s=ready(rated(initial(earlier),'3.4-0',true,earlier),day)
  await seed(p,JSON.stringify(s))
  await link(p,/Review due cards/).click()
  await p.waitForURL(/#\/recall\/due\/2026-12-19$/)
  await button(p,'Reveal answer').click()
  await button(p,'I recalled it').click()
  await p.getByRole('heading',{name:'Recall complete'}).waitFor()
  await p.reload()
  await p.getByRole('heading',{name:'Recall complete'}).waitFor()
  assert.equal((await state(p)).done['cards/'+day].hits,1)
  await p.locator('.next .button.primary').waitFor()
  await widthOk(p,'scheduled cards')
  console.log('Review entry kept the final planned recall result across reload')
  await route(p,'day/2026-12-21','.agenda')
  await seed(p,JSON.stringify(ready(initial(day),day)))
  const section=p.locator('.block').filter({hasText:'Recall and apply'})
  if(!await p.locator('.activity[data-task="recall/3.5/2026-12-21"]').count())
    await section.locator('.block-heading').click()
  const row=p.locator('.activity[data-task="recall/3.5/2026-12-21"]')
  await row.locator('.task').click()
  await p.locator('main textarea').fill('Keep the original date')
  await route(p,'','.paused-link')
  await p.locator('.paused-link').click()
  await p.locator('main textarea').waitFor()
  await p.reload()
  await p.locator('.following').waitFor()
  assert.equal(await p.locator('main textarea').inputValue(),'Keep the original date')
  assert.equal((await state(p)).drafts['recall/3.5/'+day],undefined)
  await widthOk(p,'early return')
  console.log('Early work reopened on its original study date with the typed recall draft')
  env.clean()
} catch(error) {
  console.error(error.message.slice(0,600),p?.url(),env.errors.slice(-3))
  if(p){
    await shot(p,'progress-error',false).catch(()=>{})
    console.log((await p.locator('body').innerText()).slice(0,800))
  }
  throw error
} finally {await env.close()}
