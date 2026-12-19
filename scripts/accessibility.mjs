// Run after a production build. Uses fresh Chrome profiles and the local QA
// harness. No personal data, sign-ins, or generated reports are committed.
// QA_DIST overrides dist. QA_SIZES and QA_PHASES accept comma-separated names.
// Example PowerShell: $env:QA_SIZES='desktop,larger'; node scripts/accessibility.mjs
// QA_ROUTES is an optional regexp for a page path, flow group or sample name.
// QA_TAG gives each rerun a subfolder. QA_SHOTS=1 captures every layout.
// Zoom sizes mimic CSS viewport reflow for a 1280×720 window. The optional
// "controls" phase measures actual border and focus changes in three layouts.
import {mkdir,writeFile,appendFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {harness,button,link,state,answer} from './qa.mjs'

const versions={
  desktop:[1380,900],
  phone:[390,844],
  narrow:[320,640],
  larger:[320,640,true],
  zoom200:[640,360],
  zoom400:[320,180],
  tablet:[935,720,true],
  split:[601,850,true],
  compact:[805,800,true],
  portrait:[768,1024],
  midsize:[1024,768,true],
  laptop:[1240,780,true],
  wide:[1600,920]
}
const views=(process.env.QA_SIZES||'desktop,phone,narrow,larger,zoom200,zoom400,tablet').split(',')
const phases=(process.env.QA_PHASES||'pages,flows,keyboard,contrast').split(',')
const tag=(process.env.QA_TAG||'').replace(/[^a-z0-9_-]/gi,'-')
const dir='.tmp/a11y'+(tag?'/'+tag:'')
const when='2026-12-19T10:00:00+02:00'
const shots=process.env.QA_SHOTS==='1'
const axepath=createRequire(import.meta.url).resolve('axe-core/axe.min.js')
const useAxe=process.env.QA_AXE!=='0'
const sections=[
  '','route','route/skills','route/skills/5.2','day/2026-12-21','day/2026-12-27','day/2026-12-30',
  'learn','learn/audio','learn/cases','learn/watch','video/lead-cycle','learn/terms','objectives','objectives/open','briefs','brief/3.2-04',
  'guide/3.4','recall/3.4','recall/3.4/listen','investigate/3.4',
  'labs','labs/interactive','labs/build','labs/compare','lab/join','lab/gh-oidc',
  'labs/syntax','syntax/jobs','syntax/see/consume','labs/write','write/rolling','release/refunds','release/exchange',
  'designer/join','designer/parallel','designer/capacity','designer/cleanup','designer/create','designer/free',
  'practice/reference','practice/reference/stage-verdict','practice/reference/audit-cache',
  'learn/terms/term-dependson','practice/item/cp-matrix-finish','objectives/3.4-08','recap',
  'build/jobs','compare/condition','trace','timing','slot','slot/experiment','rollout',
  'practice','practice/cases','practice/papers','practice/rehearsals','paper/a','review','review/peer','review/peer/peer-3.4-a',
  'bookmarks','notes','history','history/activities','progress','settings'
]
function ready(path) {
  if(path==='learn/watch') return '.clip-grid'
  if(path.startsWith('learn/terms')) return '.glossary'
  if(path==='labs/syntax')return '.dialect-lead'
  if(path==='labs/write')return '.write-lead'
  if(path==='practice/reference')return '.lookup-banner'
  if(path==='recap')return 'main h1'
  if(path.startsWith('lab/')) return '.cm-content'
  if(path==='progress') return '.progress-overview'
  return 'main h1'
}
const safe=name=>name.replace(/[^\w.-]/g,'-')||'today'
const pause=async p=>p.evaluate(async()=>{
  await document.fonts.ready
  await Promise.all([...document.querySelectorAll('img:not([loading="lazy"])')].map(img=>img.decode().catch(()=>{})))
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
})
const enabled=value=>!process.env.QA_ROUTES||new RegExp(process.env.QA_ROUTES).test(value)
const cutoff=100
async function audit(p) {
  if(!useAxe) return []
  if(!await p.evaluate(()=>!!window.axe)) await p.addScriptTag({path:axepath})
  return p.evaluate(async()=>{
    const result=await window.axe.run({
      runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa','best-practice']},
      resultTypes:['violations']
    })
    return result.violations.map(v=>({
      rule:v.id,impact:v.impact,description:v.help,count:v.nodes.length,
      examples:v.nodes.slice(0,5).map(n=>({target:n.target.join(' '),detail:n.failureSummary}))
    }))
  })
}
async function dimensions(p) {
  return p.evaluate(()=>{
    const shown=el=>!el.closest('details:not([open])>:not(summary)')&&el.checkVisibility({visibilityProperty:true})&&el.getBoundingClientRect().width>0
    const name=el=>[el.tagName.toLowerCase(),el.classList[0],el.closest('article,header,section')?.classList[0]]
      .filter(Boolean).join('.')
    const visibleArea=el=>{
      const r=el.getBoundingClientRect()
      return {x:Math.round(r.x),width:Math.round(r.width),height:Math.round(r.height)}
    }
    const root=document.documentElement
    const offscreen=[],clipped=[],scrolls=[],small=[]
    for(const el of document.querySelectorAll('header *,main *,dialog[open] *')) {
      if(!shown(el)||el.closest('.sr-only,svg')) continue
      const style=getComputedStyle(el)
      const box=el.getBoundingClientRect()
      if(box.left<-.9||box.right>root.clientWidth+.9) {
        let hidden=false
        for(let x=el.parentElement;x&&x!==document.body;x=x.parentElement) {
          if(['auto','scroll','hidden','clip'].includes(getComputedStyle(x).overflowX)&&x.scrollWidth>x.clientWidth+1){hidden=true;break}
        }
        if(!hidden) offscreen.push({node:name(el),...visibleArea(el)})
      }
      if(el.clientWidth>0&&el.clientWidth+3<el.scrollWidth) {
        if(['hidden','clip'].includes(style.overflowX)&&!el.closest('.cm-editor')&&!['INPUT','TEXTAREA'].includes(el.tagName))
          clipped.push({node:name(el),visible:el.clientWidth,content:el.scrollWidth})
        if(['auto','scroll'].includes(style.overflowX)) scrolls.push({node:name(el),visible:el.clientWidth,content:el.scrollWidth})
      }
      if(el.matches('a,button,summary,input,select')&&Math.min(box.width,box.height)<23.9&&!el.closest('label'))
        small.push({node:name(el),...visibleArea(el)})
    }
    const crop=rows=>rows.slice(0,8)
    return {viewport:root.clientWidth,page:root.scrollWidth,overflow:root.scrollWidth-root.clientWidth,
      h1:document.querySelectorAll('main h1').length,offscreen:crop(offscreen),clipped:crop(clipped),
      scrolls:crop(scrolls),small:crop(small)}
  })
}

async function inspect(p,name,log) {
  await pause(p)
  const layout=await dimensions(p)
  const rules=await audit(p)
  await log({name,...layout,rules})
  if(shots||(layout.overflow>1||rules.some(r=>r.impact==='critical'))) {
    await p.screenshot({path:dir+'/'+log.view+'-'+log.phase+'-'+safe(name)+'.png',animations:'disabled'})
  }
  // Serialize scans and yield between them to avoid busy-looping in Chrome.
  await p.waitForTimeout(cutoff)
}

async function open(env,p,name='') {
  await env.open(p,name,ready(name))
  await pause(p)
}
async function pages(env,p,log) {
  for(const path of sections) {
    if(!enabled(path)) continue
    const name=path||'today'
    await open(env,p,path)
    await inspect(p,name,log)
  }
}

async function keyboard(env,p,log) {
  const wait=async()=>p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
  const focus=()=>p.evaluate(()=>{
    const el=document.activeElement,rect=el.getBoundingClientRect()
    const midX=Math.min(innerWidth-1,Math.max(1,rect.x+rect.width/2))
    const y0=Math.max(0,rect.top),y1=Math.min(innerHeight,rect.bottom)
    const visible=y0<y1&&el.contains(document.elementFromPoint(midX,(y0+y1)/2))
    return {element:el.tagName,cls:el.classList[0],id:el.id,label:(el.getAttribute('aria-label')||el.innerText||'').trim().slice(0,45),
      top:Math.round(rect.top),bottom:Math.round(rect.bottom),visible,dialog:!!el.closest('dialog[open]')}
  })
  async function expect(name,test,message,includeVisibility=true) {
    await wait()
    const active=await focus()
    const problem=!test(active)?message:includeVisibility&&!active.visible?'focused control is obscured':''
    await log({name,active,problem})
    if(problem) await p.screenshot({path:dir+'/'+log.view+'-key-'+safe(name)+'.png'})
  }
  async function keys(...sequence) {
    for(const key of sequence) await p.keyboard.press(key)
    await wait()
  }
  async function dialog(name,opener,expectSearch=false) {
    await opener.focus()
    await keys('Enter')
    await p.locator(expectSearch?'dialog[open] input[type=search]':'dialog[open]').waitFor()
    await expect(name+'-focus',a=>a.dialog&&(!expectSearch||a.element==='INPUT'),'focus did not enter the expected dialog field')
    for(let i=0;i<5;i++) {
      await keys('Tab')
      const a=await focus()
      if(a.element!=='BODY'&&!a.dialog) {
        await log({name:name+'-trap',active:a,problem:'dialog focus escaped into page controls'})
        break
      }
    }
    await keys('Escape')
    await p.locator('dialog[open]').waitFor({state:'hidden'})
    const restored=await opener.evaluate(el=>document.activeElement===el)
    await expect(name+'-restore',()=>restored,'close failed to restore focus')
  }
  await open(env,p,'')
  await p.reload()
  await p.locator('.banner-action .primary').waitFor()
  await pause(p)
  await keys('Tab')
  await expect('skip',a=>a.cls==='skip','the first Tab must reach the skip link')
  await keys('Enter')
  await expect('skip-target',a=>a.id==='main','skip link missed main',false)
  await keys('Tab')
  await expect('first-task',a=>/Start check|Continue/.test(a.label),'skip link did not reach the first activity')
  await dialog('search',button(p,'Search Switchyard'),true)
  await dialog('date',p.locator('.exam-goal'))
  await dialog('minutes',button(p,'Adjust time'))
  await open(env,p,'route')
  await dialog('calendar',button(p,'Export calendar'))
  await open(env,p,'lab/gh-oidc')
  await dialog('terms',button(p,'Look up a term'),true)
  const editor=p.locator('.cm-content')
  await editor.focus()
  await keys('Control+Home')
  const before=await p.locator('.cm-scroller').evaluate(x=>({scroll:x.scrollTop,height:x.clientHeight,content:x.scrollHeight}))
  await keys('Control+End')
  await p.waitForTimeout(100)
  const after=await p.locator('.cm-scroller').evaluate(x=>x.scrollTop)
  await log({name:'editor-scroll',before,after,problem:before.content>before.height+5&&after<=before.scroll?'keyboard did not scroll the editor':''})
  await keys('Tab')
  await expect('editor-next',a=>a.element==='BUTTON'&&/Run/.test(a.label),'Tab did not exit editor to Run')
  await keys('Shift+Tab')
  await expect('editor-return',a=>a.cls==='cm-content','Shift+Tab did not return to editor')
  await keys('Control+Enter')
  await p.locator('.lab-result').waitFor()
  await expect('editor-result',a=>a.cls==='lab-result'||a.cls==='cm-content','after run focus lost',false)
  await open(env,p,'')
  await p.locator('.banner-action .primary').focus()
  await keys('Enter')
  await p.locator('.question-input').waitFor()
  await expect('open-question',a=>a.id==='main'||a.cls==='question-stem','question page has stale or absent focus',false)
  await keys('1')
  const selected=await p.locator('.question-input .pick').first().getAttribute('aria-pressed')
  await expect('number-shortcut',a=>a.cls==='pick'&&selected==='true','number shortcut failed to select and focus')
  await keys('f')
  const flagged=(await state(p)).active.rows[0].flag
  await log({name:'flag-shortcut',problem:!flagged?'F did not flag the first question':''})
  await keys('/')
  await p.locator('dialog[open] input[type=search]').waitFor()
  await keys('f','1','/')
  const typed=await p.locator('dialog[open] input[type=search]').inputValue()
  await log({name:'dialog-shortcuts',problem:typed!=='f1/'||!(await state(p)).active.rows[0].flag?'shortcut intercepted search input':''})
  await keys('Escape')
  // Chrome's built-in search field consumes Escape to clear nonempty text.
  if(await p.locator('dialog[open]').count()) await keys('Escape')
  await p.locator('dialog[open]').waitFor({state:'hidden'})
  await p.locator('.confidence button').last().focus()
  await keys('Space')
  await button(p,'Check answer').focus()
  await keys('Enter')
  await p.locator('.feedback').waitFor()
  await expect('answer-feedback',a=>a.cls==='feedback','feedback did not receive focus',false)
  await button(p,'Next question').focus()
  await keys('Enter')
  await p.locator('.q-count strong').filter({hasText:'Question 2 of'}).waitFor()
  await expect('next-question',a=>a.cls==='question-stem'||a.cls==='q-count'||/^Question 2 of/.test(a.label),'new question did not receive focus')
  await open(env,p,'settings')
  await p.getByRole('checkbox',{name:'Single-key shortcuts'}).uncheck()
  await open(env,p,'session')
  await p.locator('.question-stem').focus()
  await keys('1','f','/')
  const latest=(await state(p)).active.rows[1]
  await log({name:'shortcuts-off',problem:latest.flag||latest.answer.length||await p.locator('dialog[open]').count()?'shortcuts remain active after disabling':''})
}

// axe cannot determine the background of text laid over illustrations.
// Compare the text-bearing pixels before and after hiding just the glyphs.
// This keeps gradients, blending, active overlays, crops and mobile artwork.
async function imageContrast(p,selector) {
  const box=p.locator(selector).first()
  await box.waitFor()
  await box.scrollIntoViewIfNeeded()
  await pause(p)
  // For a very short viewport, a fixed nav could otherwise sit over a
  // paragraph in the snapshot and cause its glyphs to be sampled instead.
  const opts={animations:'disabled',scale:'css',fullPage:true,style:'.links{visibility:hidden!important}'}
  const a=(await p.screenshot(opts)).toString('base64')
  const b=(await p.screenshot({...opts,style:opts.style+selector+' * {-webkit-text-fill-color:transparent!important;text-shadow:none!important}'})).toString('base64')
  return p.evaluate(async ({a,b,selector})=>{
    async function read(base64) {
      const img=new Image()
      img.src='data:image/png;base64,'+base64
      await img.decode()
      const canvas=document.createElement('canvas')
      canvas.width=img.width
      canvas.height=img.height
      const ctx=canvas.getContext('2d',{willReadFrequently:true})
      ctx.drawImage(img,0,0)
      return ctx.getImageData(0,0,img.width,img.height)
    }
    const before=await read(a), after=await read(b)
    if(before.width!==after.width||before.height!==after.height) throw Error('Image changed size during contrast sampling')
    const luminance=([r,g,b])=>[.2126,.7152,.0722].reduce((sum,w,i)=>{
      const c=[r,g,b][i]/255
      return sum+w*(c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4))
    },0)
    const canvas=document.createElement('canvas')
    canvas.width=canvas.height=1
    const ctx=canvas.getContext('2d',{willReadFrequently:true})
    const root=document.querySelector(selector)
    const walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT)
    const metrics=[]
    for(let node=walk.nextNode();node;node=walk.nextNode()) {
      if(!node.nodeValue.trim()) continue
      const el=node.parentElement
      const style=getComputedStyle(el)
      if(!el.getClientRects().length||style.visibility!=='visible') continue
      const range=document.createRange()
      range.selectNodeContents(node)
      ctx.clearRect(0,0,1,1)
      ctx.fillStyle=style.color
      ctx.fillRect(0,0,1,1)
      const rgb=ctx.getImageData(0,0,1,1).data
      const fontSize=parseFloat(style.fontSize)
      const large=fontSize>=24||fontSize>=18.67&&Number(style.fontWeight)>=700
      const threshold=large?3:4.5
      const values=[]
      const sum=luminance(rgb)
      let minimum=Infinity
      let minAt
      for(const r of range.getClientRects()) {
        for(let x=Math.ceil(r.x+scrollX);x<r.right+scrollX;x++) {
          for(let y=Math.ceil(r.y+scrollY);y<r.bottom+scrollY;y++) {
            if(x<0||y<0||x>=before.width||y>=before.height) continue
            const off=4*(y*before.width+x)
            const c=before.data.subarray(off,off+3)
            const bg=after.data.subarray(off,off+3)
            if(Math.max(...c.map((v,i)=>Math.abs(v-bg[i])))<10) continue
            const shade=luminance(bg)
            const ratio=(Math.max(shade,sum)+.05)/(Math.min(shade,sum)+.05)
            if(ratio<minimum){minimum=ratio;minAt=[x,y,...bg]}
            values.push(ratio)
          }
        }
      }
      if(!values.length) continue
      values.sort((a,b)=>a-b)
      const percentile=p=>Number(values[Math.floor(p*values.length)].toFixed(2))
      metrics.push({element:el.className||el.tagName,content:node.nodeValue.trim().slice(0,45),
        px:fontSize,weight:style.fontWeight,threshold,foreground:style.color,min:percentile(0),minAt,
        p05:percentile(.05),median:percentile(.50),bad:values.filter(x=>x<threshold).length,
        total:values.length})
    }
    return metrics
  },{a,b,selector})
}
async function contrast(env,p,log) {
  for(const date of ['19','20','21','22','27']) {
    for(const calendar of [false,true]) {
      const name=(calendar?'calendar-':'banner-')+date
      if(!enabled(name)) continue
      const path=(calendar?'route/':'day/')+'2026-12-'+date
      const selector=calendar?'.landscape':'.banner'
      await open(env,p,path)
      const metrics=await imageContrast(p,selector)
      const poor=metrics.filter(x=>x.bad)
      const problem=poor.map(x=>x.element+' '+x.min+'/'+x.threshold+' ('+x.bad+'/'+x.total+')').join(', ')
      if(shots||problem) await p.screenshot({path:dir+'/'+log.view+'-'+name+'.png',animations:'disabled'})
      await log({name,metrics,problem})
      await p.waitForTimeout(cutoff)
    }
  }
}

