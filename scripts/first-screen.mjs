// Compare the first view on a desktop and narrow touch screens, including
// a slow connection. Keep offline installation separate from page transfers.
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {harness,qaDir,widthOk,shot} from './qa.mjs'

const modes=[
  ['desktop',1380,900,1,0,0,1],
  ['phone',390,844,2,70,640000,2],
  ['narrow',320,705,1,150,210000,4],
  ['dense',390,844,3,70,640000,1]
]
const env=await harness({port:4927})
const data=[]
try{
  assert.equal(env.browser.browserType().name(),'chromium','Use Chrome or Edge for this check')
  for(const [name,width,height,density,latency,down,rate] of modes){
    const context=await env.browser.newContext({viewport:{width,height},deviceScaleFactor:density,isMobile:width<500,
      hasTouch:width<500,locale:'en-GB',timezoneId:'Europe/Bucharest',serviceWorkers:'block'})
    const p=await env.tab({context})
    const c=await context.newCDPSession(p)
    await c.send('Network.enable')
    if(latency)await c.send('Network.emulateNetworkConditions',{offline:false,latency,downloadThroughput:down,uploadThroughput:down/2,connectionType:'cellular4g'})
    if(rate>1)await c.send('Emulation.setCPUThrottlingRate',{rate})
    const images=[]
    p.on('response',resp=>{
      const path=new URL(resp.url()).pathname
      if(path.includes('/images/')&&path.endsWith('.webp'))images.push(path)
    })
    await p.addInitScript(()=>{
      window.metrics={lcp:0,shift:0}
      new PerformanceObserver(entries=>{
        for(const e of entries.getEntries())window.metrics.lcp=Math.round(e.startTime)
      }).observe({type:'largest-contentful-paint',buffered:true})
      new PerformanceObserver(entries=>{
        for(const e of entries.getEntries())if(!e.hadRecentInput)window.metrics.shift+=e.value
      }).observe({type:'layout-shift',buffered:true})
    })
    await env.open(p)
    await p.waitForLoadState('load')
    await p.locator('.scenery').evaluate(pic=>pic.decode())
    await p.evaluate(()=>document.fonts.ready)
    await widthOk(p,name)
    await shot(p,'first-screen-'+name,false)
    const result=await p.evaluate(()=>({
      ...window.metrics,chosen:new URL(document.querySelector('.scenery').currentSrc).pathname,
      fonts:[...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family),
      bytes:performance.getEntriesByType('resource').reduce((n,e)=>n+e.encodedBodySize,0),
      modules:performance.getEntriesByType('resource').map(e=>new URL(e.name).pathname.split('/').pop()),
      firstPaint:Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime||0)
    }))
    assert.deepEqual(images,[result.chosen],name+' should load one poster')
    assert.equal(result.chosen.endsWith('-1120.webp'),name==='phone'||name==='narrow')
    assert.ok(result.fonts.includes('Bricolage')&&result.fonts.includes('DM Sans'))
    assert.ok(!result.modules.some(path=>/\.(mp3|mp4|onnx|bin|wasm)$/i.test(path)))
    assert.ok(result.shift<.1,name+' shifted by '+result.shift)
    data.push({name,width,height,density,latency,down,rate,...result})
    console.log(name,result.chosen,Math.round(result.bytes/1024)+' KiB',result.shift.toFixed(4)+' shift',result.lcp+' ms largest paint')
    await writeFile(qaDir+'/first-screen.json',JSON.stringify(data,null,2))
    await context.close()
    env.clean()
  }
}finally{await env.close()}
