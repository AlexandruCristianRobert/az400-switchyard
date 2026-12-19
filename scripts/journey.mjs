// Browser interactions shared by the exhaustive checks and the paced study day.
// All work happens in a disposable browser profile. These are local exercises,
// with no requests to Microsoft or GitHub APIs and no progress exported to them.
import assert from 'node:assert/strict'
import {button,link,state,route,answer,replaceCode,widthOk} from './qa.mjs'
import {catalog} from '../src/core/catalog.mjs'
import {side,ended,checked} from '../src/dialect/model.mjs'
import {draftFor} from '../src/dialect/progress.mjs'
import {shortBy} from '../src/learn/objectives.mjs'
import {proposals} from '../src/review/proposals.mjs'
import {buildBy,comparisonBy} from '../src/labs/fragment.mjs'
import {canaryWindows,evaluate} from '../src/labs/canary.mjs'
import {scenarios,simulate} from '../src/labs/paired.mjs'
import {slotSteps} from '../src/slots/model.mjs'
import {lessons,transfers} from '../src/timing/content.mjs'
import {lessonBy} from '../src/core/questions.mjs'
import {pack,readBackup} from '../src/core/backup.mjs'
import {simulate as runRelease} from '../src/release/index.mjs'
import {exercises as writingLessons} from '../src/author/content.mjs'
import {blueprint} from '../src/designer/lessons.mjs'
import {designState} from '../src/designer/model.mjs'
import {referenceFor} from '../src/reference/library.mjs'

