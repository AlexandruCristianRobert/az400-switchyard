import {test} from 'node:test'
import assert from 'node:assert/strict'
import {plan,route,activityUrl,scenes} from '../src/core/route.mjs'
import {sequences} from '../src/core/sequences.mjs'
import activities from '../src/data/activities.json' with {type:'json'}
import {summaries} from '../scripts/activities.mjs'
import {catalog} from '../src/core/catalog.mjs'
import {shorts} from '../src/learn/objectives.mjs'
import {initial,ready,mark,defer} from '../src/core/state.mjs'
import {topics,extra} from '../src/core/questions.mjs'
import {firstGoal,plus,choices} from '../src/core/dates.mjs'
import {calendarEvents,asCalendar,validStart} from '../src/core/ical.mjs'

const date='2026-12-19'
const fresh=()=>ready(initial(date),date)
const rows=s=>{
  const r=route(s.profile,date)
  return r.days.map(day=>({day,plan:plan(s,r,catalog,day)}))
}
test('The schedule and search use real titles and skills, with zero drift',()=>{
  assert.deepEqual(activities,summaries,'Refresh scripts/activities.mjs after changing a title or skill')
  const s=fresh()
  const primary=rows(s).slice(0,8)
  const list=primary.flatMap(({plan:p})=>[...p.tasks,...p.optional])
  for(const item of list) {
    if(item.options) continue
    const url=activityUrl(item)
    assert.ok(url.startsWith('#/'))
    assert.ok(!url.includes('undefined'),url)
    if(activities[item.kind]) assert.deepEqual({topic:item.topic,title:item.title},summaries[item.kind][item.id])
  }
  for(const [kind,ids] of Object.entries({
    incident:topics.map(t=>t.id),lab:Object.keys(catalog.labs),brief:shorts.map(x=>x.id),
    compare:Object.keys(activities.compare),assemble:Object.keys(activities.assemble)
  })){
    const actual=list.filter(x=>x.kind===kind).map(x=>x.id).sort()
    assert.deepEqual(actual,ids.sort(),kind)
  }
  assert.deepEqual(scenes.map(x=>x.id),Object.keys(sequences))
  const core=primary.flatMap(x=>x.plan.tasks)
  for(const key of ['slot','paired','timing','rollout','lab/gh-token','lab/gh-oidc','lab/gh-needs','lab/gh-review']) {
    assert.equal(core.filter(x=>x.key===key).length,1,key)
  }
  assert.deepEqual(primary[0].plan.tasks.slice(0,4).map(x=>x.key),
    ['test/placement','incident/3.4','lab/join','assemble/jobs'])
  assert.ok(primary.slice(1).every(x=>x.plan.tasks.some(t=>t.spaced)))
})
test('Completion and a single deferral preserve the remainder and the budget',()=>{
  let s=fresh()
  const r=route(s.profile,date)
  const before=plan(s,r,catalog)
  for(const task of before.tasks) {
    assert.equal(plan(s,r,catalog).next.key,task.key)
    s=mark(s,task.key,{topic:task.topic,count:task.options?.limit||1},date)
  }
  const done=plan(s,r,catalog)
  assert.equal(done.remaining,0)
  assert.equal(done.next,undefined)
  assert.ok(done.groups.every(g=>g.complete))
  for(const minutes of choices) {
    s.profile.minutes=minutes
    const p=plan(s,r,catalog)
    assert.ok(p.total<=minutes)
    assert.equal(p.tasks.length,new Set(p.tasks.map(t=>t.key)).size)
  }
  s=fresh()
  const key=before.tasks[1].key
  s=defer(s,key,date)
  assert.ok(plan(s,r,catalog).optional.find(t=>t.key===key).deferred)
  assert.deepEqual(plan(defer(s,key,date),r,catalog).tasks,before.tasks)
})
test('A later teaching day makes room for due work and unfinished pins',()=>{
  let s=fresh()
  const tomorrow=plus(date,1)
  s.pins=['3.1-04']
  for(const x of extra.slice(0,13)) s.records[x.id]={right:false,day:date,due:date,confidence:2}
  s=ready(s,tomorrow)
  const calendar=route(s.profile,tomorrow)
  const p=plan(s,calendar,catalog)
  assert.equal(p.next.kind,'review')
  assert.ok(p.tasks.some(t=>t.kind==='incident'&&t.id==='3.3'))
  assert.ok(p.tasks.some(t=>t.pinned&&t.key==='brief/3.1-04'))
  assert.ok(p.tasks.some(t=>t.late))
  assert.ok(p.total<=180)
  assert.equal(s.plans[tomorrow].due.length,12)
})
test('The calendar reserves local study dates, excludes the exam and respects a short day',()=>{
  const s=fresh(),time='18:15',now=Date.parse(date+'T09:00:00')
  s.profile.overrides['2026-12-22']=30
  const days=rows(s)
  const events=calendarEvents(days,{time,now})
  assert.equal(events.length,12)
  assert.ok(events.every(e=>e.date<firstGoal))
  assert.equal(events[0].start,'20261219T181500')
  assert.ok(events[3].length<=30)
  assert.ok(events.at(-1).length<=45)
  assert.equal(calendarEvents(days,{time,now:Date.parse(date+'T18:16:00')}).length,11)
  assert.equal(calendarEvents(days,{time:'24:00',now}).length,0)
  assert.equal(validStart('23:59'),true)
  const href='https://example.test/az400-switchyard/?code=omit#/route'
  const snapshot=asCalendar(events,{href,alert:true,now})
  const unfolded=snapshot.replace(/\r\n /g,'')
  assert.equal(unfolded.match(/BEGIN:VEVENT/g).length,12)
  assert.equal(unfolded.match(/TRIGGER:-PT10M/g).length,12)
  assert.ok(unfolded.endsWith('END:VCALENDAR\r\n'))
  assert.ok(!unfolded.includes('omit'))
  assert.ok(!unfolded.includes('20261231'))
  assert.ok(!unfolded.includes('undefined'))
  assert.ok(unfolded.includes('URL:https://example.test/az400-switchyard/#/day/2026-12-21'))
  for(const line of snapshot.split('\r\n')) assert.ok(Buffer.byteLength(line,'utf8')<=75,line)
  assert.equal(asCalendar(events,{href,now}).includes('VALARM'),false)
  assert.throws(()=>asCalendar(events,{href:'file:///C:/test/index.html'}))
  assert.throws(()=>asCalendar([],{href}))
  const changed=asCalendar([{...events[0],goal:'Fix 🚦, validate; then\nretest \\ deploy'}],{href,now})
  assert.match(changed.replace(/\r\n /g,''),/Fix 🚦\\, validate\\; then\\nretest \\\\ deploy/)
})
