// Real learner path, no fixtures. Deliberately miss one question on the
// placement check, solve both siblings, then open a previous answer again.
import assert from 'node:assert/strict'
import {harness,state,answer,button,route,widthOk,shot} from './qa.mjs'
import {forms,questions} from '../src/core/questions.mjs'
import {coaching} from '../src/coach/index.mjs'
import {readBackup,pack} from '../src/core/backup.mjs'
const env=await harness({port:4879})
let p
try {
  for(const [width,height,mobile] of [[1440,870,false],[320,700,true]]) {
    p=await env.tab({width,height,mobile,time:'2026-12-19T10:00:00+02:00'})
    if(mobile){
      await env.open(p,'settings')
      await p.getByLabel('Larger text',{exact:true}).check()
      await route(p,'','.agenda')
    }else await env.open(p)
    await button(p,/Start check/).click()
    for(const id of forms.placement)await answer(p,{right:id!=='p02'})
    const s=await state(p)
    const source=s.records.p02
    assert.equal(source.right,false)
    const tip=p.locator('.repair-target')
    await tip.locator('.origin-question summary').click()
    assert.ok((await tip.innerText()).includes(coaching('p02').concept))
    assert.ok((await tip.locator('.origin-question').innerText()).includes(questions.p02.prompt.split(' ').slice(0,4).join(' ')))
    assert.equal(await tip.locator('.origin-question .pick:disabled').count(),questions.p02.options.length)
    await widthOk(p,'show original decision')
    await shot(p,'transfer-original-'+width,false)
    await tip.getByRole('button',{name:/Try 2 related questions/}).waitFor()
    await route(p,'review','.change-set')
    await p.locator('.change-set summary').click()
    assert.ok((await p.locator('.change-set').innerText()).includes(coaching('p02').concept))
    await widthOk(p,'transfer selection')
    await shot(p,'transfer-choice-'+width,false)
    await button(p,'Try 1 new question').click()
    await p.locator('.question-input').waitFor()
    assert.deepEqual((await state(p)).active.rows.map(r=>r.id),['xr-p02-1'])
    await answer(p,{advance:false})
    await p.getByText('Compare all options',{exact:true}).click()
    await p.locator('.feedback .transfer-card summary').first().click()
    await p.locator('.feedback .transfer-card details summary').click()
    await widthOk(p,'reveal and feedback')
    await shot(p,'transfer-reason-'+width,false)
    await p.reload()
    await p.locator('.feedback').waitFor()
    await button(p,'See results').click()
    await p.locator('.result-lead').waitFor()
    const first=await state(p)
    assert.equal(first.history[0].hits,1)
    assert.deepEqual(first.records.p02,source)
    await route(p,'review','.change-set')
    await button(p,'Try 1 new question').click()
    await p.locator('.question-input').waitFor()
    assert.deepEqual((await state(p)).active.rows.map(r=>r.id),['xr-p02-2'])
    await answer(p)
    const after=await state(p)
    assert.equal(after.history[0].hits,1)
    assert.deepEqual(after.records.p02,source)
    assert.equal(after.history[2].hits,9)
    assert.deepEqual(readBackup(pack(after)).state,after)
    await route(p,'review','.review-lead')
    assert.equal(await p.locator('.change-set').count(),0)
    await p.locator('.review-row').getByRole('button',{name:'Try a related question'}).first().click()
    await p.locator('.question-input').waitFor()
    const follow=(await state(p)).active
    assert.ok(['xr-p02-1','xr-p02-2'].includes(follow.rows[0].id))
    assert.equal(follow.deadline,null)
    console.log(width+'px · changed scenario and debrief, two unseen siblings, graded feedback on reload, original score and due date retained')
    await p.context().close()
    p=null
  }
  env.clean()
} catch(error){
  if(p){
    console.log(p.url(),(await p.locator('body').innerText()).slice(0,500))
    await shot(p,'transfer-error',false).catch(()=>{})
  }
  throw error
} finally {await env.close()}
