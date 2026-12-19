// Accelerated end-to-end learner walkthrough. No progress fixtures or app
// writes from the test. Only disposable Chromium profiles and browser clocks.
// Microsoft checklist items use their local control, never the external link.
// Run after a build with node scripts/walk-plan.mjs. QA_DIST or QA_SITE can
// select a build. QA_MOBILE=1 reverses the order of the two device transfers.
import assert from 'node:assert/strict'
import {appendFile,readFile} from 'node:fs/promises'
import {harness,state,answer,button,link,replaceCode,widthOk,shot,qaDir} from './qa.mjs'
import {runTask} from './journey.mjs'
import {catalog} from '../src/core/catalog.mjs'
import {plan,route,activityUrl,official} from '../src/core/route.mjs'
import {plus} from '../src/core/dates.mjs'
import {reviewRows} from '../src/core/state.mjs'
import {practiceQueue} from '../src/core/practicals.mjs'
import {openSkills} from '../src/core/refresh.mjs'
import {dueCards,dueIds} from '../src/core/memory.mjs'
import {pack,readBackup} from '../src/core/backup.mjs'
import {questions,lessonBy} from '../src/core/questions.mjs'
import {objectives,selectObjectives,shortBy} from '../src/learn/objectives.mjs'
import {proposals} from '../src/review/proposals.mjs'

const first='2026-12-19',exam='2026-12-31'
const name='walk-plan'+(process.env.QA_TAG?'-'+process.env.QA_TAG.replace(/[^\w-]/g,''):'')
const start=Date.now(),minute=60_000
const env=await harness({port:4879})
let p,mobile=process.env.QA_MOBILE==='1',date,working
const counts={}
const click=label=>button(p,label).click()
const home=async()=>{
  await p.locator('header nav a[href="#/"]').click()
  await p.locator('.agenda').waitFor()
}
const now=()=>p.evaluate(()=>Date.now())
const advance=async until=>{
  const ms=until-await now()
  if(ms>0)await p.clock.fastForward(ms)
}
const clock=day=>new Date(day+'T09:00:00+02:00')
async function log(line){
  const msg=new Date().toISOString()+' · '+line
  console.log(msg)
  await appendFile(qaDir+'/'+name+'.log',msg+'\n')
}
async function fresh(time){
  p=await env.tab(mobile?{time,width:390,height:844,mobile:true}:{time,width:1360,height:840})
  // Catch any unexpected navigation before an outside request is sent.
  const allowed=new URL(env.url).origin
  await p.context().route('**/*',r=>{
    const url=new URL(r.request().url())
    if(!/^https?:$/.test(url.protocol)||url.origin===allowed)return r.continue()
    env.errors.push('Unexpected request outside the app')
    return r.abort()
  })
}
async function transfer(){
  const before=await state(p),old=p
  await p.locator('header a[href="#/settings"]').click()
  const [backup]=await Promise.all([p.waitForEvent('download'),click('Download backup')])
  const file=await backup.path()
  const raw=await readFile(file,'utf8')
  assert.deepEqual(readBackup(raw).state,before)
  mobile=!mobile
  const transferTime=await now()
  await fresh(transferTime)
  await env.open(p,'settings','.backups')
  await p.locator('input[type=file]').setInputFiles(file)
  await click('Restore and replace')
  await p.getByText('Restored the selected Switchyard backup.').waitFor()
  await p.reload()
  await p.locator('.backups').waitFor()
  assert.deepEqual(await state(p),before)
  await old.context().close()
  await log(date+' · restored '+raw.length+' characters on '+(mobile?'phone':'desktop')+(before.active?' during paper '+before.active.form.toUpperCase():''))
  if(before.active)await link(p,'Return to paper').click()
  else await home()
}

