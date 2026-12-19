// node scripts/upgrade.mjs .tmp/pace7 .tmp/designer
// node scripts/upgrade.mjs [dist]
// node scripts/upgrade.mjs old-build interrupted-build latest-build
// A single build gets an earlier copy in memory with different asset URLs.
// Only this loopback origin and an ephemeral browser profile are used.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {createServer} from 'node:http'
import {extname,join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {chromium} from 'playwright-core'
import {previousKey} from '../src/core/backup.mjs'
import {button,replaceCode,state} from './qa.mjs'

const project=fileURLToPath(new URL('../',import.meta.url))
const app='/az400-switchyard/'
const sibling='/az400-cloudprep/'
const labKey='lab/join'
const ready='.offline-panel .note.good'
const editor='.editor-box .cm-content'
const practice='.page-practice a[href="#/practice/papers"]'
const version=bytes=>createHash('sha256').update(bytes).digest('hex').slice(0,20)
// Rewrite both filenames and their relative imports. Keep the same /assets/
// directory so a worker can limit backwards compatibility to hashed chunks.
const legacy=text=>text.replace(/[\w.-]+-[\w-]{8}\.js\b/g,
  file=>file.slice(0,-11)+version('older-'+file).slice(0,8)+'.js')

async function build(dir,earlier=false) {
  const root=resolve(project,dir)
  const json=await readFile(join(root,'offline.json'),'utf8')
  const manifest=JSON.parse(json)
  const worker=await readFile(join(root,'sw.js'),'utf8')
  assert.ok(worker.includes(json),'The worker and offline manifest must be from the same build.')
  const {core}=manifest.groups
  const files=new Map()
  for(const entry of core.files) {
    const path=entry[0]
    let data=await readFile(join(root,path))
    if(earlier&&(path==='index.html'||path.endsWith('.js'))) {
      entry[0]=legacy(path)
      data=Buffer.from(legacy(data.toString()))
      entry[1]=data.length
      entry[2]=createHash('sha256').update(data).digest('base64')
    }
    if(earlier&&path==='licenses/dependencies.txt'){
      // Same path, length and response URL. Only a digest distinguishes it.
      data[0]^=1
      entry[2]=createHash('sha256').update(data).digest('base64')
    }
    files.set(entry[0],data)
  }
  if(earlier) {
    core.bytes=core.files.reduce((sum,[,size])=>sum+size,0)
    core.version=version(JSON.stringify(core.files))
    manifest.release=version('previous-'+manifest.release)
  }
  const metadata=JSON.stringify(manifest)
  files.set('offline.json',metadata)
  files.set('sw.js',worker.replace(json,()=>metadata))
  const entry=core.files.find(([name])=>/\/index-[\w-]+\.js$/.test(name))[0]
  return {files,entry,core,release:manifest.release}
}

const builds=process.argv.slice(2)
assert.ok(builds.length<=3,'Supply at most three builds in release order.')
const target=builds.at(-1)||process.env.QA_DIST||'dist'
const old=await build(builds[0]||target,builds.length<2)
const next=await build(target)
const interrupted=builds.length===3?await build(builds[1]):next
const sameCore=interrupted.core.version===next.core.version
assert.notEqual(old.entry,next.entry,'Use builds with different entry modules.')
assert.notEqual(old.core.version,next.core.version)
const fault=interrupted.core.files.find(([path])=>/\/Practice-[\w-]+\.js$/.test(path)&&!old.files.has(path))?.[0]
assert.ok(fault,'The test needs a different lazy Practice module in each build.')

// This sibling is entirely synthetic. Its storage key, controller, cache
// and offline probe must all survive a Switchyard worker activation.
const sample=JSON.stringify({name:'Synthetic CloudPrep progress',attempts:7})
const siblingWorker="self.addEventListener('activate',e=>e.waitUntil(clients.claim()));"+
  "self.addEventListener('fetch',e=>{if(e.request.url.endsWith('/probe'))e.respondWith(new Response('sibling'))})"
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json',
  '.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.woff2':'font/woff2',
  '.webp':'image/webp','.png':'image/png','.mp3':'audio/mpeg'}
