import {sequences} from './sequences.mjs'
import {practical} from './practicals.mjs'
import {cases,questions,shuffled} from './planner.mjs'
import activities from '../data/activities.json' with {type:'json'}
import pins from '../data/pins.json' with {type:'json'}

// Index the actual activity IDs in teaching order. Supporting proposals not
// used in the eight teaching days are reserved for later transfer practice.
const forUnit=id=>sequences[id]?
  [...sequences[id].work.flat().map(([key])=>key),'peer/peer-'+sequences[id].revisit]:[]
const course=Object.keys(sequences).flatMap(forUnit)
const surplus=Object.keys(activities.peer).map(id=>'peer/'+id).filter(key=>!course.includes(key))
const units=day=>[day.id,...(day.combined||[])].flatMap(forUnit)
const byTopic=(key,topic)=>practical(key)?.topic===topic
export const adaptiveDay=day=>['repair','revisit','a','b'].includes(day.id)
export const suggestedFocus=day=>day.topics[0]||({a:'3.5',repair:'3.8',b:'3.4',final:'3.4'}[day.id]||'3.4')
const material=Object.values(questions).filter(q=>q.group==='library')

// Keep urgent misses in the due queue. A targeted set should also create
// opportunities to transfer a rule to unseen questions in other weak skills.
export function practiceFocus(s,day,risks,due=[]) {
  if(!risks.length)return
  const prior=Object.entries(s.done).filter(([k,r])=>k.startsWith('target/')&&r.topic&&k.slice(7)<day.date)
    .sort(([a],[b])=>b.localeCompare(a)).slice(0,6).map(([,r])=>r.topic)
  const pool=risks.map(t=>{
    const remaining=material.filter(q=>q.topic===t.id&&!due.includes(q.id))
    const unseen=remaining.filter(q=>!s.records[q.id]).length
    const eligible=remaining.filter(q=>s.records[q.id]?.due<=day.date&&s.records[q.id].day<day.date).length
    const recent=prior.indexOf(t.id)
    const exposure=prior.filter(id=>id===t.id).length
    const need=(t.risk+Math.min(t.blind,2))/Math.sqrt(4+t.seen+(t.practicals||0))
    const relevance=t.id.startsWith('3.')&&s.profile.priority==='pipelines'?1.25:1
    const spacing=recent===0?.34:recent===1?.58:recent===2?.8:1
    const choice=1+Math.min(unseen,5)*.12
    return {topic:t.id,available:unseen+eligible,
      rank:need*relevance*spacing*choice/(1+exposure*.55)}
  }).sort((a,b)=>b.rank-a.rank)
  const varied=pool.filter(x=>x.topic!==prior[0]||x.topic!==prior[1])
  const useful=varied.filter(x=>x.available>=3)
  if(useful.length)return useful[0].topic
  // When the only weak skill has had two consecutive practice sets,
  // use the current lesson and let the morning review revisit that skill.
  return varied[0]?.topic
}
export const choiceOfCase=(s,day,weak,reserved)=>{
  if(!adaptiveDay(day)) return
  const chosen=cases.find(x=>s.done['case/'+x.id]?.plannedFor===day.date||
    s.active?.plannedFor===day.date&&s.active.key==='case/'+x.id)
  if(chosen)return chosen.id
  const fresh=cases.filter(x=>!s.done['case/'+x.id]&&!reserved?.has('case/'+x.id)&&s.active?.key!=='case/'+x.id)
  const top=fresh.find(c=>c.ids.some(id=>questions[id].topic===weak))
  const preferred={a:'harbor',repair:'vault',b:'power'}
  return (top||fresh.find(c=>c.id===preferred[day.id])||fresh[0])?.id
}

export function pinDetail(pin) {
  return typeof pin==='string'&&Object.hasOwn(pins,pin)?pins[pin]:null
}
const rows=Object.entries(pins).map(([id,value])=>({id,...value}))
const soleExercises=new Set(rows.filter(r=>!r.ids.length&&r.exercises.length===1).map(r=>r.exercises[0]))
const practicalFirst=new Set(rows.filter(r=>!r.ids.length).map(r=>r.exercises[0]))
export const isOnlyExercise=key=>soleExercises.has(key)
export const needsExercise=key=>practicalFirst.has(key)
export const openSkills=s=>rows.filter(r=>!r.exercises.some(key=>s.done[key])&&!r.ids.some(id=>s.records[id]))

