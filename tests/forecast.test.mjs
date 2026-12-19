import assert from 'node:assert/strict'
import test from 'node:test'
import {route,plan,dayCode,validCalendarCode} from '../src/core/route.mjs'
import {forecast} from '../src/core/forecast.mjs'
import {changeDateBudget,ready,replan,mark,initial,begin,previewProfile,defer,editSession,finish} from '../src/core/state.mjs'
import {plus,budget} from '../src/core/dates.mjs'
import {calendarEvents} from '../src/core/ical.mjs'
import {catalog,questions} from '../src/core/planner.mjs'
import {pack,readBackup} from '../src/core/backup.mjs'
import {simulate} from '../scripts/schedule.mjs'
import {openSkills} from '../src/core/refresh.mjs'
const day='2026-12-19'
const when=day=>Date.parse(day+'T08:30:00')
const fresh=()=>ready(initial(day),day)
const restore=s=>readBackup(pack(s)).state
const off=(...dates)=>Object.fromEntries(dates.map(n=>['2026-12-'+n,0]))
const calendar=(s,date)=>route(s.profile,date)
const agenda=(s,date)=>plan(s,calendar(s,date),catalog)

test('Future reminders leave room for adaptive tasks and respect an early or shortened final review',()=>{
  const final='2026-12-29'
  for(const minutes of [15,30,90,180,210,240]){
    const s=replan(fresh(),{overrides:{...off(30),[final]:minutes},minutes:240},day)
    const c=calendar(s,day)
    const rows=c.days.map(d=>({day:d,plan:plan(s,c,catalog,d)}))
    const events=calendarEvents(rows,{time:'18:00',now:when(day)})
    assert.equal(events.at(-1).date,final)
    assert.equal(events.at(-1).length,Math.min(minutes,45))
    assert.equal(events.find(e=>e.date==='2026-12-24').length,240)
    const today=calendarEvents(rows,{time:'18:00',now:when(final)})
    assert.equal(today.length,1)
    const last=rows.find(x=>x.day.date===final)
    assert.equal(today[0].length,Math.min(45,minutes,Math.ceil(last.plan.remaining/5)*5))
    const partlyDone={...last,plan:{...last.plan,finished:1,remaining:4}}
    assert.equal(calendarEvents([partlyDone],{time:'18:00',now:when(day)})[0].length,5)
  }
})