let live=old,unavailable=''
const hits=[]
const server=createServer((req,res)=>{
  const path=new URL(req.url,'http://127.0.0.1').pathname
  const file=path.slice(app.length)||'index.html'
  res.setHeader('Cache-Control','no-store')
  if(path===sibling||path===sibling+'sw.js') {
    res.setHeader('Content-Type',path===sibling?'text/html':'text/javascript')
    return res.end(path===sibling?'<title>Sibling fixture</title><link rel="icon" href="data:,">':siblingWorker)
  }
  if(!path.startsWith(app)||!live.files.has(file)) return res.writeHead(404).end()
  hits.push(file)
  if(file===unavailable) return res.writeHead(503).end('Interrupted for this test')
  res.setHeader('Content-Type',types[extname(file)]||'application/octet-stream')
  res.end(live.files.get(file))
})
await new Promise((ok,fail)=>server.once('error',fail).listen(0,'127.0.0.1',ok))
const origin='http://127.0.0.1:'+server.address().port
const scope=origin+app
const other=origin+sibling
const siblingCache='switchyard-offline:'+other+':core-unrelated'
const cacheName=b=>'switchyard-offline:'+scope+':core-'+b.core.version
const lessonFiles=b=>b.core.files.map(([file])=>scope+file).sort()
const entry=p=>p.locator('script[type="module"][src]').first().evaluate(s=>s.src)

async function checkSibling(p) {
  const actual=await p.evaluate(async ({key,cache})=>{
    const r=await navigator.serviceWorker.getRegistration()
    const saved=await caches.match('./marker',{cacheName:cache})
    return [localStorage.getItem(key),r?.scope,navigator.serviceWorker.controller?.scriptURL,
      await saved?.text(),await (await fetch('./probe')).text()]
  },{key:previousKey,cache:siblingCache})
  assert.deepEqual(actual,[sample,other,other+'sw.js',sample,'sibling'])
}

async function inventory(p,b) {
  return p.evaluate(async name=>{
    if(!await caches.has(name)) return []
    return (await (await caches.open(name)).keys()).map(r=>r.url).sort()
  },cacheName(b))
}

async function checkWorker(p,b) {
  await p.waitForFunction(()=>navigator.serviceWorker.controller?.state==='activated')
  const active=await p.evaluate(async()=>{
    const r=await navigator.serviceWorker.getRegistration()
    const channel=new MessageChannel()
    const response=new Promise((ok,fail)=>{
      const timer=setTimeout(()=>fail(Error('No worker status received')),15000)
      channel.port1.onmessage=e=>{clearTimeout(timer);channel.port1.close();ok(e.data.state)}
    })
    navigator.serviceWorker.controller.postMessage({type:'STATUS'},[channel.port2])
    return [r.scope,(await response).release]
  })
  assert.deepEqual(active,[scope,b.release])
  assert.deepEqual(await inventory(p,b),lessonFiles(b))
}

async function install(p) {
  return p.evaluate(async()=>{
    const r=await navigator.serviceWorker.getRegistration()
    return new Promise((ok,fail)=>{
      const timer=setTimeout(()=>fail(Error('Worker installation did not reach a terminal state')),90000)
      r.addEventListener('updatefound',()=>{
        const w=r.installing
        const seen=()=>{
          if(['installed','redundant','activated'].includes(w.state)) {
            clearTimeout(timer)
            w.removeEventListener('statechange',seen)
            ok(w.state)
          }
        }
        w.addEventListener('statechange',seen)
        seen()
      },{once:true})
      r.update().catch(fail)
    })
  })
}

async function offlineReload(p,selector) {
  const response=await p.reload({waitUntil:'domcontentloaded'})
  assert.equal(response.fromServiceWorker(),true,'Offline navigation should come from the worker')
  await p.locator(selector).first().waitFor()
  await p.getByText('You’re offline',{exact:true}).waitFor()
  assert.equal(await entry(p),scope+next.entry)
}

const available=(p,file)=>p.evaluate(async path=>{
  try {return (await fetch(path,{cache:'no-store'})).ok} catch {return false}
},scope+file)