async function quiz(t){
  const timed=t.kind==='paper'
  if(timed)await click('Start timed paper')
  await p.locator('.question-input').waitFor()
  const opened=await state(p),a=opened.active
  assert.equal(a.key,t.key)
  assert.equal(!!a.deadline,timed)
  if(timed){
    assert.equal(a.rows.length,40)
    assert.equal(a.deadline-a.started,80*minute)
    assert.ok(a.rows.every(r=>!opened.records[r.id]),'Paper contains a question already attempted')
  }
  if(t.options?.ordered)assert.deepEqual(a.rows.map(x=>x.id),t.options.ordered)
  const expected=[]
  for(const [i,row] of a.rows.entries()){
    if(timed&&a.form==='a'&&i===13)await transfer()
    if(timed)await advance(a.started+(i+1)*100_000)
    if((i===2&&t.kind==='test')||(i===29&&timed)){
      await p.reload()
      await p.locator('.question-input').waitFor()
      assert.equal((await state(p)).active.index,i)
    }
    const right=timed?i%(a.form==='a'?5:8)!==0:(i+(t.kind==='test'?0:2))%5!==0
    const confidence=i%11===2?0:i%13===4?1:2
    const flag=timed&&(i===6||i===17)
    const q=await answer(p,{right,confidence,flag})
    assert.equal(q.id,row.id)
    expected.push([right,confidence,flag])
    if(timed){
      assert.equal(await p.locator('.feedback').count(),0)
      const current=(await state(p)).active
      assert.equal(current.deadline,a.deadline)
      assert.ok(current.rows.every(x=>!x.checked))
    }
  }
  if(timed){
    await click('Flagged (2)')
    assert.equal(await p.locator('.paper-index button').count(),2)
    if(a.form==='a'){
      await advance(a.deadline-minute)
      await click('Submit paper')
      await click('Submit and score')
    }else await advance(a.deadline+1000)
    await p.locator('.result-lead').waitFor()
  }
  const after=await state(p),r=after.history[0]
  assert.equal(after.active,null)
  assert.equal(r.id,a.id)
  assert.equal(r.automatic,a.form==='b')
  assert.deepEqual(r.rows.map(x=>[x.right,x.confidence,x.flag]),expected)
  assert.equal(r.hits,expected.filter(x=>x[0]).length)
  assert.ok(r.rows.every(x=>after.records[x.id]?.day===date))
  if(timed)await log(date+' · '+r.title+' · '+r.hits+'/40, '+reviewRows(r).length+' for review · '+(r.automatic?'expired':'submitted'))
}
async function reflect(t,before){
  const paper=before.history.find(h=>h.id===t.id)
  const rows=reviewRows(paper)
  assert.ok(rows.length)
  for(const [i,row] of rows.entries()){
    if(i===2){
      await p.reload()
      await p.locator('.reflection-card').waitFor()
      assert.equal((await state(p)).drafts[t.key].seen.length,i)
    }
    const card=p.locator('.reflection-card')
    await card.getByText('Question '+(paper.rows.indexOf(row)+1)+' of '+paper.rows.length,{exact:true}).waitFor()
    const q=questions[row.id]
    for(const [j,n] of q.correct.entries()){
      if(q.kind==='match')await card.locator('.question-input select').nth(j).selectOption(String(n))
      else await card.locator('.question-input .pick').nth(row.order.indexOf(n)).click()
    }
    await click('Check retry')
    await card.getByText('Correct on the retry',{exact:true}).waitFor()
    if(!i){
      await card.locator('.rule summary').click()
      await card.locator('.rule textarea').fill(q.rule.slice(0,200))
      await click('Save rule')
      await card.getByText('Saved in Review').waitFor()
    }
    await click('Mark reviewed')
  }
  await p.getByRole('heading',{name:'Review complete'}).waitFor()
  const after=await state(p),record=after.done[t.key]
  assert.equal(record.retried,rows.length)
  assert.equal(record.hits,rows.length)
  assert.deepEqual(after.history,before.history)
  for(const r of rows.filter(x=>!x.right)){
    const evidence=after.records[r.id]
    assert.equal(evidence.right,false)
    assert.equal(evidence.tries,1)
    assert.equal(evidence.due,plus(date,1))
  }
}

