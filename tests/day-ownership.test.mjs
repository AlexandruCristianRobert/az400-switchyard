import test from 'node:test'
import itinerary from '../src/data/itinerary.json' with {type:'json'}
import assert from 'node:assert/strict'
import {ready,initial,mark,begin,editSession,finish,setDraft,replan,defer} from '../src/core/state.mjs'
import {recordAttempt} from '../src/core/memory.mjs'
import {questions,catalog} from '../src/core/planner.mjs'
import {budget,plus} from '../src/core/dates.mjs'
import {route,plan,calendarRows} from '../src/core/route.mjs'
import {skillMap} from '../src/route/skills.mjs'
import {pack,readBackup} from '../src/core/backup.mjs'

const first='2026-12-19',second=plus(first,1)
const morning=d=>Date.parse(d+'T09:00:00')
const fresh=(day=first)=>ready(initial(day),day,morning(day))
const clean=s=>readBackup(pack(s)).state
const all=(s,now=first)=>calendarRows(s,route(s.profile,now),catalog)
const yaml=(s,now=first)=>skillMap(s,all(s,now),now).skills.find(t=>t.id==='3.4')
const forKey=(p,k)=>[...p.tasks,...p.optional].find(t=>t.key===k)
const miss=(s,topic)=>{
  const id=Object.values(questions).find(q=>q.topic===topic&&q.group==='library').id
  return {...s,records:{...s.records,[id]:recordAttempt(null,{right:false,confidence:2},first)}}
}
const writeCard=(s,date,edit=first)=>setDraft(s,'recall/3.4/'+date,
  {order:[0,1,2,3,4],index:0,rights:0,text:'Check the condition'},
  {title:'YAML',url:'#/recall/3.4/'+date},false,edit)
const grade=(s,t)=>{
  let stamp=morning(first)
  s=begin(s,{key:t.key,title:t.title,...t.options},stamp)
  const {id,rows}=s.active
  for(const [index,x] of rows.entries()){
    if(index)s=editSession(s,id,{jump:index},++stamp)
    s=editSession(s,id,{question:x.id,answer:questions[x.id].correct,confidence:2,check:true},++stamp)
  }
  return finish(s,id,++stamp)
}

test('Forecast reserves each activity once across regular, short, holiday and long schedules',()=>{
  for(const goal of ['2026-12-24','2026-12-31','2027-01-31',''])for(const minutes of [15,90,180,240]){
    const s=initial(first)
    Object.assign(s.profile,{minutes,goal,overrides:{'2026-12-25':0}})
    const r=route(s.profile,first)
    const rows=calendarRows(s,r,catalog)
    const keys=rows.flatMap(row=>row.plan.tasks.map(x=>x.key))
    assert.equal(new Set(keys).size,keys.length)
    for(const i of [0,Math.floor(rows.length/2),rows.length-2]){
      const {day,plan:p}=rows[i]
      assert.deepEqual(plan(s,r,catalog,day),p)
      assert.ok(p.total<=budget(s.profile,day.date))
    }
  }
})

test('One completed YAML exercise removes exactly its own duration from remaining time',()=>{
  for(const goal of ['2026-12-31','2027-01-31']){
    const s=fresh()
    s.profile.goal=goal
    const before=yaml(s)
    for(const key of ['lab/join','brief/3.4-08']){
      const slots=before.days.flatMap(x=>x.tasks.filter(t=>t.key===key))
      assert.equal(slots.length,1)
      const after=yaml(mark(s,key,{count:2,hits:2},first))
      assert.equal(after.total,before.total)
      assert.equal(before.remaining-after.remaining,slots[0].time)
    }
  }
})

test('Work actually missed in the past can still get a catch-up slot',()=>{
  const s=ready(fresh(),second,morning(second))
  const rows=all(s,second)
  assert.ok(rows[0].plan.tasks.some(t=>t.key==='lab/join'))
  assert.ok(rows[1].plan.tasks.some(t=>t.key==='lab/join'&&t.late))
  assert.ok(!rows.slice(2).some(x=>x.plan.tasks.some(t=>t.key==='lab/join')))
})

