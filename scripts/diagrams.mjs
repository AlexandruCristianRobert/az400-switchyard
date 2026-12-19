// Exercise every worked outcome through the rendered controls, then open
// the lesson again mid-answer and after grading to catch state loss.
import assert from 'node:assert/strict'
import {appendFile,writeFile} from 'node:fs/promises'
import {harness,qaDir,widthOk,button,route,shot,state} from './qa.mjs'
import {shorts} from '../src/learn/objectives.mjs'
import {worked,readScene,combinations} from '../src/diagrams/examples.mjs'
const env=await harness({port:4829})
const output=qaDir+'/examples.log'
await writeFile(output,'')
async function log(s){console.log(s);await appendFile(output,new Date().toISOString()+' · '+s+'\n')}
let p
try {
  for(const [w,h,large] of [[320,640,true],[1366,800,false]]){
    p=await env.tab({width:w,height:h,mobile:large})
    await env.open(p,'settings')
    if(large) await p.getByLabel('Larger text',{exact:true}).check()
    let count=0
    for(const s of shorts){
      const scene=worked(s.id)
      await route(p,'brief/'+s.id,'.worked')
      const board=p.locator('.worked')
      await p.waitForFunction(t=>document.querySelector('.short-title h1')?.innerText===t,s.title)
      const parts=board.locator('fieldset')
      for(const row of combinations(scene)){
        const result=readScene(scene,row)
        for(const [i,n] of row.entries()) {
          const option=parts.nth(i).locator('button').nth(n)
          if(await option.getAttribute('aria-pressed')!=='true') await option.click()
          assert.equal(await option.getAttribute('aria-pressed'),'true')
        }
        assert.equal(await board.locator('.worked-result').textContent(),result.consequence,s.id+' '+row.join(','))
        assert.ok((await board.locator('.worked-chart').innerText()).trim().length>4)
        const spill=await board.evaluate(n=>[...n.querySelectorAll('button,dt,dd,td,th,span,p,h3')].filter(e=>
          e.clientWidth>1&&!e.closest('.sr-only')&&e.scrollWidth-e.clientWidth>3).map(e=>[e.tagName,e.textContent,e.clientWidth,e.scrollWidth]))
        assert.deepEqual(spill,[],s.id+' · '+w+'px')
        await widthOk(p,s.id+' '+row)
        ++count
      }
      if(!(count%20)) await log(w+'px · '+count+' examples · '+s.id)
    }
    await log(w+'px · '+count+' input combinations across all 54 lessons')
    const x=shorts.find(s=>s.id==='3.2-04')
    const shortKey='brief/'+x.id
    assert.ok(!(await state(p)).done[shortKey])
    await route(p,shortKey,'.worked')
    await button(p,'Try a new scenario').click()
    const field=i=>p.locator('.short-task fieldset').nth(i).locator('.pick').nth(x.fields[i].correct)
    await field(0).click()
    await button(p,'See the example again').click()
    await button(p,'1 min').click()
    assert.match(await p.locator('.batch-finish').innerText(),/10 min/)
    await button(p,'Back to decisions').click()
    assert.equal(await field(0).getAttribute('aria-pressed'),'true')
    await field(1).click()
    await button(p,'Check decisions').click()
    await p.locator('.brief-feedback').waitFor()
    const grade=(await state(p)).done[shortKey]
    assert.equal(grade.hits,2)
    assert.equal(grade.assisted,true)
    await button(p,'Explore the example again').click()
    await button(p,'1 agent').click()
    assert.match(await p.locator('.batch-finish').innerText(),/20 min/)
    await button(p,'Back to results').click()
    await p.reload()
    await p.locator('.brief-feedback').waitFor()
    assert.deepEqual((await state(p)).done[shortKey],grade)
    await log(w+'px · examples keep in-progress answers and assisted grade after refresh')
    await p.context().close()
    p=null
  }
  env.clean()
  await log('PASS')
} catch(error) {
  if(p) await shot(p,'example-failure').catch(()=>{})
  console.log(p?.url(),env.errors.slice(-3))
  throw error
} finally {await env.close()}