const click=(p,label)=>button(p,label).click()
const noop=async()=>{}
export async function story(p,id,pause=noop) {
  const x=catalog.stories[id]
  await click(p,'Inspect evidence')
  for(const [i,step] of x.steps.entries()) {
    await p.locator('.evidence-files button').nth(x.evidence.findIndex(a=>a.id===step.evidence)).click()
    await click(p,'Use this evidence')
    await pause()
    await p.locator('.incident [role="group"] .pick').nth(step.correct).click()
    await click(p,'Check decision')
    await click(p,i===2?'Explain the fix':'Next decision')
  }
  await p.locator('.incident textarea').fill(x.recall.points.join(' '))
  await click(p,'Compare with the model')
  for(const input of await p.locator('.rubric-point input').all()) await input.check()
  await pause()
  await click(p,'Try a changed scenario')
  await p.locator('.incident [role="group"] .pick').nth(x.transfer.correct).click()
  await click(p,'Submit final answer')
  await p.locator('.incident .next').waitFor()
  const record=(await state(p)).done['incident/'+id]
  assert.equal(record.transfer,true)
  assert.equal(record.hits,3)
}
export async function short(p,id,pause=noop) {
  await p.locator('.short-start').waitFor()
  await pause()
  await click(p,'Try a new scenario')
  for(const [i,f] of shortBy[id].fields.entries())
    await p.locator('.short-task fieldset').nth(i).locator('.pick').nth(f.correct).click()
  await click(p,'Check decisions')
  await p.locator('.brief-feedback .next').waitFor()
}
export async function peer(p,id,pause=noop) {
  const x=proposals[id]
  await click(p,x.agreed?'Agree':'Disagree')
  await pause()
  await p.locator('.why-agree .pick').nth(x.correct).click()
  await click(p,'Check my reasoning')
  await p.locator('.next').waitFor()
}
export async function lab(p,id,pause=noop) {
  const x=catalog.labs[id]
  await p.locator('.editor-box .cm-content').waitFor()
  await click(p,'Run '+x.cases+' tests')
  await p.locator('.lab-result').waitFor()
  assert.equal((await state(p)).done['lab/'+id],undefined)
  await pause()
  await replaceCode(p,x.solution)
  await click(p,'Run '+x.cases+' tests')
  await p.locator('.lab-solved').waitFor()
  const record=(await state(p)).done['lab/'+id]
  assert.equal(record.assisted,false)
  assert.equal(record.attempts,2)
  assert.equal(record.hits,x.cases)
}
export async function assemble(p,id) {
  const x=buildBy[id]
  const pieces=p.locator('.piece')
  await pieces.first().waitFor()
  const labels=await pieces.evaluateAll(nodes=>nodes.map(node=>node.children[1].textContent))
  for(let n=0;n<x.slots.length;n++) {
    const index=labels.indexOf(x.pieces[n])
    assert.ok(index>=0,'Missing piece '+x.pieces[n])
    await pieces.nth(index).click()
  }
  await click(p,'Check order')
  await p.locator('.next').waitFor()
}
export async function compare(p,id) {
  const x=comparisonBy[id]
  for(const [i,c] of x.cases.entries()) await p.locator('.contrast-pair fieldset').nth(i).locator('.pick').nth(c[1]).click()
  await p.locator('.clue-pick .pick').nth(x.clue).click()
  await click(p,'Check both decisions')
  await p.locator('.next').waitFor()
}
export async function paired(p,id,pause=noop) {
  for(const [i,item] of scenarios.entries()) {
    for(let n=0;n<2;n++) {
      const row=p.locator('.trace-picks').nth(n)
      await row.getByRole('button').nth(simulate(item,n).output).click()
    }
    await click(p,'Run both')
    await pause()
    if(i<scenarios.length-1) await click(p,'Next event')
  }
  await p.locator('.next').waitFor()
}
export async function slot(p,id,pause=noop) {
  for(const [i,step] of slotSteps.entries()){
    for(const [field,f] of step.fields.entries())
      await p.locator('.slot-prompts fieldset').nth(field).getByRole('radio').nth(f.correct).check()
    await click(p,'Check both decisions')
    await p.locator('.slot-feedback .note.good').waitFor()
    if(i===2) {
      await p.reload()
      await p.locator('.slot-feedback .note.good').waitFor()
    }
    await pause()
    await click(p,step.advance)
  }
  await p.locator('.next').waitFor()
}
export async function rollout(p,id,pause=noop) {
  for(const [i,w] of canaryWindows.entries()){
    const x=evaluate(w)
    await p.locator('.decision-panel .pick').nth(['hold','advance','reverse'].indexOf(x.action)).click()
    await p.locator('.decision-panel select').selectOption(x.reason)
    await click(p,'Check decision')
    await p.locator('.canary-feedback .note.good').waitFor()
    await pause()
    await p.locator('.canary-feedback .button').click()
  }
  await p.locator('.next').waitFor()
}
export async function recall(p,id,pause=noop) {
  for(let i=0;i<lessonBy[id].recall.length;i++) {
    await click(p,'Reveal answer')
    await pause()
    await click(p,'I recalled it')
  }
  await p.locator('.next').waitFor()
}