async function recall(t,before){
  const scheduled=t.kind==='cards'
  const cards=scheduled?before.plans[date].cards:lessonBy[t.id].recall
  for(const [i] of cards.entries()){
    if(i===0&&t.kind==='recall'&&date===first){
      await p.locator('.recall-pane textarea').fill('Follow the dependency chain')
      await p.reload()
      await p.locator('.recall-pane textarea').waitFor()
      assert.equal(await p.locator('.recall-pane textarea').inputValue(),'Follow the dependency chain')
    }
    await click('Reveal answer')
    await click(i===0&&!scheduled?'Revisit later':'I recalled it')
  }
  await p.locator('.next').waitFor()
  const after=await state(p)
  assert.equal(after.done[t.key].hits,cards.length-Number(!scheduled))
  if(scheduled)assert.deepEqual(after.drafts[t.key].order,cards)
}
async function guide(id){
  const lesson=lessonBy[id]
  for(const [i,step] of lesson.steps.entries()){
    await p.locator('.guide-step').getByText(step.title,{exact:true}).waitFor()
    await click(i+1===lesson.steps.length?'Try the example':'Next step')
  }
  await button(p,'Hide explanation').waitFor()
  await click('Mark as read')
}

// Deliberately use a hint, miss one proposal and miss both parts of a
// worked example. All three should return for a fresh, independent attempt.
const misses=['lab/join','peer/peer-3.3-a']
async function experiment(key,retry){
  const [kind,id]=key.split('/')
  if(kind==='lab'){
    const c=catalog.labs[id]
    await p.locator('.editor-box .cm-content').waitFor()
    if(!retry)await click(/Get a hint/)
    await replaceCode(p,c.solution)
    await click('Run '+c.cases+' tests')
    await p.locator('.lab-solved').waitFor()
  } else if(retry)await runTask[kind](p,id)
  else if(kind==='peer'){
    const x=proposals[id]
    await click(x.agreed?'Agree':'Disagree')
    await p.locator('.why-agree .pick').nth((x.correct+1)%x.choices.length).click()
    await click('Check my reasoning')
  }else{
    await click('Try a new scenario')
    for(const [i,x] of shortBy[id].fields.entries())
      await p.locator('.short-task fieldset').nth(i).locator('.pick').nth((x.correct+1)%3).click()
    await click('Check decisions')
  }
  await p.locator('.next').waitFor()
  const s=await state(p),r=s.done[key]
  assert.equal(practiceQueue(s).some(x=>x.key===key),!retry)
  if(kind==='lab'){
    assert.equal(r.firstAssisted,true)
    assert.equal(r.assisted,!retry)
  }else{
    assert.equal(r.firstHits,kind==='brief'?0:1)
    assert.equal(r.hits,retry?2:r.firstHits)
  }
}
async function study(t,s,row){
  if(t.kind==='outside'){
    assert.equal(await row.locator('.task').getAttribute('href'),official[t.id==='details'?'exam':t.id])
    await button(row,'Mark as done').click()
    return
  }
  await row.locator('.task').click()
  if(t.options||t.kind==='paper')await quiz(t)
  else if(t.kind==='reflect')await reflect(t,s)
  else if(t.kind==='recall'||t.kind==='cards')await recall(t,s)
  else if(t.kind==='guide')await guide(t.id)
  else if(t.kind==='retry'){
    assert.ok(misses.includes(t.id))
    assert.ok(s.done[t.id].day<date)
    await click('Start a fresh attempt')
    await click('Start fresh')
    await experiment(t.id,true)
  } else if(misses.includes(t.key))await experiment(t.key,false)
  else{
    assert.ok(runTask[t.kind],'Unknown task type '+t.kind)
    await runTask[t.kind](p,t.id)
  }
  await p.locator('.next .button.primary').waitFor()
  await widthOk(p,t.key)
  const after=await state(p)
  const next=plan(after,route(after.profile,date),catalog).next
  const destination=p.locator('.next .button.primary')
  if(next){
    await p.locator('.next').getByText(next.title,{exact:true}).waitFor()
    assert.equal(await destination.getAttribute('href'),next.options?null:activityUrl(next))
  }else assert.equal(await destination.getAttribute('href'),'#/')
  await home()
}
async function morning(offset){
  date=plus(first,offset)
  working='start'
  if(!offset){
    await fresh(clock(date))
    await env.open(p,'','.agenda')
  }else{
    const before=await state(p)
    await p.clock.setSystemTime(clock(date))
    await p.reload()
    await p.locator('.agenda').waitFor()
    const after=await state(p)
    assert.deepEqual(after.history,before.history)
    assert.deepEqual(after.done,before.done)
    assert.deepEqual(after.records,before.records)
    assert.deepEqual(after.oral,before.oral)
    assert.deepEqual(after.notes,before.notes)
    const due=dueIds(before.records,date)
    if(offset===11){
      // The final day gives priority to the latest paper, with three
      // warm-up questions followed by at most five familiar decisions.
      const {due:warm,closing}=after.plans[date]
      const chosen=[...warm,...closing]
      assert.equal(warm.length,3)
      assert.equal(closing.length,5)
      assert.equal(new Set(chosen).size,8)
      assert.ok(chosen.every(id=>due.includes(id)&&!before.records[id].blank))
      const latest=before.history.find(h=>h.form==='b')
      assert.ok(warm.every(id=>latest.rows.some(x=>x.id===id)))
    }else assert.deepEqual(after.plans[date].due,due.slice(0,12))
    assert.deepEqual(after.plans[date].cards,dueCards(before.oral,date).slice(0,6))
  }
  const s=await state(p),r=route(s.profile,date)
  assert.equal(s.profile.since,first)
  assert.equal(s.profile.goal,exam)
  assert.equal(s.profile.minutes,180)
  assert.equal(s.profile.priority,'pipelines')
  assert.equal(r.left,12-offset)
  assert.ok(s.plans[date])
  if(date===exam){
    assert.equal(r.status,'exam')
    assert.deepEqual(plan(s,r,catalog).tasks.map(t=>t.key),['outside/details'])
  } else assert.equal(r.days.length,12)
  await p.locator('.banner').getByText(r.today.title,{exact:true}).waitFor()
  return r
}
async function day(offset){
  const calendar=await morning(offset)
  const keys=[],records=[]
  let minutes=0,priorGroup=-1
  for(;;){
    const s=await state(p)
    const agenda=plan(s,calendar,catalog),t=agenda.next
    const cap=date===exam?5:calendar.today.id==='final'?45:180
    assert.ok(agenda.total<=cap)
    assert.equal(new Set(agenda.tasks.map(x=>x.key)).size,agenda.tasks.length)
    await p.locator('.agenda-metrics').getByText(agenda.finished+' of '+agenda.tasks.length+' complete',{exact:true}).waitFor()
    if(!t){
      assert.equal(agenda.remaining,0)
      assert.equal(agenda.finished,agenda.tasks.length)
      assert.equal(minutes,agenda.total)
      assert.equal(await p.locator('.activity.current').count(),0)
      assert.equal(await p.locator('.block.finished').count(),agenda.groups.length)
      assert.deepEqual(s.log[date],records)
      if(date!==exam)await p.getByRole('heading',{name:'Today’s plan is complete'}).waitFor()
      await p.locator('header nav a[href="#/route"]').click()
      await p.locator('.station-list').waitFor()
      assert.equal(await p.locator('.station.done').count(),date===exam?1:offset+1)
      const gaps=openSkills(s)
      await link(p,(objectives.length-gaps.length)+' of '+objectives.length+' exam tasks practised').waitFor()
      await home()
      const target=s.done['target/'+date]?.topic
      await log(date+' · '+calendar.today.id+' · '+minutes+' min, '+keys.length+(keys.length===1?' activity, ':' activities, ')+
        Object.keys(s.records).length+' distinct questions, '+gaps.length+' unpractised objectives'+
        (target?', focus '+target:'')+' · '+keys.join(', '))
      break
    }
    // The particular short lesson that fits depends on earlier answers.
    // Use the first one actually assigned after the proposal retry.
    if(t.kind==='brief'&&offset>=3&&misses.length===2)misses.push(t.key)
    working=t.key
    assert.ok(!t.preview&&!keys.includes(t.key)&&keys.length<60,'Repeated or invalid selection '+t.key)
    const row=p.locator('.agenda .activity.current')
    assert.equal(await row.getAttribute('data-task'),t.key)
    const group=agenda.groups.findIndex(g=>g.items.some(x=>x.key===t.key))
    if(priorGroup>=0&&group!==priorGroup){
      await p.clock.fastForward(5*minute)
      minutes+=5
    }
    priorGroup=group
    const started=await now()
    await study(t,s,row)
    await advance(started+t.time*minute)
    minutes+=t.time
    const after=await state(p)
    const key=t.kind==='retry'?t.id:t.key
    assert.equal(after.done[key]?.day,date,'Missing completion '+key)
    assert.equal(after.active,null)
    assert.deepEqual(readBackup(pack(after)).state,after)
    assert.equal(await p.locator('main > [role=alert]').count(),0)
    await widthOk(p,date+' after '+key)
    keys.push(t.key)
    records.push(key)
    counts[t.kind]=(counts[t.kind]||0)+1
    env.clean()
  }
  if(offset===5)await transfer()
}
async function verify(){
  working='evidence'
  const s=await state(p),records=Object.values(s.records)
  const papers=s.history.filter(r=>r.deadline)
  assert.deepEqual(papers.map(r=>[r.form,r.hits]),[['b',35],['a',32]])
  assert.equal(misses.length,3)
  assert.equal(counts.retry,3)
  for(const key of misses)assert.ok(s.done[key].first<s.done[key].day,'A later, independent attempt for '+key)
  assert.equal(counts.reflect,2)
  assert.equal(counts.release,2)
  assert.equal(counts.outside,3)
  assert.equal(counts.incident,19)
  assert.equal(counts.lab,24)
  assert.equal(practiceQueue(s).length,0)
  assert.ok(records.some(x=>x.wrongConfident))
  assert.ok(records.some(x=>x.uncertain))
  assert.ok(records.some(x=>x.retained))
  assert.deepEqual(openSkills(s),[])
  assert.deepEqual(selectObjectives(s,{status:'untested'}),[])
  await p.locator('header nav a[href="#/review"]').click()
  await p.locator('main a[href="#/progress"]').first().click()
  await p.locator('.progress-overview').waitFor()
  const shown=await p.locator('.progress-overview strong').allTextContents()
  assert.deepEqual(shown,[String(records.length),'19/19','19/19','24'])
  assert.deepEqual(await p.locator('.day-tick strong').allTextContents(),Array.from({length:7},(_,i)=>String(s.log[plus(date,i-6)].length)))
  await link(p,'Browse exam objectives').click()
  await p.locator('.objective-count').getByText(objectives.length+' of '+objectives.length+' tasks with practice').waitFor()
  await click('No practice')
  await p.getByRole('heading',{name:'You’ve tried every mapped task'}).waitFor()
  await link(p,'Review misses and guesses').waitFor()
  assert.equal(await p.locator('.catchup').count(),0)
  await widthOk(p,'final coverage')
  env.clean()
  const targets=Object.keys(s.done).filter(k=>k.startsWith('target/')).map(k=>s.done[k].topic)
  await log('Daily focus sets · '+targets.join(' → '))
  await log('PASS · '+Object.values(counts).reduce((a,b)=>a+b,0)+' activities including the final checklist, '+
    records.length+' distinct questions, '+records.reduce((n,r)=>n+r.tries,0)+' graded answers, '+
    objectives.length+' tasks practised, '+records.filter(x=>x.retained).length+' later recalls, '+
    s.history.length+' reports · '+Math.round((Date.now()-start)/1000)+' wall seconds')
}
try{
  await log('Starting accelerated 12-day learner walkthrough with the 31 December target')
  for(let offset=0;offset<=12;offset++)await day(offset)
  await verify()
}catch(error){
  if(p)await shot(p,name+'-error',false).catch(()=>{})
  await log('FAILED '+date+' '+working+' · '+String(error.message).slice(0,500)+' '+env.errors.slice(-3).join(', '))
  throw error
}finally{await env.close()}