test('A two-day holiday retains the two papers, 19 topics, 24 labs and all mapped skills in this three-hour simulation',()=>{
  const s=fresh(),overrides=off(24,25)
  const before=JSON.stringify(s)
  const x=forecast(s,{overrides},day)
  assert.equal(JSON.stringify(s),before)
  assert.equal(x.available,1665)
  assert.equal(x.rests,2)
  assert.equal(x.study.length,10)
  assert.equal(x.final,'2026-12-30')
  assert.equal(x.combined,2)
  assert.deepEqual(x.papers.map(d=>d.date),['2026-12-27','2026-12-29'])
  assert.equal(new Set(x.study.flatMap(d=>d.topics)).size,19)
  const after=restore(replan(s,{overrides},day))
  assert.deepEqual(calendar(after,day).days,x.days)
  const rows=x.days.map(d=>({day:d,plan:plan(after,x.calendar,catalog,d)}))
  const events=calendarEvents(rows,{time:'10:00',now:when(day)})
  assert.equal(events.length,10)
  assert.ok(events.every(e=>!Object.hasOwn(overrides,e.date)))
  const result=simulate({overrides,errors:5})
  assert.equal(result.totals.paper,2)
  assert.equal(result.totals.lab,24)
  assert.deepEqual(openSkills(result.s),[])
  for(const date of Object.keys(overrides)){
    const row=result.dated.find(d=>d.day===date)
    assert.equal(row.id,'rest')
    assert.deepEqual(row.planned,[])
    assert.equal(row.work,0)
    assert.equal(row.total,0)
    assert.ok(!result.s.log[date])
  }
})
test('Placement moves to the first study day. The prior active day still supplies a peer review across a break',()=>{
  const s=restore(replan(fresh(),{overrides:off(19,21)},day))
  assert.equal(agenda(s,day).total,0)
  assert.equal(agenda(s,day).next,undefined)
  const tomorrow=plus(day,1),later=plus(day,3)
  const t=ready(s,tomorrow)
  assert.equal(agenda(t,tomorrow).next.key,'test/placement')
  assert.equal(calendar(t,tomorrow).today.studyIndex,0)
  const u=ready(t,later)
  const expected=agenda(ready(fresh(),tomorrow),tomorrow)
  assert.deepEqual(agenda(u,later).tasks.filter(x=>x.spaced).map(x=>x.key),expected.tasks.filter(x=>x.spaced).map(x=>x.key))
  assert.ok(agenda(u,later).tasks.some(x=>x.spaced))
})
test('Exam eve and paper dates move to real study dates. Shortened paper slots are identified in advance',()=>{
  const x=forecast(fresh(),{overrides:{...off(30),'2026-12-28':45}},day)
  assert.deepEqual(x.papers.map(d=>[d.date,d.full]),[['2026-12-26',true],['2026-12-28',false]])
  assert.equal(x.final,'2026-12-29')
  const s=restore(replan(fresh(),{overrides:x.profile.overrides},day))
  const later=ready(s,'2026-12-28')
  const d=calendar(later,'2026-12-28').today
  const p=agenda(later,'2026-12-28')
  assert.equal(d.title,'Short practice')
  assert.equal(d.short,true)
  assert.equal(p.tasks.some(x=>x.kind==='paper'),false)
  assert.ok(p.groups.every(g=>!/sit rehearsal|compare the two papers/i.test(g.title)))
  const [event]=calendarEvents([{day:d,plan:p}],{time:'18:00',now:when(day)})
  assert.equal(event.title,'AZ-400 · Short practice')
  assert.equal(event.length,45)
  assert.equal(agenda(ready(s,'2026-12-31'),'2026-12-31').next.key,'outside/details')
  const back=changeDateBudget(s.profile,'2026-12-30',180)
  assert.deepEqual(back,{'2026-12-28':45})
  assert.throws(()=>changeDateBudget(s.profile,day,7))
  assert.throws(()=>changeDateBudget(s.profile,'x',30))
})
test('Moving an upcoming goal later or earlier does not restart the check or rewrite previous days',()=>{
  const now='2026-12-23'
  let s=ready(replan(mark(fresh(),'test/placement',{count:10},day),{overrides:off(21)},day),now)
  const old=calendar(s,now)
  for(const goal of ['2027-01-03','2026-12-28','2026-12-27','2026-12-24','2026-12-31']){
    s=restore(replan(s,{goal},now))
    const result=calendar(s,now)
    assert.deepEqual(result.days.slice(0,4),old.days.slice(0,4))
    assert.ok(!agenda(s,now).tasks.some(x=>x.key==='test/placement'))
    assert.equal(result.days.at(-1).date,plus(goal,-1))
    assert.equal(result.days.at(-1).id,'final')
  }
  assert.ok(validCalendarCode('flow+runner+config'))
  assert.ok(validCalendarCode('revisit/3.5'))
  for(const id of ['','final+flow','flow+flow','revisit/7.9','revisit/constructor','__proto__',1,['a']]){
    assert.equal(validCalendarCode(id),false)
    const profile={...s.profile,fixed:{start:day,days:[id]}}
    assert.throws(()=>pack({...s,profile}))
  }
  const dated={...s.profile,fixed:{start:day,days:['rest']}}
  assert.throws(()=>pack({...s,profile:dated}))
})
test('A missed or shortened first day keeps one starting check and its targeted follow-up',()=>{
  const date='2026-12-21'
  const key='test/placement'
  for(const first of [15,30,180]){
    const p=fresh()
    const next=ready(replan(p,{overrides:{[day]:first,...off(20)}},day),date)
    const c=calendar(next,date)
    const all=c.days.map(d=>plan(next,c,catalog,d)).flatMap(p=>p.tasks.filter(t=>t.key===key))
    assert.deepEqual(all.map(t=>t.date),[date])
    assert.equal(agenda(next,date).next.key,key)
    const optional=restore(defer(next,key,date))
    const tomorrow=plus(date,1)
    assert.ok(agenda(optional,date).optional.some(t=>t.key===key))
    assert.ok(!agenda(ready(optional,tomorrow),tomorrow).tasks.some(t=>t.key===key))
    let t=when(date)
    let s=begin(next,all[0].options,t)
    const {id,rows}=s.active
    for(const [i,row] of rows.entries()){
      if(i)s=editSession(s,id,{jump:i},++t)
      s=editSession(s,id,{question:row.id,answer:questions[row.id].correct,confidence:i===0?0:2,check:true},++t)
    }
    s=restore(finish(s,id,++t))
    assert.deepEqual(agenda(next,date).tasks.map(t=>t.key),agenda(s,date).tasks.map(t=>t.key))
    assert.equal(agenda(s,date).tasks.find(t=>t.id==='target').options.pair.from,rows[0].id)
    assert.ok(!agenda(ready(s,tomorrow),tomorrow).tasks.some(t=>t.key===key))
  }
})
test('A learner starting on a rehearsal or exam eve keeps that day reserved',()=>{
  for(const date of ['2026-12-27','2026-12-28','2026-12-29','2026-12-30']){
    const s=ready(fresh(),date)
    assert.ok(!agenda(s,date).tasks.some(t=>t.key==='test/placement'))
  }
})
test('A compressed 3h plan protects deployment practice and keeps adaptive review available',()=>{
  for(const errors of [0,2,3,5,7]){
    const {s,dated,totals}=simulate({overrides:off(24,25),errors})
    assert.ok(s.done['release/refunds'])
    assert.ok(s.done['write/rolling'])
    assert.equal(totals.lab,24)
    assert.equal(totals.incident,19)
    assert.equal(totals.paper,2)
    assert.equal(openSkills(s).length,0)
    for (const {day,id} of dated) {
      if(id==='final')continue
      assert.ok(s.plans[day].due.length<=5)
      assert.ok(s.plans[day].cards.length<=4)
    }
  }
})
test('A 90-minute rehearsal day leaves spare minutes for checking answers',()=>{
  const date='2026-12-27'
  const s=ready(replan(fresh(),{overrides:{[date]:90}},day),date)
  const p=agenda(s,date)
  assert.deepEqual(p.tasks.map(x=>x.key),['paper/a'])
  assert.equal(p.total,80)
  assert.ok(p.optional.length)
})
test('Taking a future day off preserves an in-progress lesson and supports undo, even during a session',()=>{
  const date='2026-12-22'
  const s=restore(begin(ready(fresh(),date),{topic:'3.4',limit:4},when(date)))
  const before=calendar(s,date)
  const busy=restore(replan(s,{overrides:off(23,24,25)},date))
  assert.deepEqual(calendar(busy,date).days.slice(0,4),before.days.slice(0,4))
  assert.deepEqual(busy.plans[date],s.plans[date])
  assert.deepEqual(busy.active.rows,s.active.rows)
  const paused=restore(replan(busy,{overrides:off(22,23,24,25)},date))
  assert.equal(agenda(paused,date).total,0)
  assert.deepEqual(paused.active.rows,s.active.rows)
  const back=restore(replan(paused,{overrides:{}},date))
  assert.deepEqual(calendar(back,date).days,before.days)
  assert.equal(budget(back.profile,date),180)
})
test('Moving the date or switching topic order after an hour of work does not assign a second session',()=>{
  for(const date of ['2026-12-20','2026-12-21','2026-12-22','2026-12-24','2026-12-27']){
    const {s}=simulate({skip:Array.from({length:12},(_,i)=>i).filter(i=>plus(day,i)>=date),checkBackup:false})
    let current=ready(s,date,when(date))
    for(let i=0;i<5;i++){
      const task=agenda(current,date).next
      if(!task)break
      current=mark(current,task.key,{},date)
      if(task.kind==='paper')break
    }
    const previous=agenda(current,date)
    const keys=p=>p.tasks.map(t=>[t.key,t.time,!!t.completed])
    for(const changes of [{goal:'2027-01-03'},{priority:'balanced'},{goal:'2027-01-03',priority:'balanced'}]){
      const updated=restore(replan(current,changes,date))
      const after=agenda(updated,date)
      assert.deepEqual(keys(after),keys(previous),date)
      assert.equal(after.finished,previous.finished)
      assert.equal(after.remaining,previous.remaining)
      assert.equal(calendar(updated,date).days.filter(d=>d.id==='a').length,1)
    }
  }
})
test('Every arrangement of the twelve days is finite, leaves exam day empty of study, and respects time limits',()=>{
  // Exhaust all 4,096 on/off calendars. Exercise a selection of complete
  // daily plans across both priority orders and three time budgets.
  for(let mask=0;mask<4096;mask++){
    const s=initial(day)
    const active=Array.from({length:12},(_,i)=>i).filter(i=>(mask>>i)&1)
    s.profile.overrides=off(...active.map(i=>i+19))
    s.profile.minutes=[15,90,180][mask%3]
    if(mask%2)s.profile.priority='balanced'
    const r=calendar(s,day)
    assert.equal(r.studyDays,12-active.length)
    assert.equal(r.days.filter(d=>d.id==='rest').length,active.length)
    assert.equal(r.days.length,12)
    if(r.studyDays)assert.equal(new Set(r.days.flatMap(d=>d.topics)).size,19)
    if(r.studyDays>=4)assert.equal(r.days.filter(d=>d.id!=='rest').at(-1).id,'final')
    assert.ok(r.days.every(d=>validCalendarCode(dayCode(d))))
    if(mask%23===0||mask===4095){
      for(const d of r.days){
        const p=plan(s,r,catalog,d)
        assert.equal(!p.next,d.id==='rest')
        assert.ok(p.total<=budget(s.profile,d.date))
      }
      const eve=route(s.profile,'2026-12-31')
      assert.equal(eve.today.id,'exam')
      assert.deepEqual(plan(s,eve,catalog).tasks.map(t=>t.key),['outside/details'])
    }
  }
})
test('Open study repeats from a fresh period. Old scheduled breaks do not repeat',()=>{
  let s=replan(fresh(),{goal:''},day)
  s=ready(s,'2026-12-21')
  const changes={overrides:off(24,25),priority:'balanced'}
  const preview=previewProfile(s,changes,'2026-12-21')
  s=restore(replan(s,changes,'2026-12-21'))
  assert.deepEqual(s.profile.fixed,preview.fixed)
  assert.equal(calendar(s,day).studyDays,10)
  const later=calendar(s,plus(day,12))
  assert.equal(later.studyDays,12)
  assert.equal(later.today.id,'flow')
})