export async function timing(p,id,pause=noop) {
  for(const [j,lesson] of lessons.entries()) {
    for(const [i,x] of lesson.steps.entries()) {
      await p.locator('main input[type=radio]').nth(x.correct).check()
      await click(p,'Reveal the value')
      await pause()
      await click(p,i===lesson.steps.length-1?'Change the YAML':'Next prediction')
    }
    await p.locator('main input[type=radio]').first().check()
    await p.locator('.timing-continue').click()
  }
  for(const [n,x] of transfers.entries()){
    await p.locator('main input[type=radio]').nth(x.correct).check()
    await click(p,n===transfers.length-1?'Submit all three':'Next question')
  }
  await p.locator('.next').waitFor()
}
export async function drill(p,id,pause=noop) {
  await p.locator('.question-input').waitFor()
  const a=(await state(p)).active
  for(const row of a.rows) {
    await pause()
    await answer(p)
  }
}
export async function verify(p,key) {
  const s=await state(p)
  const entry=s.done[key]
  assert.ok(entry,'No completion for '+key)
  if(entry.hits!=null) assert.equal(entry.hits,entry.count,key+' did not pass')
  await widthOk(p,key)
  assert.deepEqual(readBackup(pack(s)).state,s)
  return entry
}
export async function release(p,id,pause=noop) {
  const record=(await state(p)).drafts['release/'+id]
  const picks=record?.picks||[]
  if(record?.feedback)await p.locator('.release-continue').click()
  for(let i=picks.length;i<7;i++){
    const {step}=runRelease(id,picks)
    await p.locator('.release-choices .pick').nth(step.options.findIndex(x=>x.id===step.correct)).click()
    await pause()
    await click(p,'Send for review')
    await p.locator('.release-response .note.good').waitFor()
    await p.locator('.release-continue').click()
    picks.push(step.correct)
  }
  await p.locator('.release-summary .next').waitFor()
}
export async function write(p,id,pause=noop) {
  const c=writingLessons.find(x=>x.id===id)
  await p.locator('.writing-room').waitFor()
  const d=(await state(p)).drafts['write/'+id]
  if(!d||d.step==='tour'){
    for(let i=d?.index||0;i<2;i++){
      await pause()
      await click(p,'Next part')
    }
    await click(p,'Complete the file')
  }
  if(!d||['tour','guided'].includes(d.step)){
    if(!d?.guided?.passed){
      await replaceCode(p,c.guided.solution)
      await click(p,'Check YAML')
    }
    await pause()
    await click(p,'Open a blank editor')
  }
  if(d?.step!=='done'){
    await replaceCode(p,c.independent.solution)
    await pause()
    await click(p,'Check YAML')
  }
  await p.locator('.writing-complete .next').waitFor()
}
export async function syntax(p,id,pause=noop) {
  for(let turn=0;turn<6;turn++){
    await p.locator('.syntax-prompt').waitFor()
    const d=draftFor(await state(p),id,'2026-12-19')
    if(ended(d))break
    const {item,dest}=side(d.order[d.index])
    if(!checked(d)){
      await p.locator('#missing').fill(item[dest][0])
      await pause()
      await click(p,'Check answer')
    }
    await p.locator('.spelling-feedback').waitFor()
    await click(p,d.index===5?'See round results':'Next pair')
    if(d.index===5)break
  }
  await p.locator('.syntax-record').first().waitFor()
}
export async function designer(p,id,pause=noop) {
  const {solution,correct}=blueprint(id)
  await p.locator('.designer-inspector').waitFor()
  const original=designState(await state(p),id)
  if(original.answer!==null)return
  for(const job of solution.jobs){
    if(!original.jobs.some(x=>x.id===job.id))await button(p,job.id).click()
    await p.locator('#selected-job').selectOption(job.id)
    const current=designState(await state(p),id).jobs.find(x=>x.id===job.id)
    const toggle=key=>button(p.locator('.design-deps'),key).click()
    for(const key of current.needs)if(!job.needs.includes(key))await toggle(key)
    for(const key of job.needs)if(!current.needs.includes(key))await toggle(key)
    if(current.always!==job.always)await click(p,job.always?'Always':'All passed')
  }
  if(original.slots!==solution.slots)await p.getByLabel('Parallel slots').selectOption(String(solution.slots))
  await pause()
  await click(p,'Check design')
  await p.locator('.design-checks .pick').nth(correct).click()
  await p.locator('.design-verdict .next').waitFor()
}
export async function lookup(p,id,pause=noop){
  const item=referenceFor(id)
  await p.locator('.lookup-answers').waitFor()
  await p.locator('.lookup-answers .pick').nth(item.correct).click()
  await pause()
  await click(p,'Check decision')
  await p.locator('.reference-result .next').waitFor()
}
export const runTask={test:drill,drill,review:drill,incident:story,brief:short,lab,peer,assemble,compare,paired,rollout,slot,recall,timing,release,write,syntax,designer,lookup}