async function flows(env,p,log) {
  const see=async(name,selector=null)=>{
    if(selector) await p.locator(selector).first().waitFor()
    await inspect(p,name,log)
  }
  const act=async (name,run)=>{
    if(!enabled(name)) return
    try {await run()}
    catch(e) {
      await log({name,error:e.message.split('\n')[0]})
      await p.screenshot({path:dir+'/'+log.view+'-flow-'+name+'.png'})
      if(await p.locator('dialog[open]').count()) await p.keyboard.press('Escape')
    }
  }
  const press=name=>button(p,name).click()
  const go=path=>open(env,p,path)
  const dialog=async(name,launch)=>{
    await launch()
    await see(name,name==='lookup'||name==='search'?'dialog[open] input[type=search]':'dialog[open]')
    await p.keyboard.press('Escape')
    await p.locator('dialog[open]').waitFor({state:'hidden'})
  }
  await act('home',async()=>{
    await go('')
    await p.locator('.block-heading').nth(1).click()
    await p.locator('.activity .task-detail').first().click()
    await p.locator('.optional summary').click()
    await p.locator('.quick-choices button').first().click()
    await see('home-details','.spark-result')
    await dialog('change-duration',()=>press('Adjust time'))
    await dialog('edit-plan',()=>p.locator('.exam-goal').click())
    await p.locator('.exam-goal').click()
    await p.locator('.day-off-picker summary').click()
    await p.locator('.day-off-grid button').nth(5).click()
    await p.locator('.day-off-grid button').nth(6).click()
    await see('days-off','.day-off-grid')
    await p.keyboard.press('Escape')
    await p.locator('dialog[open]').waitFor({state:'hidden'})
    await dialog('search',()=>press('Search Switchyard'))
    await go('route')
    await dialog('export',()=>press('Export calendar'))
    await p.getByRole('combobox',{name:'Jump to a study day'}).selectOption('2026-12-30')
    await see('selected-day')
  })
  await act('skills',async()=>{
    await go('route/skills/3.4')
    await p.locator('.skill-days button').first().click()
    await p.locator('.skill-tasks .task-detail').first().click()
    await see('skills-enlarged','.skill-tasks .task-explainer')
    await p.locator('.skill-days button').last().click()
    await see('skills-final','.skill-tasks')
  })
  await act('learn',async()=>{
    await go('learn/terms')
    await press('Test yourself')
    await press('Show meaning')
    await see('flashcard')
    await go('objectives')
    await p.locator('.objective-body summary').first().click()
    await see('objective-details','.objective-actions')
    await go('brief/3.2-04')
    await press('Try a new scenario')
    await see('brief-decisions','.short-task')
    for(let i=0;i<2;i++) await p.locator('.short-task fieldset').nth(i).locator('.pick').first().click()
    await press('Check decisions')
    await see('brief-feedback','.brief-feedback')
    await go('guide/3.4')
    await dialog('lookup',()=>press('Look up a term'))
    await press('Reveal explanation')
    await see('guide-reveal')
    await go('recall/3.4')
    await p.locator('.recall-pane textarea').fill('Review from memory')
    await press('Reveal answer')
    await see('recall-answer','.recall-target')
    await press('Revisit later')
    await go('recall/due')
    await see('due-card','.recall-pane')
    await press('Reveal answer')
    await press('I recalled it')
    await see('reviewed-card','.recall-row')
  })
  await act('incident',async()=>{
    await go('investigate/3.4')
    await press('Inspect evidence')
    await see('investigation-files','.evidence-files')
    await press('Use this evidence')
    await press('Show hint')
    await p.locator('.decide .pick').first().click()
    await press('Check decision')
    await see('investigation-feedback','.decide .note')
  })
  await act('peer',async()=>{
    await go('review/peer/peer-3.4-a')
    await press('Agree')
    await p.locator('.why-agree .pick').first().click()
    await press('Check my reasoning')
    await see('peer-result','.proposal-result')
  })
  await act('comparison',async()=>{
    await go('compare/condition')
    for(let i=0;i<2;i++) await p.locator('.contrast-pair fieldset').nth(i).locator('.pick').first().click()
    await p.locator('.clue-pick .pick').first().click()
    await press('Check both decisions')
    await see('compared','.contrast-pair .note')
    await go('build/jobs')
    for(let i=0;i<4;i++) await p.locator('.piece').nth(i).click()
    await press('Show step labels')
    await see('fragments-filled','.arrange-list .filled')
    await press('Check order')
    await see('fragment-check')
  })
  await act('simulations',async()=>{
    await go('trace')
    for(let i=0;i<2;i++) await p.locator('.trace-picks').nth(i).locator('button').first().click()
    await press('Run both')
    await see('trace-results','.trace-clue')
    await press('Change this run')
    await see('trace-experiment','.lab-switches')
    await go('rollout')
    await p.locator('.decision-panel .pick').last().click()
    await p.locator('.decision-panel select').selectOption({index:2})
    await press('Check decision')
    await see('canary-feedback','.canary-feedback')
    await press('Experiment')
    await see('canary-experiment','.rate-bars')
    await go('slot')
    await p.locator('.slot-choice input').nth(1).check()
    await p.locator('.slot-choice input').nth(3).check()
    await press('Check both decisions')
    await see('slot-feedback','.slot-feedback')
    await press('Sandbox')
    await press('Start preview')
    await see('slot-preview','.slot-pause')
  })
  await act('timing',async()=>{
    await go('timing')
    await p.locator('.timing-choices input').first().check()
    await press('Reveal the value')
    await see('timing-feedback','.timing-feedback')
  })
  await act('editor',async()=>{
    await go('lab/join')
    await press('Inspect starter run')
    await see('starter-output','.lab-result')
    await p.locator('.cm-content').focus()
    await p.keyboard.press('Control+End')
    await p.keyboard.type(' # test')
    await dialog('editor-changes',()=>press('Changes'))
    await p.locator('.lab-help button').first().click()
    await see('editor-hint','.lab-help .note')
    await p.locator('.lab-help button').last().click()
    await see('solution-consent','dialog[open]')
    await press('Show worked example')
    await see('solution','dialog[open] .snippet')
    await p.keyboard.press('Escape')
  })
  await act('designer',async()=>{
    await go('designer/join')
    await press('Check design')
    await see('designer-failed','.design-finding')
    await press('Inspect Fares fails')
    await press('Timeline')
    await see('designer-timeline','.gantt-job')
    await dialog('designer-yaml',()=>press('Edit YAML'))
    await p.locator('.design-deps button').filter({hasText:'Fares'}).click()
    await p.locator('.capacity-preview summary').click()
    await see('designer-capacity','.capacity-time')
    await press('Check design')
    await p.locator('.design-checks .pick').first().click()
    await see('designer-transfer','.design-verdict')
    await go('history/activities')
    await see('designer-results','.completed-list')
    await go('progress')
    await p.locator('.topic-detail').filter({hasText:'Protect the package'}).locator('summary').first().click()
    await p.locator('.topic-detail[open] .topic-actions details summary').first().click()
    await see('designer-progress','.topic-detail[open] .topic-actions details[open] .completed-list')
  })
  await act('reference',async()=>{
    await go('practice/reference/vault-names')
    await press('Look up a fact')
    await see('reference-panel','.reference-panel')
    await press('Suggest a search')
    await press('Try these words')
    await see('reference-query','.query-clue')
    await p.locator('.reference-panel .list-item').first().click()
    await see('reference-source','.reference-detail')
    await press('Return to the decision')
    await press('Pause')
    await see('reference-pause','.lookup-idle')
    await press('Resume drill')
    await p.locator('.lookup-answers .pick').first().click()
    await press('Check decision')
    await see('reference-response','.reference-result')
    await p.locator('.reference-result details summary').first().click()
    await see('reference-explanation')
  })
  await act('syntax',async()=>{
    await go('syntax/jobs')
    await p.locator('#missing').fill('needs')
    await press('First character')
    await see('syntax-hint')
    await press('Check answer')
    await see('syntax-response','.spelling-feedback')
    await go('recap')
    await see('syntax-recap')
    await go('review')
    await see('syntax-review')
  })
  await act('writing',async()=>{
    await go('write/rolling')
    await press('Skip to editor')
    await press('Show code above the editor')
    await see('writing-starter','.writing-example .snippet')
    await press('Check YAML')
    await see('writing-error','.write-error')
    await press('Read example')
    await p.locator('.writing-guide summary').click()
    await see('writing-guide','.writing-guide .write-tip')
    await press('Return to my file')
  })
  await act('matching',async()=>{
    await go('practice')
    const fields=p.locator('.custom select')
    await fields.nth(0).selectOption('3.7')
    await fields.nth(1).selectOption('match')
    await fields.nth(2).selectOption('challenge')
    await p.locator('.custom .primary').click()
    await p.locator('.question-input select').first().waitFor()
    await answer(p,{right:true,advance:false})
    await see('match-long-options','.feedback')
    const options=await p.locator('.pair-row select').evaluateAll(nodes=>nodes.map(el=>{
      const ctx=document.createElement('canvas').getContext('2d')
      const css=getComputedStyle(el)
      ctx.font=css.font
      const label=el.selectedOptions[0].text
      const actual=Math.round(ctx.measureText(label).width)
      const available=el.clientWidth-parseFloat(css.paddingLeft)-parseFloat(css.paddingRight)
      const sibling=[...el.closest('.pair-row').querySelectorAll('div,p,span,small,output')].map(e=>e.innerText).join(' ')
      return {actual,available,shortened:actual>available&&!sibling.includes(label.slice(3))}
    }))
    const shortened=options.filter(x=>x.shortened).length
    await log({name:'matching-selected-text',options,problem:shortened?shortened+' long choices may be truncated in matching feedback':''})
    if(shortened) {
      await p.locator('.pair-row').first().scrollIntoViewIfNeeded()
      await p.screenshot({path:dir+'/'+log.view+'-matching.png',fullPage:true})
    }
    await press('See results')
    await p.locator('.result-lead').waitFor()
  })
  await act('sets',async()=>{
    for(const kind of ['single','multiple','match','sequence']) {
      await go('practice')
      await p.locator('.custom select').nth(1).selectOption(kind)
      await p.locator('.custom select').nth(3).selectOption('3')
      await p.locator('.custom .primary').click()
      await see('item-'+kind,'.question-input')
      await answer(p,{right:false,advance:false})
      await see('feedback-'+kind,'.feedback')
      await press('Next question')
      await answer(p)
      await answer(p)
      if(kind==='single') {
        await see('report','.result-lead')
        await link(p,/Review 1 decision/).click()
        await see('report-review','.reflection-card')
        await press('Show original answer')
        await see('review-feedback','.feedback')
        await press('Mark reviewed')
        await see('review-complete','.next')
      }
    }
    await go('review')
    await see('review-populated','.review-row')
    await go('progress')
    await p.locator('.topic-detail summary').first().click()
    await see('topic-evidence','.topic-actions')
  })
  await act('paper',async()=>{
    await go('paper/a')
    await press('Start timed paper')
    await see('timed-question','.question-input')
    await press('Show pace guide')
    await see('pace-guide','.paper-pace')
    await answer(p,{flag:true})
    await press('Review')
    await see('paper-board','.paper-board')
    await press('Submit paper')
    await see('paper-consent','dialog[open]')
    await press('Submit and score')
    await see('paper-result','.result-lead')
    await link(p,/Review pace and compare/).click()
    await see('single-paper-review','.pace-plot')
    await press('Show reasoning')
    await p.locator('.pace-table summary').click()
    await see('paper-checkpoints','.reasoning')
    await go('history')
    await see('history-populated','.session-list')
  })
  await act('storage',async()=>{
    await go('settings')
    await p.locator('.clear-local summary').click()
    await dialog('reset-confirmation',()=>press('Reset Switchyard'))
  })
}

