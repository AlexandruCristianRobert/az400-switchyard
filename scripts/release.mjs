// Check the branching experience through the same buttons a learner uses.
import assert from 'node:assert/strict'
import {harness,button,state,route,shot,widthOk} from './qa.mjs'
import {simulate,missions} from '../src/release/index.mjs'
import {alternate} from '../src/release/progress.mjs'
import {pack,readBackup} from '../src/core/backup.mjs'
import {storageKey} from '../src/core/state.mjs'
import {release} from './journey.mjs'

const env=await harness({port:4877})
const time='2026-12-19T13:00:00+02:00'
const check=s=>assert.deepEqual(readBackup(pack(s)).state,s)
let p
try {
  for(const mobile of [false,true]) {
    const width=mobile?320:1460
    p=await env.tab({width,height:mobile?685:970,mobile,time})
    await env.open(p,'labs/interactive','.room-card')
    if(mobile){
      await p.evaluate(k=>{
        const s=JSON.parse(localStorage.getItem(k))
        s.profile.large=true
        localStorage.setItem(k,JSON.stringify(s))
      },storageKey)
      await p.reload()
      await p.locator('.room-card').first().waitFor()
    }
    await widthOk(p,'mission menu')
    for(const {id} of missions){
      const picks=[]
      const key='release/'+id
      await route(p,'labs/interactive','.room-list')
      await p.locator('.room-list a[href="#/'+key+'"]').click()
      for(let i=0;i<7;i++){
        const {step}=simulate(id,picks)
        await p.locator('.release-choices').waitFor()
        const send=button(p,'Send for review')
        assert.equal(await send.isDisabled(),true)
        const miss=mobile?i<5:i===2||i===6
        const n=step.options.findIndex(x=>miss?x.id!==step.correct:x.id===step.correct)
        await p.locator('.release-choices .pick').nth(n).click()
        await widthOk(p,key+' decision '+step.id)
        if(i===1||i===5){
          await p.reload()
          await p.locator('.release-choices').waitFor()
          assert.equal(await p.locator('.release-choices .pick').nth(n).getAttribute('aria-pressed'),'true')
          if(id==='refunds')await shot(p,'dispatch-'+width+'-'+step.id)
        }
        check(await state(p))
        await send.click()
        picks.push(step.options[n].id)
        const run=simulate(id,picks)
        if(i===4||i===6)await p.reload()
        await p.locator('.release-response').waitFor()
        await p.locator('.release-response .note.'+(miss?'hint':'good')).waitFor()
        assert.ok((await p.locator('.release-response').textContent()).includes(run.history.at(-1).feedback))
        assert.ok((await p.locator('.release-board').textContent()).includes(run.board.clock))
        assert.equal((await state(p)).done[key],undefined)
        await widthOk(p,key+' review '+step.id)
        await p.locator('.release-continue').click()
      }
      const run=simulate(id,picks)
      await p.locator('.release-summary').waitFor()
      assert.equal((await state(p)).done[key].hits,run.hits)
      assert.equal(run.board.traffic,mobile?10:id==='refunds'?0:25)
      await p.locator('.release-summary>section:first-child>div textarea').first().fill('Test the candidate before changing the traffic split.')
      await p.reload()
      await button(p,'Compare my reasoning').click()
      await p.getByText(run.summary.answer,{exact:false}).first().waitFor()
      const saved=await state(p)
      check(saved)
      assert.ok(saved.drafts[key].reveal)
      for(const [mode,label] of [['best','No corrections'],['delay','Extra reviews'],['mine','My decisions']]){
        await button(p,label).click()
        const trial=alternate(id,picks,{},mode)
        const after=p.locator('.r-receipt').last()
        assert.equal(await after.locator('h3').textContent(),trial.run.summary.title)
        const step=p.locator('.r-select select').first(),choice=p.locator('.r-select select').last()
        for(const i of [1,4,5,6]){
          await step.selectOption(String(i))
          const selected=trial.run.history[i].step.options.find(x=>x.id!==trial.path[i]).id
          await choice.selectOption(selected)
          const edit=alternate(id,picks,{[i]:selected},mode)
          assert.equal(await after.locator('h3').textContent(),edit.run.summary.title)
          await widthOk(p,key+' experiment '+mode+' '+i)
          await button(p,'Undo edits').click()
        }
      }
      assert.deepEqual(await state(p),saved)
      const detail=p.locator('.release-summary .release-past>details').nth(1)
      await detail.locator('summary').first().click()
      await detail.getByText('Inspect the evidence again').click()
      await detail.locator('.release-evidence').waitFor()
      await widthOk(p,key+' inspect past')
      if(id==='refunds'){
        await p.locator('.release-alt').scrollIntoViewIfNeeded()
        await shot(p,'dispatch-outcome-'+width,false)
      }
      await button(p,'Repeat this release').click()
      await button(p.locator('dialog'),'Start again').click()
      await release(p,id)
      const retried=await state(p)
      assert.equal(retried.done[key].firstHits,run.hits)
      assert.equal(retried.done[key].hits,7)
      assert.equal(retried.redo[key],undefined)
      check(retried)
      console.log(width,id,'PASS',run.hits,'of 7 then 7 of 7, traffic',run.board.traffic+'%, all 3 experiments and 12 individual edits kept the original score')
    }
    await p.context().close()
    env.clean()
  }
} catch(e) {
  if(p&&!p.isClosed())await shot(p,'dispatch-failure',false)
  throw e
} finally {
  await env.close()
}
