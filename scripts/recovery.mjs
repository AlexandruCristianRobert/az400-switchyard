import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {harness,button,state,route,replaceCode,widthOk} from './qa.mjs'
import {catalog} from '../src/core/catalog.mjs'
import {readBackup} from '../src/core/backup.mjs'
import {practiceQueue} from '../src/core/practicals.mjs'
const env=await harness({port:4878})
const time='2026-12-19T13:00:00+02:00'
const lab=catalog.labs.join
const key='lab/join'
async function pass(p) {
  await replaceCode(p,lab.solution)
  await button(p,/Run \d+ tests/).click()
  await p.locator('.lab-solved').waitFor()
}
async function note(p){
  const n=p.locator('.lab-solved .rule')
  await n.locator('summary').click()
  return n.locator('textarea')
}
try {
  const p=await env.tab({time})
  await env.open(p,key,'.cm-content')
  await button(p,'Worked example').click()
  await button(p,'Show worked example').click()
  await button(p,'Return to editor').click()
  await pass(p)
  assert.ok((await state(p)).done[key].revealed)
  await button(p,'Reset').click()
  await button(p,'Restore YAML').click()
  await button(p,'Start an unaided attempt').waitFor()
  await route(p,'review','.practical-queue')
  await p.locator('.practical-queue a[href="#/retry/lab/join"]').click()
  await button(p,'Start an unaided attempt').click()
  await button(p,'Start fresh').click()
  await p.locator('.cm-content').waitFor()
  await pass(p)
  assert.equal((await state(p)).done[key].assisted,false)
  assert.equal((await state(p)).done[key].firstRevealed,true)
  await p.locator('.cm-content').click()
  await p.keyboard.press('End')
  await p.keyboard.insertText(' ')
  assert.ok((await state(p)).redo[key])
  await p.keyboard.press('Control+z')
  await p.locator('.lab-solved').waitFor()
  assert.deepEqual(practiceQueue(await state(p)),[])
  console.log('PASS · assistance, reset, review, fresh pass and undo')
  const q=await env.tab({time,context:p.context()})
  await env.open(q,key,'.lab-solved')
  const left=await note(p),right=await note(q)
  await left.fill('Check the dependencies')
  await button(p,'Save rule').click()
  await q.waitForFunction(()=>document.querySelector('.lab-solved .rule textarea').value==='Check the dependencies')
  await right.fill('Independent edit')
  await left.fill('A new version')
  await button(p,'Save rule').click()
  await q.getByText('This rule changed in another tab').waitFor()
  assert.equal(await right.inputValue(),'Independent edit')
  assert.equal((await state(p)).notes[key],'A new version')
  await button(q,'Use the other tab’s version').click()
  assert.equal(await right.inputValue(),'A new version')
  await right.fill('Replacement')
  await left.fill('Updated again')
  await button(p,'Save rule').click()
  await button(q,'Replace the other version').click()
  await p.waitForFunction(()=>document.querySelector('.lab-solved .rule textarea').value==='Replacement')
  assert.equal((await state(p)).notes[key],'Replacement')
  await widthOk(p,'two tabs')
  await q.close()
  env.clean()
  console.log('PASS · pristine notes update and unsaved edits require explicit conflict resolution')
  const before=await state(p)
  // Block one lazy import to reproduce an interrupted connection. This
  // intentionally generates a network error, so check only the recovery UI.
  await p.route(/\/assets\/Practice-[\w-]+\.js$/,r=>r.abort('failed'))
  await route(p,'practice',null)
  await p.getByText('We couldn’t open this page').waitFor()
  const [backup]=await Promise.all([p.waitForEvent('download'),button(p,'Download backup').click()])
  const copy=readBackup(await readFile(await backup.path(),'utf8'))
  assert.deepEqual(copy.state,before)
  await p.unrouteAll()
  await button(p,'Reopen Switchyard').click()
  await p.locator('.agenda').waitFor()
  await route(p,'practice','main h1')
  assert.deepEqual(await state(p),before)
  assert.equal(await p.getByText('We couldn’t open this page').count(),0)
  console.log('PASS · interrupted activity load offers an intact backup and reload')
}finally{
  await env.close()
}