// Compare real pixels immediately beside the left edge of an active
// control. This catches borders and clipped focus shadows axe cannot see.
// Preserve normal and focused screenshots for visual review.
async function controls(env,p,log) {
  const ratio=(a,b)=>{
    const y=rgb=>[.2126,.7152,.0722].reduce((sum,w,i)=>{
      const c=rgb[i]/255
      return sum+w*(c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4))
    },0)
    return +((Math.max(y(a),y(b))+.05)/(Math.min(y(a),y(b))+.05)).toFixed(2)
  }
  async function stripe(el,filename) {
    await el.evaluate(e=>e.scrollIntoView({block:'center',inline:'center'}))
    await pause(p)
    const shot=await p.screenshot({animations:'disabled',scale:'css',path:dir+'/'+log.view+'-control-'+filename+'.png'})
    return el.evaluate(async(e,b64)=>{
      const r=e.getBoundingClientRect()
      const x=Math.round(r.left),y=Math.floor(Math.min(innerHeight-60,Math.max(14,r.y+r.height/2)))
      if(x<8||!e.contains(document.elementFromPoint(x+4,y))) throw Error('control was outside the probe area')
      const img=new Image()
      img.src='data:image/png;base64,'+b64
      await img.decode()
      const c=document.createElement('canvas')
      c.width=16
      c.height=1
      const ctx=c.getContext('2d')
      ctx.drawImage(img,x-8,y,16,1,0,0,16,1)
      const data=ctx.getImageData(0,0,16,1).data
      return Array.from({length:16},(_,i)=>Array.from(data.subarray(4*i,4*i+3)))
    },shot.toString('base64'))
  }
  for(const [name,path,selector,hasBorder] of [
    ['recall','recall/3.4','.recall-pane textarea',true],
    ['choice','investigate/3.4','.decide .pick',true],
    ['code','guide/3.4','.worked-example pre',false]
  ]) {
    if(!enabled(name)) continue
    await open(env,p,path)
    if(name==='choice') {
      await button(p,'Inspect evidence').click()
      await button(p,'Use this evidence').click()
      // Scrolling can otherwise leave a hovered answer under the pointer.
      await p.mouse.move(1,1)
    }
    const el=p.locator(selector).first()
    await el.waitFor()
    const before=await stripe(el,name)
    await el.focus()
    await p.keyboard.press('Tab')
    await p.keyboard.press('Shift+Tab')
    if(!await el.evaluate(e=>document.activeElement===e&&e.matches(':focus-visible'))) {
      await log({name,problem:'keyboard focus did not return to control'})
      continue
    }
    const after=await stripe(el,name+'-focus')
    const edge=hasBorder?Math.max(...before.slice(7,10).map(c=>ratio(c,before[0]))):null
    const ring=Math.max(...after.map((c,i)=>ratio(c,before[i])))
    const notes=[]
    if(edge!=null&&edge<3) notes.push('control boundary '+edge+':1')
    if(ring<3) notes.push('focus change '+ring+':1')
    await log({name,edge,ring,before,after,problem:notes.join(', ')})
    await p.waitForTimeout(cutoff)
  }
}

