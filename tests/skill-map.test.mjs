import test from 'node:test'
import assert from 'node:assert/strict'
import {initial,ready,mark,defer} from '../src/core/state.mjs'
import {route,calendarRows} from '../src/core/route.mjs'
import {choices,plus} from '../src/core/dates.mjs'
import {topics,domains,catalog,questions} from '../src/core/planner.mjs'
import {domains as fullDomains} from '../src/core/questions.mjs'
import {recordAttempt} from '../src/core/memory.mjs'
import {skillMap,selectDay,pageSize} from '../src/route/skills.mjs'

const first='2026-12-19'
const prepare=(s=initial(first),today=first)=>{
  s=ready(s,today)
  const r=route(s.profile,today)
  const rows=calendarRows(s,r,catalog)
  return {s,r,rows,...skillMap(s,rows,today)}
}
const yaml=x=>x.skills.find(t=>t.id==='3.4')
const sum=tasks=>tasks.reduce((n,t)=>n+t.time,0)

test('The small schedule index matches all nineteen skills and official weights',()=>{
  const {groups,skills,best}=prepare()
  assert.deepEqual(domains,fullDomains)
  assert.equal(groups.length,5)
  assert.equal(groups[0].id,'3')
  assert.equal(groups[0].items.length,9)
  assert.equal(best,'3.4')
  assert.deepEqual(groups.flatMap(g=>g.items.map(t=>t.id)).sort(),topics.map(t=>t.id))
  assert.equal(skills.length,19)
  assert.ok(skills.every(t=>t.total>0&&t.seen===0&&!t.practicals))
})

test('A calendar is transposed without changing times, order or credit for any task',()=>{
  for(const minutes of choices)for(const priority of ['balanced','pipelines']){
    const s=initial(first)
    Object.assign(s.profile,{minutes,priority,overrides:{'2026-12-24':0,'2026-12-25':0}})
    const {rows,skills}=prepare(s)
    const targeted=rows.flatMap(r=>r.plan.tasks.filter(t=>t.topic))
    const total=skills.reduce((n,t)=>n+t.total,0)
    assert.equal(total,sum(targeted))
    assert.ok(total<rows.reduce((n,r)=>n+r.plan.total,0))
    assert.ok(targeted.every(t=>!['test','case','paper','review','reflect','outside','cards'].includes(t.kind)))
    assert.ok(targeted.every(t=>!(t.kind==='drill'&&t.id==='mix')))
    for(const t of skills){
      assert.equal(t.total,t.remaining)
      assert.equal(t.optional,t.days.reduce((n,x)=>n+x.optional.length,0))
      assert.equal(t.count,t.days.filter(x=>x.minutes>0).length)
      for(const [i,x] of t.days.entries()){
        assert.equal(x.day,rows[i].day)
        assert.deepEqual(x.tasks,rows[i].plan.tasks.filter(z=>z.topic===t.id))
        assert.deepEqual(x.optional,rows[i].plan.optional.filter(z=>z.topic===t.id))
        assert.equal(x.minutes,sum(x.tasks))
        assert.equal(x.optionalMinutes,sum(x.optional))
        if(x.day.id==='rest')assert.equal(x.minutes+x.optionalMinutes,0)
      }
    }
  }
})

test('A single day can be empty, optional only, finished, or still pending',()=>{
  const start=prepare(),skill=yaml(start)
  assert.equal(skill.focus.day.date,first)
  const old=skill.days[0]
  assert.ok(old.optional.length&&old.minutes)
  const moved=prepare(defer(start.s,'incident/3.4',first))
  assert.ok(yaml(moved).days[0].optional.some(t=>t.key==='incident/3.4'&&t.deferred))
  const copy=mark(start.s,'lab/join',{hits:6,count:6},first)
  const progress=yaml(prepare(copy))
  assert.equal(progress.total,skill.total)
  assert.equal(progress.remaining,skill.total-old.tasks.find(t=>t.key==='lab/join').time)
  assert.ok(progress.practicals)
  const finished=old.tasks.reduce((s,t)=>mark(s,t.key,{hits:t.options?.limit||1,count:t.options?.limit||1,topic:t.topic},first),start.s)
  const next=yaml(prepare(finished))
  assert.ok(next.days[0].complete)
  assert.equal(next.focus.day.date,plus(first,1))
  assert.equal(selectDay(next,{date:first},first).selected.day.date,first)
  const short=initial(first)
  short.profile.minutes=15
  const optional=prepare(short).skills.find(t=>!t.total&&t.optional)
  assert.ok(optional)
  assert.ok(selectDay(optional,{},first).selected.optional.length)
})

test('A delayed recall and a new miss are distinct from scheduled practical work',()=>{
  const s=initial(first)
  const ids=Object.values(questions).filter(q=>q.topic==='3.5'&&q.group==='library').map(q=>q.id)
  const hit=recordAttempt(null,{right:true,confidence:2},first)
  const today=plus(first,1)
  s.records[ids[0]]=recordAttempt(hit,{right:true,confidence:2},today)
  s.records[ids[1]]=recordAttempt(null,{right:false,confidence:2},today)
  const {best,skills}=prepare(s,today)
  const t=skills.find(t=>t.id===best)
  assert.equal(best,'3.5')
  assert.deepEqual([t.seen,t.correct,t.retained,t.missed,t.blind],[2,1,1,1,1])
  assert.equal(t.practicals,undefined)
  const past=yaml(prepare(s,today))
  assert.ok(past.total>past.remaining)
  assert.ok(past.focus.day.date>=today)
})

test('Select a nearby date within each window and clamp stale page numbers after edits',()=>{
  const s=initial(first)
  s.profile.goal='2027-01-31'
  const {skills,rows}=prepare(s)
  assert.equal(rows.length,43)
  for(const t of skills){
    const reached=[]
    for(let i=0;i<4;i++){
      const {page,pageCount,list,selected}=selectDay(t,{page:i},first)
      assert.equal(page,i)
      assert.equal(pageCount,4)
      assert.ok(list.length<=pageSize)
      reached.push(...list.map(x=>x.day.date))
      if(list.some(x=>x.minutes||x.optional.length))assert.ok(list.includes(selected))
      else assert.equal(selected,undefined)
    }
    assert.deepEqual(reached,rows.map(r=>r.day.date))
    assert.equal(selectDay(t,{page:47},first).page,3)
    assert.equal(selectDay(t,{page:-50},first).page,0)
  }
  const last=yaml(prepare(initial(first),'2026-12-31'))
  const exam=selectDay(last,{page:3,date:first},first)
  assert.equal(exam.page,0)
  assert.equal(exam.selected,undefined)
  assert.equal(last.total+last.optional,0)
})

test('Unused days off and an undated plan always have a valid calendar window',()=>{
  const s=initial(first)
  s.profile.goal=''
  s.profile.overrides=Object.fromEntries(Array.from({length:12},(_,i)=>[plus(first,i),0]))
  const x=prepare(s)
  assert.equal(x.rows.length,12)
  assert.ok(x.skills.every(t=>!selectDay(t,{},first).selected))
  const current=plus(first,20)
  const future=prepare(s,current)
  assert.equal(future.rows.length,12)
  assert.equal(future.rows[0].day.date,plus(first,12))
  assert.ok(future.skills.some(t=>t.remaining))
})