let browser
const problems=[]
try {
  browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',headless:true,
    args:['--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']})
  const ctx=await browser.newContext({serviceWorkers:'allow',locale:'en-GB',timezoneId:'Europe/Bucharest',
    viewport:{width:1366,height:900}})
  ctx.setDefaultTimeout(25000)
  await ctx.route(/^https?:\/\//,r=>{
    if(new URL(r.request().url()).origin===origin) return r.continue()
    problems.push('Unexpected request outside the loopback test server')
    return r.abort()
  })
  ctx.on('weberror',e=>problems.push(e.error().message))
  const peer=await ctx.newPage()
  await peer.goto(other)
  await peer.evaluate(async ({key,sample,cache})=>{
    localStorage.setItem(key,sample)
    await (await caches.open(cache)).put('./marker',new Response(sample))
    await navigator.serviceWorker.register('./sw.js')
    await navigator.serviceWorker.ready
  },{key:previousKey,sample,cache:siblingCache})
  await peer.waitForFunction(()=>navigator.serviceWorker.controller?.state==='activated')
  await checkSibling(peer)

  const settings=await ctx.newPage()
  await settings.goto(scope+'#/settings')
  await settings.locator(ready).waitFor({timeout:90000})
  await checkWorker(settings,old)
  const lab=await ctx.newPage()
  await lab.goto(scope+'#/'+labKey)
  await lab.locator(editor).waitFor()
  assert.equal(await entry(lab),scope+old.entry)
  const starter=await lab.locator(editor+' .cm-line').allTextContents()
  const draft='# First attempt\n'+starter.join('\n')
  assert.match(draft,/dependsOn: Fares/)
  await replaceCode(lab,draft)
  await button(lab,'Run 6 tests').click()
  await lab.locator('.lab-result').waitFor()
  assert.equal((await state(lab)).drafts[labKey].attempts,1)
  console.log('Installed',old.release,'with two tabs and an unfinished YAML lab')

  // An old copy can be stale even when the path and byte length match.
  // Damage only this fixture's poster and leave a second poster unchanged.
  const damaged='images/night.webp'
  const prior=new Map(old.core.files.map(([file,,hash])=>[file,hash]))
  // Releases predating the per-tab handoff have no reliable active pointer.
  // These safely download a complete new core instead of guessing its owner.
  const known=await lab.evaluate(async name=>{
    const saved=await caches.match('./.tab-releases',{cacheName:'switchyard-offline:'+new URL('./',document.baseURI).href+':tabs'})
    return !!saved&&(await saved.json()).active===name
  },cacheName(old))
  if(builds.length<2)assert.equal(known,true)
  const changed=target=>target.core.files.filter(([file,,hash])=>!known||file===damaged||prior.get(file)!==hash)
  await lab.evaluate(async ({name,damaged})=>{
    const cache=await caches.open(name)
    const res=await cache.match('./'+damaged)
    const bytes=new Uint8Array(await res.arrayBuffer())
    bytes[bytes.length-1]^=1
    await cache.put('./'+damaged,new Response(bytes,{headers:res.headers}))
  },{name:cacheName(old),damaged})
  hits.length=0

  // Fail one lazy chunk while installing. The old release must keep control
  // until the new core is complete and the learner chooses to switch.
  live=interrupted
  unavailable=fault
  assert.equal(await install(settings),'redundant')
  assert.ok(hits.includes(fault))
  if(sameCore) {
    assert.ok(hits.includes(damaged))
    if(known&&prior.get('images/lake.webp')===next.core.files.find(x=>x[0]==='images/lake.webp')?.[2])assert.ok(!hits.includes('images/lake.webp'))
    assert.deepEqual(hits.filter(x=>next.files.has(x)&&x!=='sw.js').sort(),changed(next).map(x=>x[0]).sort())
  }
  await checkWorker(lab,old)
  assert.deepEqual(await inventory(lab,interrupted),lessonFiles(interrupted).filter(x=>x!==scope+fault))
  assert.equal(await button(settings,'Reload to update').count(),0)
  hits.length=0
  unavailable=''
  live=next
  assert.equal(await install(settings),'installed')
  await button(settings,'Reload to update').waitFor()
  const expected=sameCore?[fault]:changed(next).map(([path])=>path)
  assert.deepEqual(hits.filter(x=>next.files.has(x)&&x!=='sw.js').sort(),expected.sort())
  const bytes=changed(next).reduce((sum,[,n])=>sum+n,0)
  const poster=await settings.evaluate(async ({name,damaged})=>{
    const res=await (await caches.open(name)).match('./'+damaged)
    return btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest('SHA-256',await res.arrayBuffer()))))
  },{name:cacheName(next),damaged})
  assert.equal(poster,next.core.files.find(x=>x[0]===damaged)[2])
  if(known){
    assert.ok(bytes<next.core.bytes)
    console.log('Verified reusable files, fetched the damaged illustration and avoided '+(next.core.bytes-bytes)+' core bytes')
  }else console.log('Verified a complete download for a legacy worker without an active cache pointer')
  await checkWorker(settings,old)
  assert.deepEqual(await inventory(lab,next),lessonFiles(next))
  const pending='# Add the second dependency before packaging\n'+draft
  await replaceCode(lab,pending)
  const saved=(await state(lab)).drafts[labKey]
  assert.equal(saved.text,pending)
  assert.equal(saved.ran,draft)
  console.log('Interrupted install kept the old release. Retry fetched',
    sameCore?fault:'a newer core instead of the partial copy of '+interrupted.release)

  await Promise.all([settings.waitForEvent('domcontentloaded'),button(settings,'Reload to update').click()])
  await settings.locator(ready).waitFor()
  await checkWorker(settings,next)
  await checkWorker(lab,next)
  assert.equal(await entry(settings),scope+next.entry)
  assert.deepEqual((await state(settings)).drafts[labKey],saved)
  await checkSibling(peer)
  console.log('Activated',next.release,'with the draft and sibling intact')

  // The other tab still has an open editor. Visit a page it has never
  // imported, so an obsolete bundle cannot coast on loaded modules.
  await ctx.setOffline(true)
  await offlineReload(settings,ready)
  await lab.getByText('You’re offline',{exact:true}).waitFor()
  await lab.locator(editor).waitFor()
  assert.deepEqual((await state(lab)).drafts[labKey],saved)
  const module=await entry(lab)
  // Only an old document may read the previous release's exact asset URLs.
  assert.equal(await available(settings,old.entry),false,'Fresh tab read an obsolete module')
  assert.equal(await available(lab,old.entry+'?unrelated'),false,'Cache matched a different URL')
  const missing=[]
  const loaded=[]
  lab.on('requestfailed',r=>missing.push(new URL(r.url()).pathname))
  lab.on('response',r=>{if(r.fromServiceWorker()) loaded.push(r.url())})
  await lab.getByRole('link',{name:'Practice',exact:true}).click()
  const recovery=lab.getByRole('heading',{name:'We couldn’t open this page'})
  await lab.locator(practice).or(recovery).first().waitFor()
  if(await recovery.isVisible()) {
    const issue='Second tab could not open Practice offline after activation. Module '+module.slice(scope.length)+
      '. Failed requests '+missing.join(', ')
    problems.push(issue)
    console.error(issue)
  } else {
    assert.ok(loaded.some(url=>/\/Practice-[\w-]+\.js$/.test(url)),'Worker did not supply the lazy chunk')
    console.log('Second tab opened a previously unseen activity offline')
  }
  await offlineReload(lab,practice)
  await lab.evaluate(key=>{location.hash='#/'+key},labKey)
  await lab.locator(editor).waitFor()
  assert.deepEqual((await state(lab)).drafts[labKey],saved)
  assert.equal((await lab.locator(editor+' .cm-line').allTextContents()).join('\n'),pending)
  await replaceCode(lab,pending.replace('dependsOn: Fares','dependsOn: [Fares, Tickets]'))
  await button(lab,'Run 6 tests').click()
  await lab.locator('.lab-solved').waitFor()
  const solved=(await state(lab)).done[labKey]
  assert.equal(solved.hits,6)
  assert.equal(solved.attempts,2)
  await checkSibling(peer)
  console.log('Offline reload restored the untested edit. The second attempt passed all six cases')

  // Evict two files in this isolated context, then interrupt the first
  // repair. Settings must show a retry that fetches only the last file.
  await ctx.setOffline(false)
  const repair=button(settings,'Repair offline lessons')
  const lost=['images/lake.webp','images/viaduct.webp']
  assert.deepEqual(await settings.evaluate(async ({name,lost})=>{
    const cache=await caches.open(name)
    return Promise.all(lost.map(file=>cache.delete('./'+file)))
  },{name:cacheName(next),lost}),[true,true])
  await settings.reload()
  await repair.waitFor()
  unavailable=lost[1]
  await repair.click()
  await settings.locator('.offline-panel').getByText(/Download interrupted/).waitFor()
  assert.deepEqual(await inventory(settings,next),lessonFiles(next).filter(x=>x!==scope+unavailable))
  hits.length=0
  unavailable=''
  await repair.click()
  await settings.locator(ready).waitFor()
  assert.deepEqual(hits.filter(x=>lost.includes(x)),[lost[1]])
  await checkWorker(settings,next)
  await ctx.setOffline(true)
  await offlineReload(lab,'.lab-solved')
  assert.deepEqual((await state(lab)).done[labKey],solved)
  await checkSibling(peer)
  console.log('Retried an interrupted repair. The result and sibling still work offline')
  if(problems.length) throw Error(problems.join('\n'))
  console.log('PASS',old.release,'→',next.release)
} finally {
  await browser?.close()
  server.closeAllConnections()
  server.close()
}
