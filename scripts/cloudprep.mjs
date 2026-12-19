// Optional cross-version check. Only the disposable Playwright context is used.
// Supply CLOUDPREP_DIST for a local V1 build, or QA_SITE for the two published apps.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {resolve,sep} from 'node:path'
import {harness,button,state,answer,widthOk,shot} from './qa.mjs'
import {questions} from '../src/core/planner.mjs'
import {previousKey,previousFormat,readBackup,pack} from '../src/core/backup.mjs'

const time='2026-12-19T07:15:00Z'
const today='2026-12-19'
const env=await harness({port:4918})
const root=new URL('../az400-cloudprep/',env.url).href
const old=p=>p.evaluate(k=>localStorage.getItem(k),previousKey)
const listed=p=>p.locator('.import-summary dd').evaluateAll(nodes=>nodes.map(el=>Number(el.textContent)))
async function preview(p,expected) {
  await p.getByRole('heading',{name:'Import from CloudPrep?'}).waitFor()
  assert.deepEqual(await listed(p),expected)
  await widthOk(p,'Import preview')
}
async function confirm(p) {
  await button(p,'Import missing results').click()
  await p.getByText('Imported missing CloudPrep results.',{exact:false}).waitFor()
  await p.reload()
  await p.locator('.backups').waitFor()
  const s=await state(p)
  assert.equal(Object.keys(s.records).length,321)
  assert.equal(s.saved.length,3)
  assert.equal(s.done['guide/3.4'].imported,true)
  assert.equal(s.done['guide/4.1'].imported,true)
  assert.equal(s.done['incident/3.4'],undefined)
  assert.equal(s.oral['3.4-0'].right,true)
  assert.equal(s.oral['3.4-1'].right,false)
  assert.equal(s.profile.goal,'2026-12-31')
  assert.ok(!pack(s,today).includes('cloudprep-personal-name'))
  assert.equal(readBackup(pack(s,today),{today}).kind,'switchyard')
  return s
}
let p
try {
  p=await env.tab({time})
  if(!process.env.QA_SITE) {
    const dir=resolve(process.env.CLOUDPREP_DIST||'../dist')
    await readFile(resolve(dir,'index.html'))
    await p.route(root+'**',async req=>{
      const rel=decodeURIComponent(new URL(req.request().url()).pathname).slice(new URL(root).pathname.length)||'index.html'
      const file=resolve(dir,rel)
      assert.ok(file.startsWith(dir+sep))
      await req.fulfill({path:file})
    })
  }
  await p.goto(root+'#/practice')
  await button(p,/Quick quiz/i).first().click()
  await p.locator('.cp-guess').waitFor()
  const current=JSON.parse(await old(p)).active.items[0]
  const q=questions[current.id]
  if(q.kind==='match') {
    for(const [index,n] of q.correct.entries()) await p.locator('.cp-matches select').nth(index).selectOption(String(n))
  } else {
    for(const n of q.correct) await p.locator('.options .option').nth(current.order.indexOf(n)).click()
  }
  await p.locator('[title="Bookmark question"]').first().click()
  await p.locator('.cp-guess').click()
  await button(p,'Check answer').click()
  await p.waitForFunction(([key,id])=>JSON.parse(localStorage.getItem(key)).records[id]?.right,[previousKey,q.id])
  const live=JSON.parse(await old(p))
  assert.equal(live.records[q.id].unsure,true)
  assert.ok(live.saved.includes(q.id))
  // Exercise every legacy identifier. Keep the actual first response and its example.
  const ids=Object.keys(questions).filter(id=>['case','library'].includes(questions[id].group)&&id!==q.id)
  assert.equal(ids.length,320)
  const records=Object.fromEntries(ids.map((id,i)=>[id,i%3?
    {day:'2026-12-18',due:'2026-12-21',right:true,tries:4,hits:3,level:2,firstRight:false,retained:1}:
    {day:'2026-12-18',due:'2026-12-18',right:false,tries:2,hits:0,level:0}]))
  const synthetic={...live,records:{...records,...live.records},name:'cloudprep-personal-name',
    learned:['3.4','4.1'],saved:[...live.saved,...ids.slice(0,2)],oral:{'3.4-0':Date.parse(time),'3.4-1':-1}}
  await p.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify(s)),[previousKey,synthetic])
  await p.goto(root+'#/settings')
  await p.reload()
  await button(p,'Export progress').waitFor()
  const pending=p.waitForEvent('download')
  await button(p,'Export progress').click()
  const download=await pending
  assert.equal(download.suggestedFilename(),'cloudprep-az400-progress.json')
  const buffer=await readFile(await download.path())
  const backup=JSON.parse(buffer)
  assert.equal(backup.format,previousFormat)
  assert.equal(Object.keys(backup.records).length,321)
  assert.equal(backup.records[q.id].unsure,true)
  assert.ok(!buffer.toString().includes('cloudprep-personal-name'))
  const original=await old(p)
  console.log('CloudPrep · graded and bookmarked one uncertain answer, verified all 321 compatible IDs with a real export')

  await env.open(p,'practice/cases','.case-card')
  assert.equal(Object.keys((await state(p)).records).length,0)
  await button(p,'Start case').first().click()
  const shared=await answer(p,{right:false,advance:false})
  const before=await state(p)
  assert.equal(before.records[shared.id].tries,1)
  await env.open(p,'settings','.backups')
  await button(p,'Check this browser').click()
  await preview(p,[320,2,2,3])
  await button(p,'Cancel').click()
  assert.deepEqual((await state(p)).records,before.records)
  assert.equal(await old(p),original)
  await button(p,'Check this browser').click()
  await preview(p,[320,2,2,3])
  const after=await confirm(p)
  assert.deepEqual(after.active,before.active)
  assert.deepEqual(after.records[shared.id],before.records[shared.id])
  assert.equal(after.records[q.id].uncertain,true)
  assert.equal(after.imports[0].total,327)
  await button(p,'Check this browser').click()
  await preview(p,[0,0,0,0])
  assert.ok(await button(p,'Import missing results').isDisabled())
  await button(p,'Cancel').click()
  assert.equal(await old(p),original)
  await p.goto(root+'#/settings')
  await button(p,'Export progress').waitFor()
  const returned=JSON.parse(await old(p))
  for(const key of ['records','active','saved','learned','oral','name'])assert.deepEqual(returned[key],JSON.parse(original)[key])
  console.log('Browser · opt-in only, cancel, merge, duplicate preview and two independent in-progress sessions passed')

  p=await env.tab({time,mobile:true,width:320,height:680})
  await env.open(p,'settings','.backups')
  assert.equal(await old(p),null)
  await button(p,'Check this browser').click()
  await p.getByText('No CloudPrep progress found',{exact:false}).waitFor()
  const chooser=p.waitForEvent('filechooser')
  await button(p,'Import JSON').click()
  await (await chooser).setFiles({name:download.suggestedFilename(),mimeType:'application/json',buffer})
  await preview(p,[321,2,2,3])
  await shot(p,'cloudprep-transfer',false)
  const phone=await confirm(p)
  assert.equal(phone.imports[0].total,328)
  assert.equal(phone.records[q.id].uncertain,true)
  assert.equal(phone.active,null)
  assert.equal(await old(p),null)
  assert.equal(phone.records[shared.id].tries,records[shared.id].tries)
  console.log('File · imported 328 matching entries in a fresh phone profile, then saved and reopened the V2 data')
  env.clean()
} catch(error) {
  console.error(env.errors)
  if(p) await shot(p,'cloudprep-failure',false).catch(()=>{})
  throw error
} finally {
  await env.close()
}
