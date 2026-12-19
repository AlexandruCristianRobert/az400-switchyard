// Verify the condensed sheet via both download and the browser print layout.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {harness,button,link,state,route,shot,widthOk} from './qa.mjs'
import {initial,ready,mark,saveNote,storageKey} from '../src/core/state.mjs'
import {recordAttempt} from '../src/core/memory.mjs'
import {recap,plainReview} from '../src/review/recap.mjs'
import {coaching} from '../src/coach/index.mjs'
import {questions} from '../src/core/questions.mjs'
import {catalog} from '../src/core/catalog.mjs'
import {simulate} from './schedule.mjs'
const env=await harness({port:4879})
let p
const day='2026-12-29'
const time=day+'T17:00:00+02:00'
const {s}=simulate({from:'2026-12-19',errors:5,checkBackup:false})
const reload=async(data,selector)=>{
  await p.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify(s)),[storageKey,data])
  await p.reload()
  await p.locator(selector).first().waitFor()
}
async function pdf(name){
  const pdf=await p.pdf({format:'A4',margin:{top:'14mm',bottom:'14mm',left:'15mm',right:'15mm'},path:'.tmp/qa/'+name+'.pdf'})
  const count=pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)?.length
  assert.equal(count,1,name+' does not fit on a single sheet')
}
try{
  for(const mobile of [false,true]){
    const width=mobile?320:1360
    p=await env.tab({width,height:mobile?695:950,time,mobile})
    await env.open(p,'recap','main .empty')
    const seed=saveNote({...s,profile:{...s.profile,large:mobile}},'p01','PRIVATE-DATA')
    await reload(seed,'.recap-flip')
    const report=recap(seed,'',day)
    await widthOk(p,'recap first')
    await shot(p,'recap-'+width,false)
    const [download]=await Promise.all([p.waitForEvent('download'),button(p,'Save text').click()])
    const copy=await readFile(await download.path(),'utf8')
    assert.equal(copy,plainReview(report))
    assert.ok(!copy.includes('PRIVATE-DATA'))
    const selector=p.locator('.recap-select select')
    await selector.selectOption('2026-12-19')
    await p.waitForURL(/#\/recap\/2026-12-19$/)
    await p.locator('.recap-flip').waitFor()
    const before=await state(p)
    const active=recap(before,'2026-12-19',day)
    for(const [i,c] of active.cards.entries()){
      assert.equal((await p.locator('.recap-anchor').textContent()).replace(/\x60/g,''),c.prompt.replace(/\x60/g,''))
      await p.locator('.recap-flip textarea').first().fill('My answer '+i)
      await button(p,'Check my reasoning').click()
      await p.getByText('My answer '+i,{exact:true}).waitFor()
      if(i===0&&c.id){
        await p.locator('.recap-answer .rule summary').click()
        await p.locator('.recap-answer textarea').fill('My own rule')
        await button(p,'Save rule').click()
        assert.equal((await state(p)).notes[c.id],'My own rule')
      }
      await widthOk(p,'reveal '+i)
      await button(p,i===1?'Revisit this':'I explained it').click()
    }
    await button(p,'Repeat these prompts').click()
    await p.getByText('Second try 1 of 1').waitFor()
    await button(p,'Check my reasoning').click()
    await button(p,'I explained it').click()
    await p.getByText('You could explain every decision').waitFor()
    const after=await state(p)
    for(const key of ['records','done','history','oral','plans'])assert.deepEqual(after[key],before[key])
    await widthOk(p,'complete')
    await route(p,'review','.review-lead')
    await link(p,/Personal recap/).click()
    await p.locator('.recap-flip').waitFor()
    if(!mobile){
      await pdf('recap-normal')
      let long=ready(initial(day),day)
      const length=id=>{
        const c=coaching(id)
        return c.concept.length+c.check.prompt.length+c.check.answer.length
      }
      const longest=Object.keys(questions).sort((a,b)=>length(b)-length(a)).slice(0,5)
      for(const id of longest)long.records[id]=recordAttempt(null,{right:false,confidence:2},day)
      const incidents=Object.values(catalog.stories)
      const cases=incidents.sort((a,b)=>b.recall.prompt.length+b.recall.model.length-a.recall.prompt.length-a.recall.model.length)
      for(const [label,sample] of [['long',long],['stories',cases.slice(0,5).reduce((prior,c)=>mark(prior,'incident/'+c.id,{hits:1,count:3},day),ready(initial(day),day))]]){
        sample.profile.large=true
        await reload(sample,'.recap-flip')
        await p.evaluate(()=>document.fonts.ready)
        await pdf('recap-'+label)
      }
    }
    await p.context().close()
    console.log('PASS',width,'recap, score integrity, retry, date and text',mobile?'':'plus three A4 print layouts')
    env.clean()
  }
} catch(e) {
  if(p&&!p.isClosed())await shot(p,'recap-failure',false)
  throw e
} finally {
  await env.close()
}
