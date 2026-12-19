import {appendFile,writeFile} from 'node:fs/promises'
import {harness,button,link,state,route,shot,widthOk} from './qa.mjs'
import {runTask,verify} from './journey.mjs'
import {practical} from '../src/core/practicals.mjs'
import {catalog} from '../src/core/catalog.mjs'
import activities from '../src/data/activities.json' with {type:'json'}
import {topics} from '../src/core/questions.mjs'
import {workshops} from '../src/author/menu.mjs'
import {designs} from '../src/designer/draft.mjs'
import {library} from '../src/reference/library.mjs'
import {practiceQueue} from '../src/core/practicals.mjs'
import assert from 'node:assert/strict'

const d='2026-12-19'
const env=await harness({port:4823})
const all={
  simulations:['paired','rollout','slot','timing'],
  designer:designs.map(x=>'designer/'+x.id),
  lookup:library.map(x=>'lookup/'+x.id),
  syntax:['jobs','triggers','data','delivery','mix'].map(x=>'syntax/'+x),
  release:['release/refunds','release/exchange'],
  write:workshops.map(x=>'write/'+x.id),
  build:Object.keys(activities.assemble).map(x=>'assemble/'+x),
  brief:Object.keys(activities.brief).map(x=>'brief/'+x),
  peer:Object.keys(activities.peer).map(x=>'peer/'+x),
  compare:Object.keys(activities.compare).map(x=>'compare/'+x),
  story:Object.keys(catalog.stories).map(x=>'incident/'+x),
  lab:Object.keys(catalog.labs).map(x=>'lab/'+x),
  recall:topics.map(x=>'recall/'+x.id)
}
const selected=process.argv.slice(2)
const mobile=process.env.QA_MOBILE==='1'
const full=selected.length===0
const sample=selected[0]==='sample'
const sets=sample?Object.values(all).flatMap(list=>list.slice(0,list.length===4?4:1)):
  full?Object.values(all).flat():selected.flatMap(k=>all[k]||[k])
const log='.tmp/qa/curriculum-'+(mobile?'mobile-':'')+(full?'all':sample?'sample':'part')+'.log'
const record=async msg=>{
  const line=new Date().toISOString()+' · '+msg
  await appendFile(log,line+'\n')
  console.log(line)
}
let p
try {
  p=await env.tab({time:d+'T08:30:00Z',...mobile?{width:390,height:844,mobile:true}:{}})
  await env.open(p)
  await writeFile(log,'')
  await record('Checking '+sets.length+' activities at '+env.url)
  for(const [i,key] of sets.entries()) {
    const [kind,id]=key.split('/')
    const isRecall=kind==='recall'
    const path=isRecall||kind==='syntax'?key:practical(key).url.slice(2)
    try {
      await route(p,path)
      await widthOk(p,key+' before')
      await runTask[kind](p,id)
      const result=await verify(p,isRecall?key+'/'+d:key)
      await record((i+1)+'/'+sets.length+' '+key+' '+result.hits+'/'+result.count)
      env.clean()
      if((i+1)%11===0) {
        await p.reload()
        await p.locator('main .next').first().waitFor()
        await verify(p,isRecall?key+'/'+d:key)
      }
    } catch(e) {
      await record('FAILED '+key+' · '+p.url()+' · '+e.message.slice(0,320))
      await shot(p,'curriculum-failure-'+kind)
      throw e
    }
  }
  assert.equal(practiceQueue(await state(p)).length,0)
  await record('PASS '+sets.length+' activities. All correct, original records back up, no unexpected retries.')
  env.clean()
} finally {
  await env.close()
}
