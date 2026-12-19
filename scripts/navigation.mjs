// Check navigation during startup on a small touch viewport. Avoid waiting
// for React to become idle before following a study-plan link.
import assert from 'node:assert/strict'
import {harness,route,link,widthOk} from './qa.mjs'
const env=await harness({port:4925})
const runs=Number(process.env.QA_ROUNDS||12)
try{
  const p=await env.tab({width:320,height:690,mobile:true,time:'2026-12-30T10:30:00+02:00'})
  await env.open(p,'settings','.backups')
  await p.getByRole('checkbox',{name:'Larger text'}).check()
  const fails=[]
  for(let i=0;i<runs;i++){
    if(i%3===0){
      await p.goto('about:blank')
      await p.goto(env.url+'#/route',{waitUntil:i%2?'domcontentloaded':'load'})
    }else{
      await link(p,'By day').click()
      await p.locator('.landscape').waitFor()
      await p.reload({waitUntil:i%2?'domcontentloaded':'load'})
    }
    try{
      await route(p,'route/skills/3.4',null)
      await p.locator('.skill-main').waitFor({timeout:4000})
      await widthOk(p,'Plan by skill')
      await link(p,'By day').click()
      await p.locator('.landscape').waitFor()
      await p.goBack()
      await p.locator('.skill-main').waitFor({timeout:4000})
      assert.equal(new URL(p.url()).hash,'#/route/skills/3.4')
    }catch(error){
      fails.push({round:i+1,hash:new URL(p.url()).hash,title:await p.title(),
        tabs:await p.locator('a[aria-current="page"]').allTextContents(),issue:error.message.split('\n')[0]})
      await env.open(p,'route/skills/3.4','.skill-main')
      if(fails.length>=3)break
    }
  }
  assert.deepEqual(fails,[])
  env.clean()
  console.log('PASS '+runs+' immediate plan links, tab changes and browser history returns')
}finally{await env.close()}