const tests={pages,flows,keyboard,contrast,controls}
await mkdir(dir,{recursive:true})
const env=await harness({port:4894})
let violations=0,gross=0,steps=0
try {
  for(const phase of phases) for(const view of views) {
    const [width,height,large]=versions[view]
    const path=dir+'/'+phase+'-'+view+'.jsonl'
    await writeFile(path,'')
    const p=await env.tab({width,height,time:when,mobile:view==='phone'||view==='narrow'||view==='larger'})
    p.setDefaultTimeout(15000)
    await p.emulateMedia({reducedMotion:'reduce'})
    const log=Object.assign(async rec=>{
      const issues=rec.rules?.map(r=>r.rule)||[]
      if(issues.length) violations++
      if(rec.overflow>1||rec.problem||rec.error) gross++
      steps++
      await appendFile(path,JSON.stringify(rec)+'\n')
      if(rec.overflow>1||rec.problem||rec.error||issues.length||steps%10===0)
        console.log(phase,view,rec.name,issues.join(','),rec.overflow>1?'overflow '+rec.overflow:'',rec.problem||rec.error||'')
    },{view,phase})
    try {
      if(large) {
        await open(env,p,'settings')
        await p.getByRole('checkbox',{name:'Larger text'}).check()
        await p.locator('html.larger').waitFor({state:'attached'})
      }
      await tests[phase](env,p,log)
    } catch(e) {
      await log({name:p.url().split('#/')[1],error:e.message.split('\n')[0]})
    } finally {await p.context().close()}
  }
  console.log(steps+' checks, '+violations+' views with axe findings, '+gross+' layout, keyboard, visual or runtime warnings')
  env.clean()
  if(gross||violations) process.exitCode=1
} finally {
  await env.close()
}
