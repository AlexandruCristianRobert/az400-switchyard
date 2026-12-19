import {openSkills} from '../core/refresh.mjs'
import {questions} from '../core/planner.mjs'
import {practical} from '../core/practicals.mjs'

export const catchupTitle='Quick catch-up'
export const windows=[5,10,20]
const format={brief:'Short lesson',peer:'Peer review',lab:'YAML lab',paired:'Trace',timing:'Trace',
  rollout:'Simulation',slot:'Simulation',incident:'Investigation'}

// This is an optional choice, independent of the schedule. Rank the gaps
// behind us first, then today's topics. A pin overrides chronological order.
// The caller passes only the objectives left visible by the learner's filters.
export function catchup(s,calendar,visible,minutes) {
  if(!windows.includes(minutes))throw Error('Choose a catch-up length.')
  const allowed=new Set(visible)
  const {today,days}=calendar
  const previous=new Set(days.filter(d=>d.date<today.date).flatMap(d=>d.topics))
  const priority=row=>s.pins?.includes(row.id)?0:previous.has(row.topic)?1:
    today.topics.includes(row.topic)?2:s.profile.priority==='pipelines'&&row.topic.startsWith('3.')?3:4
  const rows=openSkills(s).filter(row=>allowed.has(row.id))
  const plan=s.plans[today.date]
  const reserved=new Set([...(plan?.picks||[]),...(plan?.sweep||[]),...(s.active?.rows||[]).map(row=>row.id)])
  const offers=[]
  const candidates=[]
  for(const row of rows) {
    const rank=priority(row)
    const pool=row.ids.filter(id=>!reserved.has(id)&&!s.records[id]&&questions[id]?.group==='library')
    if(pool.length)candidates.push({row,rank,pool})
    for(const key of row.exercises){
      const p=practical(key)
      if(!p||p.time>minutes||s.done[key])continue
      offers.push({rank,task:row.id,item:p,resume:!!s.drafts[key],label:format[p.kind]})
    }
  }
  // Prefer one decision per topic before returning to another task in the
  // same topic. Shared questions can cover more than one objective.
  candidates.sort((a,b)=>a.rank-b.rank||a.row.exercises.length-b.row.exercises.length||a.pool.length-b.pool.length)
  const chosen=[],topics=new Set(),used=new Set()
  for(const repeat of [false,true])for(const {row,pool} of candidates){
    if(chosen.length>=Math.floor(minutes/2))break
    if(!repeat&&topics.has(row.topic)&&!s.pins?.includes(row.id))continue
    if(pool.some(id=>used.has(id)))continue
    const id=pool[0]
    chosen.push({id,task:row.id,topic:row.topic})
    topics.add(row.topic)
    used.add(id)
  }
  // A second option is a single exercise, never a list to finish on top of
  // the questions. Prefer unfinished work, then hands-on pipeline practice.
  const linked=new Set(chosen.map(x=>x.task))
  const order={lab:0,paired:1,timing:1,slot:1,rollout:1,incident:2,brief:3,peer:4}
  offers.sort((a,b)=>a.rank-b.rank||Number(b.resume)-Number(a.resume)||
    Number(linked.has(a.task))-Number(linked.has(b.task))||
    order[a.item.kind]-order[b.item.kind]||a.item.time-b.item.time)
  return {chosen,exercise:offers[0],time:chosen.length*2}
}
