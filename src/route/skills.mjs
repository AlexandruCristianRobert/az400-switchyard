import {domains,topics} from '../core/planner.mjs'
import {statsFor,weak} from '../core/memory.mjs'

const minutes=tasks=>tasks.reduce((total,t)=>total+t.time,0)
const selectable=x=>x.tasks.length||x.optional.length
export const pageSize=12
export const indexOfPage=index=>Math.floor(index/pageSize)

// Use the same day snapshots and task objects as the agenda. A mixed set,
// paper or review has no single focus, so it contributes to no skill total.
// The timestamp on a completed task is independent of its assigned date.
export function skillMap(s,rows,today) {
  const stats=statsFor(s)
  const skills=topics.map(t=>{
    const relevant=task=>task.topic===t.id
    const days=rows.map(({day,plan})=>{
      const tasks=plan.tasks.filter(relevant)
      const optional=plan.optional.filter(relevant)
      const pending=tasks.filter(x=>!x.completed)
      return {day,tasks,optional,minutes:minutes(tasks),pending:minutes(pending),
        complete:!!tasks.length&&!pending.length,optionalMinutes:minutes(optional)}
    })
    const main=days.filter(x=>x.minutes)
    const extras=days.flatMap(x=>x.optional)
    const next=days.find(x=>x.day.date>=today&&x.pending)
    const focus=next||main.find(x=>x.day.date>=today)||
      days.find(x=>x.day.date>=today&&selectable(x))||main.at(-1)||days.findLast(selectable)
    const remaining=days.filter(x=>x.day.date>=today).reduce((sum,x)=>sum+x.pending,0)
    return {...stats[t.id],days,total:days.reduce((sum,x)=>sum+x.minutes,0),
      count:main.length,remaining,optional:extras.length,focus}
  })
  const groups=domains.map(d=>({...d,items:skills.filter(t=>t.domain===d.id)}))
    .sort((a,b)=>Number(b.id==='3')-Number(a.id==='3'))
  const best=weak(s)[0]?.id||rows.find(x=>x.day.date>=today&&x.day.topics.length)?.day.topics[0]||'3.4'
  return {skills,groups,best}
}

export function selectDay(skill,pick,today) {
  const fallback=skill.focus||skill.days.find(d=>d.day.date===today)||skill.days[0]
  const pageCount=Math.ceil(skill.days.length/pageSize)
  const page=Number.isInteger(pick.page)?
    Math.min(pageCount-1,Math.max(0,pick.page)):indexOfPage(fallback.day.index)
  const list=skill.days.slice(page*pageSize,(page+1)*pageSize)
  const selected=list.find(x=>x.day.date===pick.date&&selectable(x))||
    list.find(x=>x===skill.focus)||list.find(x=>x.pending)||list.find(x=>x.minutes)||list.find(selectable)
  return {page,pageCount,list,selected}
}