// Keep the subject distribution of the mixed set. Within each subject,
// offer one unseen question per untouched skill before repeating a skill.
// Prefer skills with no other route to applied practice and avoid relying
// on a rehearsal question as a source of teaching material.
export function firstEncounters(s,rng=Math.random) {
  const priority=row=>!row.exercises.length?0:row.exercises.every(k=>k.startsWith('peer/'))?1:
    row.exercises.some(k=>k.startsWith('lab/')||k.startsWith('incident/'))?3:2
  const candidates=shuffled(openSkills(s).filter(r=>r.ids.length),rng)
    .sort((a,b)=>priority(a)-priority(b)||a.ids.length-b.ids.length)
  const preferred=[]
  for(const row of candidates) {
    if(row.ids.some(id=>preferred.includes(id)))continue
    preferred.push(shuffled(row.ids,rng)[0])
  }
  return preferred
}
export function pendingPin(s,due=[]) {
  // Consider a specific lesson first. When every practical example is
  // complete, try unseen standalone questions on the pinned skill.
  for(const id of s.pins||[]) {
    const data=pinDetail(id)
    if(!data) continue
    const action=data.exercises.find(k=>!s.done[k])
    if(action) return {pin:id,action}
    const picks=data.ids.filter(q=>!s.records[q]&&!due.includes(q)).slice(0,3)
    if(picks.length) return {pin:id,picks}
  }
  return {}
}

// The schedule is a morning snapshot. Completing an activity changes the
// progress indicator but cannot cause another item to take its place.
export function unfinished(s,r,risks,carry,skip=[]) {
  const day=r.today
  if(!day.index||['final','exam','past'].includes(day.id)) return []
  const adaptive=adaptiveDay(day)
  const before=r.days.slice(0,day.index).flatMap(units)
  const already=new Set([...units(day),...skip,carry&&'incident/'+carry])
  const prior=r.days.slice(0,day.index).findLast(d=>d.id!=='rest')
  if(sequences[prior?.id]) already.add('peer/peer-'+sequences[prior.id].revisit)
  const weak=risks.map(t=>t.id)
  const gaps=new Set(openSkills(s).flatMap(r=>r.exercises))
  const focus=day.id==='revisit'?day.topics[0]:weak[0]||suggestedFocus(day)
  const pool=Array.from(new Set([...before,...(adaptive?surplus:[])]))
  const max=adaptive?28:10
  // Give a missed lab or a worked example priority over an additional
  // read-through. Within a type, prefer today's weak skill then an older one.
  const rank={lab:1,slot:1,timing:1,rollout:1,paired:1,brief:2,incident:3,assemble:3,compare:3,peer:6}
  return pool.filter(k=>!s.done[k]&&!already.has(k)).map((key,i)=>{
    const info=practical(key)
    const n=weak.indexOf(info.topic)
    const need=info.topic===focus?-10:n>=0?-Math.max(1,5-n):0
    const coverage=gaps.has(key)?needsExercise(key)?-45:-21:0
    return {key,i,score:rank[info.kind]+need+coverage+(s.drafts[key]?-6:0)+(info.topic[0]==='3'&&s.profile.priority==='pipelines'?-0.5:0)}
  }).sort((a,b)=>a.score-b.score||a.i-b.i).slice(0,max).map(x=>x.key)
}

// Before there is a daily record, preview different examples on each of
// the two rehearsal days and the intervening repair day. Personal evidence
// replaces the preview once the learner actually reaches the date.
export function previewPool(day) {
  if(!adaptiveDay(day)) return []
  const indices={a:0,repair:1,b:2}
  const i=indices[day.id]??(day.index%3)
  const extras=surplus.filter((_,index)=>index%3===i)
  const reserves=[
    ['brief/3.2-01','brief/3.6-02','brief/5.1-09'],
    ['brief/3.4-08','brief/3.8-06','brief/5.1-10'],
    ['brief/3.4-07','brief/3.5-06','brief/1.3-07']
  ]
  if(day.id==='revisit'){
    const focus=suggestedFocus(day)
    return [...new Set([...course,...surplus].filter(key=>byTopic(key,focus)).concat(extras))]
  }
  return [extras[0],...reserves[i],...extras.slice(1)]
}
