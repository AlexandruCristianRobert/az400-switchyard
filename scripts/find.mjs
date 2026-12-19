import assert from 'node:assert/strict'
import {harness,state,answer,button,link,route,shot,widthOk} from './qa.mjs'
import {forms} from '../src/core/planner.mjs'
import {pack} from '../src/core/backup.mjs'
const env=await harness({port:4860})
let p
async function scenario(width){
  const time='2026-12-19T07:15:00Z'
  p=await env.tab({width,height:width>500?900:676,time,mobile:width<500})
  await env.open(p)
  if(width<500){
    await route(p,'settings')
    await p.getByLabel('Larger text',{exact:false}).check()
    await route(p,'','[data-task]')
  }
  async function search(word,group=''){
    await button(p,'Search Switchyard').click()
    const input=p.getByLabel('Search activities',{exact:true})
    await input.waitFor()
    if(group)await button(p.locator('dialog'),group).click()
    await input.fill(word)
    await widthOk(p,'Search '+word)
    return input
  }
  const input=await search('OIDC')
  await p.locator('.search-results a').first().waitFor()
  await shot(p,'find-'+width,false)
  await input.press('Enter')
  await p.waitForURL(/term-workload-identity-federation$/)
  const term=p.locator('.term[open]')
  await term.waitFor()
  assert.equal(await term.count(),1)
  await button(term,'Save term').click()
  assert.equal((await state(p)).terms.length,1)
  await button(p,'Browse all 100 terms').click()
  await button(p,'Saved terms').click()
  assert.equal(await p.locator('.term').count(),1)
  await widthOk(p,'term '+width)
  await route(p,'bookmarks')
  await link(p,/Saved glossary terms/).click()
  await p.waitForURL(/terms\/saved$/)
  await p.locator('.term[open]').waitFor()
  await search('3.4-08','Skills')
  await p.locator('.search-results a').first().click()
  await p.waitForURL(/objectives\/3.4-08$/)
  await p.locator('.objective-line details[open]').waitFor()
  await p.waitForFunction(()=>document.activeElement?.matches('.objective-line details[open] summary'))
  await widthOk(p,'objective '+width)
  const query=await search('xyzNothing')
  await p.getByText('No matching results').waitFor()
  await query.fill('yaml')
  await button(p,'Show more results').click()
  await p.waitForFunction(()=>document.activeElement===document.querySelectorAll('.search-results a')[16])
  await query.fill('KQL')
  await query.press('ArrowDown')
  await p.keyboard.press('ArrowDown')
  await p.waitForFunction(()=>document.activeElement===document.querySelectorAll('.search-results a')[1])
  await p.keyboard.press('ArrowUp')
  await p.keyboard.press('ArrowUp')
  assert.equal(await query.evaluate(x=>x===document.activeElement),true)
  await query.press('Escape')
  // Browsers can clear a search input on the first Escape.
  if(await p.locator('dialog[open]').isVisible())await p.keyboard.press('Escape')
  await p.locator('dialog[open]').waitFor({state:'hidden'})
  await search('matrix','Practice')
  const rows=p.locator('.search-results a')
  assert.equal(await rows.count(),3)
  await rows.first().click()
  await p.waitForURL(/practice\/item\/cp-matrix-finish$/)
  await button(p,'Try this question').waitFor()
  await widthOk(p,'question '+width)
  assert.equal((await state(p)).active,null)
  await shot(p,'matrix-'+width)
  await button(p,'Try this question').click()
  await answer(p)
  await route(p,'practice/item/'+forms.a[0],null)
  await p.getByText('This practice item is unavailable',{exact:true}).waitFor()
  const alias=await search('$(Build.BuildId)')
  await alias.press('Enter')
  await p.waitForURL(/term-macro-syntax$/)
  await p.locator('.term[open]').waitFor()
  const s=await state(p)
  pack(s)
  assert.equal(s.history[0].rows.length,1)
  assert.equal(s.history[0].rows[0].id,'cp-matrix-finish')
  assert.equal(Object.keys(s.records).length,1)
  env.clean()
  console.log('PASS '+width+' global search, keyboard navigation, saved terms, objectives, preview, answer and held-out paper protection')
  await p.context().close()
}
try{
  for(const w of [1350,320])await scenario(w)
}catch(e){
  if(p&&!p.isClosed()){
    console.log(p.url(),(await p.locator('dialog[open],main').last().innerText({timeout:2000}).catch(()=>'' )).slice(0,460),env.errors)
    await shot(p,'search-error',false)
  }
  throw e
} finally{await env.close()}
