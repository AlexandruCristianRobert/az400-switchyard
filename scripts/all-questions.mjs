// UI coverage for all choice types and exhibits. Stages batches in a clean
// browser so every authored question can be exercised with no test-only routes.
// Only here, rehearsal questions are also shown as untimed fixtures. The two
// actual timed-paper flows are exercised separately in endurance.mjs.
import {appendFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {harness,state,answer,button,widthOk,shot,qaDir} from './qa.mjs'
import {keys,questions} from '../src/core/questions.mjs'
import {begin,storageKey} from '../src/core/state.mjs'
import {coaching} from '../src/coach/index.mjs'
import {readBackup,pack} from '../src/core/backup.mjs'
const env=await harness({port:4888})
const mobile=process.env.QA_MOBILE==='1'
const match=process.env.QA_ONLY?new RegExp(process.env.QA_ONLY):null
const pool=keys.filter(q=>!match||match.test(q))
const name='questions-'+(mobile?'mobile':'wide')+(match?'-subset':'')
const p=await env.tab(mobile?{width:320,height:703,mobile:true}:{width:1396,height:900})
p.setDefaultTimeout(18000)
const now=Date.now()
const normal=s=>s.replace(/[\x60\s]/g,'').trim()
let current='start'
let total=0
let wrong=0
let blank=0
let seed=622424
const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
async function log(text){
  const line=new Date().toISOString()+' · '+text
  console.log(line)
  await appendFile(qaDir+'/'+name+'.log',line+'\n')
}
try {
  assert.ok(pool.length)
  await env.open(p,mobile?'settings':'')
  if(mobile)await p.getByLabel('Larger text',{exact:true}).check()
  const date=(await state(p)).profile.since
  await log('Starting '+pool.length+' browser decisions on '+date)
  for(let offset=0;offset<pool.length;offset+=25) {
    const ordered=pool.slice(offset,offset+25)
    const s=begin(await state(p),{ordered,title:'QA batch '+offset},Date.now(),rng)
    await p.evaluate(([storage,value])=>{
      localStorage.setItem(storage,JSON.stringify(value))
      history.replaceState(null,'','#/session')
    },[storageKey,s])
    await p.reload({waitUntil:'domcontentloaded'})
    await p.locator('.question-input').waitFor()
    let hits=0
    for(const [index,id] of ordered.entries()) {
      current=id
      const q=questions[id]
      const right=(total%5)!==(mobile?2:0)
      hits+=Number(right)
      const title=await p.locator('.question-stem').textContent()
      assert.equal(normal(title),normal(q.prompt),id+' wrong prompt')
      await widthOk(p,id+' unanswered')
      await answer(p,{right,confidence:total%3,check:true,advance:false,flag:total%21===2})
      const stored=await state(p)
      const row=stored.active.rows[index]
      assert.equal(row.id,id)
      assert.equal(row.right,right,id+' grade')
      assert.equal(stored.records[id].right,right)
      blank+=Number(row.blank)
      wrong+=Number(!right)
      const feedback=p.locator('.feedback')
      assert.ok(normal(await feedback.textContent()).includes(normal(q.rule)),id+' rule')
      const detail=feedback.locator('.transfer-card')
      await detail.locator('summary').first().click()
      await detail.locator('details summary').click()
      assert.ok(normal(await detail.innerText()).includes(normal(coaching(id).check.answer)),id+' transfer')
      assert.equal(await detail.locator('a').getAttribute('href'),coaching(id).url)
      if(q.form||q.original){
        await feedback.getByText('Compare all options',{exact:true}).click()
        const text=normal(await feedback.innerText())
        for(const opt of q.options)assert.ok(text.includes(normal(opt.feedback)),id+' missing option feedback')
      }
      await widthOk(p,id+' feedback')
      if(total%61===3) {
        await p.reload()
        await p.locator('.feedback').waitFor()
        assert.deepEqual((await state(p)).active.rows[index],row)
      }
      const last=index===ordered.length-1
      await button(p,last?'See results':'Next question').click()
      if(last)await p.locator('.result-lead').waitFor()
      else await p.locator('.q-count strong').filter({hasText:'Question '+(index+2)+' of'}).waitFor()
      total++
    }
    const after=await state(p)
    assert.equal(after.history[0].hits,hits)
    assert.equal(Object.keys(after.records).length,total)
    assert.deepEqual(readBackup(pack(after)).state,after)
    env.clean()
    await log(total+'/'+pool.length+' · answers and explanations checked, batch backup restored')
  }
  assert.equal(blank,0)
  assert.equal(total,pool.length)
  await log('PASS · '+total+' responses including '+wrong+' intentional misses · '+Math.round((Date.now()-now)/1000)+' seconds')
} catch(error) {
  await log('FAILED '+current+' '+String(error.message).slice(0,480)+' '+env.errors.slice(-3).join(', '))
  await shot(p,name+'-error',false).catch(()=>{})
  throw error
} finally {await env.close()}