test('Early drafts and completions keep their recall deck on adaptive days as the weakest skill changes',()=>{
  for(const date of ['2026-12-27','2026-12-28','2026-12-29','2026-12-30'])for(const done of [false,true]){
    let s=fresh()
    const preview=all(s).find(x=>x.day.date===date).plan
    const t=[...preview.tasks,...preview.optional].find(t=>t.kind==='recall')
    assert.ok(t)
    assert.equal(t.url,'#/recall/'+t.id+'/'+date)
    if(done)s=mark(s,t.key,{hits:2,count:2},first)
    else {
      const order=Array.from({length:itinerary.lessons[t.id].recall},(_,i)=>i)
      s=setDraft(s,t.key,{order,index:0,rights:0},{title:t.title,url:t.url},false,first)
    }
    const next=t.topic==='3.5'?'3.4':'3.5'
    s=clean(ready(miss(s,next),date,morning(date)))
    const p=plan(s,route(s.profile,date),catalog)
    assert.equal(s.plans[date].recall,t.id)
    assert.equal(s.plans[date].weak,next)
    assert.ok(forKey(p,t.key))
    assert.equal(!!forKey(p,t.key).completed,done)
    assert.equal([...p.tasks,...p.optional].filter(row=>row.kind==='recall').length,1)
  }
})

test('A previous draft never fixes an untouched day, while a draft from today protects its session',()=>{
  const base=ready(fresh(),second,morning(second))
  const change=s=>clean(replan(s,{priority:'balanced'},second))
  assert.equal(route(change(base).profile,second).today.id,'source')
  const yesterday=writeCard(base,first)
  assert.equal(route(change(yesterday).profile,second).today.id,'source')
  const today=writeCard(base,second,second)
  assert.equal(route(change(today).profile,second).today.id,'runner')
  for(const day of [first,second]){
    const guide=setDraft(base,'guide/3.4',{index:1},{title:'YAML',url:'#/guide/3.4'},false,day)
    assert.equal(guide.last.day,day)
    assert.equal(route(change(guide).profile,second).today.id,day===first?'source':'runner')
    const quiz=begin(base,{topic:'3.4',limit:3},morning(day))
    assert.equal(route(change(quiz).profile,second).today.id,day===first?'source':'runner')
  }
})

test('Changing the default time preserves historical budgets and the actual completed placement',()=>{
  let s=fresh()
  const t=all(s)[0].plan.next
  s=clean(ready(grade(s,t),second,morning(second)))
  const before=all(s,second)[0].plan
  assert.ok(forKey(before,'test/placement').completed)
  for(const minutes of [30,240,180]){
    const after=clean(replan(s,{minutes},second))
    const [yesterday,today]=all(after,second)
    assert.equal(yesterday.plan.minutes,180)
    assert.deepEqual(yesterday.plan,before)
    assert.equal(today.plan.minutes,minutes)
    assert.deepEqual(after.history,s.history)
    s=after
  }
  const restart=initial(first)
  restart.profile.overrides={[first]:0,[second]:60}
  const moved=replan(ready(restart,plus(first,2)),{goal:'2027-01-03',minutes:30},plus(first,2))
  assert.equal(budget(moved.profile,first),0)
  assert.equal(budget(moved.profile,second),60)
  assert.equal(budget(moved.profile,plus(first,2)),30)
})

test('Finishing a deliberately deferred item cannot displace completed tasks from the main plan',()=>{
  for(const key of ['test/placement','incident/3.4']){
    let s=defer(fresh(),key,first)
    let before=all(s)[0].plan
    const t=before.optional.find(t=>t.key===key)
    assert.ok(t.deferred)
    for(const k of ['peer/peer-3.2-a','syntax/jobs','guide/3.2']){
      if(before.tasks.some(x=>x.key===k))s=mark(s,k,{hits:1,count:1},first)
    }
    before=all(s)[0].plan
    assert.ok(before.finished)
    s=key==='test/placement'?grade(s,t):mark(s,key,{hits:2,count:2},first)
    const after=all(s)[0].plan
    assert.equal(after.finished,before.finished)
    assert.deepEqual(after.tasks.map(x=>x.key),before.tasks.map(x=>x.key))
    assert.ok(after.optional.some(x=>x.key===key&&x.completed&&x.deferred))
    assert.ok(all(defer(s,key,first))[0].plan.tasks.some(x=>x.key===key&&x.completed))
  }
})
