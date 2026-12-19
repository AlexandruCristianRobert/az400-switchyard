// Check clean, direct entrances to the published study pages. With QA_SITE set
// this uses only anonymous reads. No GitHub token or browser profile is used.
import {readFile,readdir,stat} from 'node:fs/promises'
import {dirname,resolve,sep} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {harness,state,button,widthOk,shot} from './qa.mjs'

const root=resolve('.')
const app='https://alexandrucristianrobert.github.io/az400-switchyard/'
const dist=resolve(process.env.QA_DIST||'dist')
const local=JSON.parse(await readFile(resolve(dist,'offline.json'),'utf8'))
const digest=bytes=>createHash('sha256').update(bytes).digest('base64')
const docPaths=['README.md',...(await readdir('docs')).filter(name=>name.endsWith('.md')).map(name=>'docs/'+name)]
const samples=new Set(['#/'])
let relative=0
for(const doc of docPaths){
  const md=await readFile(doc,'utf8')
  for(const [,target] of md.matchAll(/\]\(([^)\s]+)\)/g)){
    if(target.startsWith(app+'#/'))samples.add(target.slice(app.length))
    if(/^(https?:|#)/.test(target))continue
    const path=resolve(dirname(doc),decodeURIComponent(target.split('#')[0]))
    assert.ok(path.startsWith(root+sep),doc+' points outside the project')
    assert.ok((await stat(path)).isFile(),doc+' has no file '+target)
    relative++
  }
}
console.log(docPaths.length+' Markdown files · '+relative+' file links checked')
const env=await harness({port:4919})
const time='2026-12-19T07:15:00Z'
let p
try {
  assert.ok(env.url.endsWith('/az400-switchyard/'),'Supply the Pages project root with a trailing slash')
  p=await env.tab()
  const request=async path=>{
    const r=await p.request.get(new URL(path,env.url).href,{timeout:60000})
    assert.equal(r.status(),200,path)
    assert.equal(r.url(),new URL(path,env.url).href)
    return r
  }
  const live=await (await request('offline.json')).json()
  const sw=await request('sw.js')
  assert.match(sw.headers()['content-type'],/javascript/)
  assert.ok((await sw.text()).includes('const shelf='+JSON.stringify(live)+'\n'),'offline worker and asset list disagree')
  assert.deepEqual(live.groups.media,local.groups.media)
  const files=Object.values(live.groups).flatMap(g=>g.files)
  assert.equal(new Set(files.map(x=>x[0])).size,files.length)
  for(const [name,group] of Object.entries(live.groups)){
    assert.equal(group.bytes,group.files.reduce((sum,[,size])=>sum+size,0))
    assert.ok(group.files.every(([file])=>new URL(file,env.url).href.startsWith(env.url)))
    const pinned=group.files.filter(([file])=>file!=='index.html'&&!file.startsWith('assets/'))
    assert.deepEqual(pinned,local.groups[name].files.filter(([file])=>file!=='index.html'&&!file.startsWith('assets/')))
  }
  assert.ok(live.groups.voice.files.some(([file])=>file.endsWith('.wasm')))
  for(const path of ['index.html','site.webmanifest','mark.svg','images/viaduct.webp']){
    const [,size,hash]=files.find(([file])=>file===path)
    const bytes=await (await request(path)).body()
    assert.equal(bytes.length,size,path)
    assert.equal(digest(bytes),hash,path)
  }
  const manifest=await (await request('site.webmanifest')).json()
  for(const prop of ['start_url','scope','id'])assert.equal(new URL(manifest[prop],env.url).href,env.url)
  assert.ok(manifest.icons.every(i=>files.some(([name])=>new URL(i.src,env.url).href===env.url+name)))
  console.log('Release '+live.release+' · '+files.length+' assets · '+(live.release===local.release?'identical local index':'independent bundle, all public source assets match'))
  const external=new Set()
  const recordRequest=req=>{
    if(/^https?:/.test(req.url())&&!req.url().startsWith(env.url))external.add(req.url())
  }
  p.on('request',recordRequest)
  // Measure a real first visit before installing a virtual calendar.
  await env.open(p)
  await p.waitForLoadState('load')
  await p.evaluate(()=>document.fonts.ready)
  const metrics=await p.evaluate(()=>({
    firstPage:performance.getEntriesByType('resource').map(e=>[new URL(e.name).pathname.split('/').pop(),e.encodedBodySize]),
    navigation:performance.getEntriesByType('navigation')[0]?.duration,
  }))
  const first=metrics.firstPage
  assert.ok(first.length>1&&Number.isFinite(metrics.navigation),'Missing navigation timing')
  assert.ok(!first.find(([name])=>/\.(wasm|bin|onnx|mp4|mp3)$/i.test(name)),'Unexpected initial media or voice download')
  console.log('Initial navigation '+Math.round(metrics.navigation)+' ms · '+first.length+' resources (without the optional downloads)')
  // Use a clean study profile with the example date, even after the exam.
  await p.context().close()
  p=await env.tab({time})
  p.on('request',recordRequest)
  for(const sample of samples){
    await p.goto('about:blank')
    await env.open(p,sample.slice(2))
    const title=(await p.locator('main h1').first().innerText()).trim()
    assert.ok(title&& !/unavailable|not found|could not open|page missing|reopen switchyard/i.test(title),sample+' · '+title)
    await widthOk(p,sample)
    if(sample==='#/'){
      await button(p,/Start check/).waitFor()
      assert.equal((await state(p)).profile.goal,'2026-12-31')
      await p.evaluate(()=>document.fonts.ready)
      await shot(p,'release-home',false)
    }
    console.log(sample+' · '+title.replaceAll('\n',' '))
  }
  assert.deepEqual([...external],[])
  env.clean()
  console.log('PASS '+samples.size+' direct links · all automatic page requests stayed under '+env.url)
} catch(e) {
  console.error(p?.url(),env.errors.slice(-3))
  throw e
} finally {
  await env.close()
}
