// A fresh browser profile is created for each run. No stored user data,
// accounts, GitHub access or Azure services are required.
import {chromium,firefox,webkit} from 'playwright-core'
import {preview} from 'vite'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {questions} from '../src/core/questions.mjs'
import {storageKey} from '../src/core/state.mjs'
export const qaDir='.tmp/qa'
export async function harness(opts={}) {
  await mkdir(qaDir,{recursive:true})
  const engine=process.env.QA_BROWSER||'chromium'
  assert.ok(['chromium','firefox','webkit'].includes(engine),'QA_BROWSER must be chromium, firefox or webkit')
  const site=process.env.QA_SITE
  const server=site?null:await preview({base:'/az400-switchyard/',
    build:{outDir:process.env.QA_DIST||'dist'},
    preview:{host:'127.0.0.1',port:opts.port||4820,strictPort:false},logLevel:'error'})
  const url=site||server.resolvedUrls.local[0]
  const browser=await ({chromium,firefox,webkit})[engine].launch({headless:true,
    ...(engine==='chromium'?{channel:process.env.CHROME_CHANNEL||'chrome'}:{})})
  const errors=[]
  async function tab({width=1340,height=900,time=null,context=null,mobile=false,serviceWorkers='block',timezoneId='Europe/Bucharest'}={}) {
    const ctx=context||await browser.newContext({viewport:{width,height},timezoneId,serviceWorkers,
      ...(engine==='firefox'?{}:{isMobile:mobile}),hasTouch:mobile,locale:'en-GB',acceptDownloads:true})
    const page=await ctx.newPage()
    page.setDefaultTimeout(site||engine!=='chromium'?30000:15000)
    if(time) await page.clock.install({time:new Date(time)})
    page.on('pageerror',err=>{errors.push('Page error '+err.stack);console.log(String(err.message))})
    page.on('console',m=>{if(m.type()==='error')errors.push('Console '+m.text().slice(0,200))})
    page.on('response',r=>{if(r.status()>=400) errors.push(r.status()+' '+r.url())})
    return page
  }
  async function open(p,path='',ready='main h1') {
    await p.goto(url+'#/'+path,{waitUntil:'domcontentloaded'})
    if(ready) await p.locator(ready).first().waitFor()
    return p
  }
  function clean() {
    assert.deepEqual(errors,[])
  }
  async function close() {
    await browser.close()
    await server?.close()
  }
  return {tab,open,clean,close,browser,url,errors}
}
export const button=(p,name)=>p.getByRole('button',{name,exact:typeof name==='string'})
export const link=(p,name)=>p.getByRole('link',{name,exact:typeof name==='string'})
export const state=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),storageKey)
export async function route(p,path,selector='main h1') {
  await p.evaluate(path=>{location.hash='#/'+path},path)
  await p.waitForURL(u=>u.hash==='#/'+path)
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
  if(selector) await p.locator(selector).first().waitFor()
}
export async function shot(p,n,fullPage=true) {
  await p.evaluate(()=>document.fonts.ready)
  await p.screenshot({path:qaDir+'/'+n+'.png',fullPage})
}
export async function widthOk(p,which) {
  const size=await p.evaluate(()=>[document.documentElement.clientWidth,document.documentElement.scrollWidth])
  assert.equal(size[0],size[1],which+' horizontal overflow '+size.join('/'))
}
export async function answer(p,{right=true,confidence=2,flag=false,check=true,advance=true}={}) {
  await p.locator('.question-input').waitFor()
  const a=(await state(p)).active
  const row=a.rows[a.index]
  const q=questions[row.id]
  if(row.checked) throw Error('Already checked '+row.id)
  let answer=q.correct.slice()
  if(!right) {
    if(q.kind==='sequence'||q.kind==='match') answer.push(answer.shift())
    else answer[0]=row.order.find(i=>!q.correct.includes(i))
  }
  if(flag!==row.flag) await p.locator('.tools-q .flag').click()
  if(q.kind==='match') {
    for(const [index,n] of answer.entries()) await p.locator('.question-input select').nth(index).selectOption(String(n))
  }else{
    for(const n of answer) await p.locator('.question-input .pick').nth(row.order.indexOf(n)).click()
  }
  if(confidence!==null) await p.locator('.confidence button').nth(confidence).click()
  if(check&&!a.deadline){
    await button(p,'Check answer').click()
    await p.locator('.feedback').waitFor()
  }
  if(advance&&(check||a.deadline)){
    await button(p,a.index===a.rows.length-1?a.deadline?'Review paper':'See results':'Next question').click()
    if(a.index===a.rows.length-1) await p.locator(a.deadline?'.paper-board':'.result-lead').waitFor()
    else await p.locator('.q-count strong').filter({hasText:'Question '+(a.index+2)+' of'}).waitFor()
  }
  return q
}
export async function replaceCode(p,text) {
  const editor=p.locator('.editor-box .cm-content')
  await editor.click()
  await p.keyboard.press('Control+a')
  // Firefox sends Playwright insertText as one artificial IME composition.
  // Exercise the real key path there, replacing automatic indentation.
  if(p.context().browser()?.browserType().name()==='firefox') {
    for(const [i,line] of text.split('\n').entries()){
      if(i){
        await p.keyboard.press('Enter')
        await p.keyboard.press('Shift+Home')
      }
      if(line)await p.keyboard.type(line)
      else await p.keyboard.press('Delete')
    }
  }else await p.keyboard.insertText(text)
  await p.waitForFunction(t=>document.querySelector('.cm-content')?.innerText.trimEnd()===t.trimEnd()||
    [...document.querySelectorAll('.cm-content .cm-line')].map(e=>e.textContent).join('\n').trimEnd()===t.trimEnd(),text,{timeout:3500})
}
