// Optional practice for gaps that remain after a short study day.
import {harness,button,link,route,shot,widthOk,state,answer} from './qa.mjs'
import {openSkills} from '../src/core/refresh.mjs'
import {questions} from '../src/core/planner.mjs'
import {pack,readBackup} from '../src/core/backup.mjs'
import {lab} from './journey.mjs'
import assert from 'node:assert/strict'

const env=await harness({port:4908})
let p
try {
  for(const [width,height] of [[1360,940],[320,703]]){
    p=await env.tab({width,height,mobile:width<500,time:'2026-12-19T10:00:00+02:00'})
    if(width<500){
      await env.open(p,'settings')
      await p.getByLabel('Larger text',{exact:true}).check()
      await route(p,'objectives/open','.catchup')
    }else await env.open(p,'objectives/open','.catchup')
    const block=p.locator('.catchup')
    const question=block.locator('button.catchup-action')
    const practical=block.locator('a.catchup-action')
    const pick=async n=>block.getByRole('button',{name:n+' min',exact:true}).click()
    const gaps=async()=>openSkills(await state(p)).map(x=>x.id)
    assert.equal((await gaps()).length,112)
    assert.match(await question.innerText(),/5 unseen/)
    await widthOk(p,'new catch-up set')
    await block.evaluate(e=>e.scrollIntoView({block:'center'}))
    await shot(p,'catchup-'+width,false)
    await pick(20)
    assert.match(await question.innerText(),/10 unseen/)
    await p.getByLabel('Skill area',{exact:true}).selectOption('3.4')
    await p.getByLabel('Search objectives').fill('3.4-04')
    await pick(5)
    assert.equal(await block.locator('.catchup-action').count(),0)
    assert.match(await block.innerText(),/need more time/)
    await pick(10)
    assert.equal(await practical.count(),1)
    await p.getByLabel('Search objectives').clear()
    await pick(5)
    assert.match(await question.innerText(),/2 unseen/)
    await question.focus()
    await p.keyboard.press('Enter')
    await p.locator('.question-input').waitFor()
    const before=(await state(p)).active
    assert.equal(before.title,'Quick catch-up')
    assert.ok(before.rows.every(row=>questions[row.id].topic==='3.4'&&questions[row.id].group==='library'))
    await answer(p,{right:false})
    await button(p,'Save & exit').click()
    await route(p,'objectives/open','a.catchup-action')
    assert.equal(await block.count(),0)
    await link(p,/Resume your open session/).click()
    await p.locator('.question-input').waitFor()
    assert.equal((await state(p)).active.id,before.id)
    await answer(p)
    const result=(await state(p)).history[0]
    assert.equal(result.hits,1)
    assert.equal(result.rows.length,2)
    await link(p,'See tasks still without practice').click()
    await block.waitFor()
    assert.ok((await gaps()).length<=110)
    assert.equal(await practical.getAttribute('href'),'#/lab/join')
    await practical.click()
    await lab(p,'join')
    await route(p,'objectives/open','.catchup')
    assert.notEqual(await practical.getAttribute('href'),'#/lab/join')
    await question.click()
    await p.locator('.question-input').waitFor()
    const next=(await state(p)).active
    assert.ok(next.rows.length===5&&next.rows.every(r=>!result.rows.some(x=>x.id===r.id)))
    for(const row of next.rows)await answer(p)
    await link(p,'See tasks still without practice').click()
    await block.waitFor()
    await p.reload()
    await block.waitFor()
    await widthOk(p,'after two catch-up sets')
    const s=await state(p)
    assert.deepEqual(readBackup(pack(s)).state,s)
    assert.ok(!s.active&&!s.done['test/placement'])
    assert.ok(s.done['lab/join'].hits===6)
    assert.equal(s.history[0].hits,5)
    console.log('PASS '+width+'px · 5, 10 and 20 minutes, filtered scope, save and resume, two different sets, one miss, one YAML lab and backup')
    await p.context().close()
    p=null
  }
  env.clean()
} catch(error){
  if(p){
    console.log(p.url(),env.errors.slice(-3))
    await shot(p,'catchup-failure',false).catch(()=>{})
  }
  throw error
} finally {
  await env.close()
}
