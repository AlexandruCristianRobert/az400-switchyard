import assert from 'node:assert/strict'
import {appendFile,writeFile} from 'node:fs/promises'
import {harness,button,link,state,route,shot,widthOk} from './qa.mjs'
import {lab,short} from './journey.mjs'

const env=await harness({port:4824})
const log='.tmp/qa/offline.log'
await writeFile(log,'')
const note=async text=>{
  const line=new Date().toISOString()+' · '+text
  console.log(line)
  await appendFile(log,line+'\n')
}
const p=await env.tab({serviceWorkers:'allow',width:1366,height:840})
const ctx=p.context()
const sw=[]
const warnings=[]
const media=process.env.QA_MEDIA!=='0'
p.on('response',r=>{if(r.fromServiceWorker()) sw.push(r.url())})
p.on('console',m=>{if(['warning','error'].includes(m.type()))warnings.push(m.text().slice(0,200))})
p.on('requestfailed',r=>warnings.push('Request failed '+r.url().slice(0,170)+' '+r.failure()?.errorText))
ctx.on('serviceworker',w=>console.log('Worker',w.url()))
await p.addInitScript(()=>{
  // Capture timing events for the audio objects created by the app. No
  // microphone, recording device, profile or sound settings are involved.
  const NativeAudio=window.Audio
  window.played=[]
  window.Audio=class InstrumentedAudio extends NativeAudio {
    constructor(...args) {
      super(...args)
      this.addEventListener('playing',()=>{
        const event={url:this.currentSrc.slice(0,160),duration:this.duration,advanced:false}
        window.played.push(event)
        this.addEventListener('timeupdate',()=>{if(this.currentTime>.1) event.advanced=true})
      })
    }
  }
})
try {
  await note('Beginning at '+env.url)
  await env.open(p,'settings','.offline-panel')
  await p.locator('.offline-panel .note.good').waitFor({timeout:180000})
  await p.waitForFunction(()=>navigator.serviceWorker.controller?.state==='activated')
  const core=await p.evaluate(async()=>{
    const r=await navigator.serviceWorker.getRegistration()
    const base=await caches.keys()
    const name=base.find(n=>n.includes(':core-'))
    const saved=await (await caches.open(name)).keys()
    const manifest=await (await fetch('./offline.json')).json()
    return {scope:r.scope,files:saved.map(x=>x.url),manifest}
  })
  assert.equal(core.scope,env.url)
  assert.ok(core.files.length>60)
  assert.ok(core.files.every(x=>x.startsWith(env.url)))
  assert.equal(core.files.length,core.manifest.groups.core.files.length)
  assert.ok(core.files.every(url=>!/\.(mp4|onnx|wasm|bin)$/.test(url)))
  await note('Core ready · '+core.files.length+' local files, scope '+core.scope)
  // Model eviction in this QA profile only. A complete reinstall of the
  // worker is not needed to recover an individual missing lesson or chunk.
  const before=await state(p)
  await p.evaluate(async()=>{
    const name=(await caches.keys()).find(n=>n.includes(':core-'))
    const cache=await caches.open(name)
    const files=await cache.keys()
    const missing=files.find(x=>x.url.endsWith('/images/lake.webp'))
    if(!missing||!await cache.delete(missing))throw Error('Missing test artwork')
  })
  await p.reload()
  await button(p,'Repair offline lessons').click()
  await p.locator('.offline-panel .note.good').waitFor({timeout:60000})
  const repaired=await p.evaluate(async()=>{
    const name=(await caches.keys()).find(n=>n.includes(':core-'))
    return (await (await caches.open(name)).keys()).map(x=>x.url)
  })
  assert.deepEqual(repaired.sort(),core.files.sort())
  assert.deepEqual(await state(p),before)
  await note('Restored a missing offline file through Settings with progress intact')
  if(media) {
    for(const name of ['media','voice']) {
      const area=p.locator('[data-pack="'+name+'"]')
      const b=area.getByRole('button',{name:name==='media'?'Save recordings':'Save voice'})
      await b.click()
      await area.getByText(/^Saved · /).waitFor({timeout:500000})
      await note(name+' saved, '+core.manifest.groups[name].bytes+' bytes')
    }
    await shot(p,'offline-packs')
  }
  await ctx.setOffline(true)
  await p.reload({waitUntil:'domcontentloaded'})
  await p.locator('.offline-panel .note.good').waitFor()
  await p.getByText('You’re offline',{exact:true}).waitFor()
  await route(p,'lab/join','.editor-box')
  await lab(p,'join')
  await route(p,'brief/3.2-04','.short-start')
  await short(p,'3.2-04')
  await p.reload()
  await p.locator('.brief-feedback .next').waitFor()
  assert.equal((await state(p)).done['lab/join'].hits,6)
  assert.equal((await state(p)).done['brief/3.2-04'].hits,2)
  await note('Offline refresh, editor tests, lesson, answer retention and a second refresh passed')
  await route(p,'paper/b')
  await button(p,'Start timed paper').click()
  await p.locator('.countdown').waitFor()
  await p.locator('.question-input .pick').first().click()
  await p.reload()
  await p.locator('.countdown').waitFor()
  assert.equal((await state(p)).active.rows[0].answer.length,1)
  await note('Offline rehearsal start and reload retained a real answer')
  if(media) {
    const slices=await p.evaluate(async()=>{
      const res=await fetch('./media/lead-cycle.mp4',{headers:{Range:'bytes=0-63'}})
      const part=await res.arrayBuffer()
      const a=await fetch('./audio/3.4-0-prompt.mp3',{headers:{Range:'bytes=-10'}})
      return [res.status,res.headers.get('Content-Range'),part.byteLength,a.status,(await a.arrayBuffer()).byteLength]
    })
    assert.deepEqual([slices[0],slices[2],slices[3],slices[4]],[206,64,206,10])
    assert.match(slices[1],/^bytes 0-63\//)
    await route(p,'video/lead-cycle','video')
    await p.locator('video').evaluate(async v=>{v.muted=true;await v.play();v.currentTime=41})
    await p.waitForFunction(()=>document.querySelector('video')?.currentTime>41.15)
    await p.locator('video').evaluate(v=>v.pause())
    await route(p,'recall/3.4','.recall-pane')
    await button(p,'Listen to prompt').click()
    await p.waitForFunction(()=>window.played.some(e=>e.url.includes('.mp3')&&e.duration>.1&&e.advanced))
    await note('Offline byte ranges, MP4 seek and audio card playback verified')
    await route(p,'session','.question-input')
    await button(p,'Read aloud').click()
    await button(p,'Load voice and play').click()
    await p.locator('.speech').getByRole('button',{name:'Pause audio'}).click()
    await p.getByText('Audio paused',{exact:true}).waitFor()
    await p.locator('.speech').getByRole('button',{name:'Resume audio'}).click()
    await p.waitForFunction(()=>window.played.some(e=>e.url.startsWith('blob:')&&e.duration>.1&&e.advanced),undefined,{timeout:210000})
    const events=await p.evaluate(()=>window.played)
    await note('Real speech model produced and played '+events.find(x=>x.url.startsWith('blob:')).duration.toFixed(2)+'s of audio with the network disabled')
    await p.locator('.speech').getByRole('button',{name:'Stop audio'}).click()
    await button(p,'Read aloud').waitFor()
    await route(p,'settings','.offline-panel .note.good')
    for(const name of ['media','voice']) {
      await p.locator('[data-pack="'+name+'"]').getByRole('button',{name:'Remove files'}).click()
      await p.locator('dialog').getByRole('button',{name:'Remove files'}).click()
      await p.locator('[data-pack="'+name+'"]').getByText(/^Save /).waitFor()
    }
    assert.equal((await state(p)).active.rows[0].answer.length,1)
    assert.equal((await state(p)).done['lab/join'].hits,6)
    await note('Removed both optional packs without touching active work')
  }
  assert.ok(sw.some(x=>x.startsWith(env.url+'assets/')))
  await widthOk(p,'offline')
  env.clean()
  await note('PASS '+core.manifest.release+' · '+sw.length+' responses from the service worker')
} catch(error) {
  console.error(error.message.slice(0,550),'at',p.url(),warnings.slice(-6),env.errors.slice(-3))
  console.error(await p.locator('body').innerText().then(x=>x.slice(0,1300)).catch(()=>null))
  await shot(p,'offline-failure').catch(()=>{})
  throw error
} finally {await env.close()}
