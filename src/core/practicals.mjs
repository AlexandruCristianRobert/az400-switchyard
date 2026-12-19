import activities from '../data/activities.json' with {type:'json'}
import {missions} from '../release/material.mjs'
import {workshopFor} from '../author/draft.mjs'
import {designFor} from '../designer/draft.mjs'
import {referenceFor,lookupURL} from '../reference/library.mjs'
import {catalog} from './planner.mjs'

const modes={
  paired:['Trace two pipeline runs','3.4',12,'trace'],
  timing:['Trace a variable through YAML','3.4',12,'timing'],
  rollout:['Control a canary release','3.5',12,'rollout'],
  slot:['Swap the booking service','3.5',15,'slot']
}
const simple={compare:['compare',5],assemble:['build',6],brief:['brief',5],peer:['review/peer',4]}
export function practical(key) {
  if(typeof key!=='string') return null
  const [kind,id,other]=key.split('/')
  if(other!==undefined) return null
  let info
  if(Object.hasOwn(modes,key)) {
    const [title,topic,time,path]=modes[key]
    info={topic,title,time,url:'#/'+path}
  } else if(kind==='write') {
    const lesson=workshopFor(id)
    if(lesson)info={topic:lesson.topic,title:lesson.title,time:lesson.minutes,url:'#/write/'+id}
  } else if(kind==='designer') {
    const design=designFor(id)
    if(design)info={topic:design.topic,title:design.title,time:design.minutes,url:'#/'+key}
  } else if(kind==='lookup') {
    const item=referenceFor(id)
    if(item)info={topic:item.topic,title:item.title,time:3,url:lookupURL(id)}
  } else if(kind==='release') {
    const mission=missions.find(x=>x.id===id)
    if(mission)info={topic:mission.topic,title:mission.title,time:mission.time,url:'#/release/'+id}
  } else if(kind==='incident'&&Object.hasOwn(catalog.stories,id))
    info={topic:id,title:catalog.stories[id].title,time:18,url:'#/investigate/'+id}
  else if(kind==='lab'&&Object.hasOwn(catalog.labs,id)) {
    const lab=catalog.labs[id]
    info={topic:lab.topic,title:lab.title,time:lab.minutes,url:'#/lab/'+id}
  }
  else if(Object.hasOwn(simple,kind)&&Object.hasOwn(activities[kind],id)) {
    const [path,time]=simple[kind]
    info={...activities[kind][id],time,url:'#/'+path+'/'+id}
  }
  if(!info) return null
  return {...info,kind,key,retry:'#/retry/'+key}
}

function reason(kind,r) {
  if(kind==='write'&&r.assisted)return 'You used help in the blank editor. Start the last file again and try writing it from memory.'
  if(kind==='incident'&&r.transfer===false) return 'The changed scenario caught you out. Which constraint was different?'
  if(kind==='lab'&&r.assisted) return r.revealed?'You opened the worked solution. Try a fresh file with the same requirements.':
    'You used a hint last time. Test whether you can explain and write the fix unaided.'
  if(r.hits!=null&&r.hits<r.count) {
    switch(kind) {
      case 'peer':return r.verdict?'You judged the proposal correctly. Check the reason that supports that decision.':'Reconsider the proposal and which requirement decides it.'
      case 'brief':return 'Use the worked example to find the constraint that changes the second decision.'
      case 'paired':return 'Distinguish a trigger that never queues a run from a job that runs or gets skipped.'
      case 'timing':return 'Trace the variable value at expansion time, at job start and just before a task runs.'
      case 'compare':return 'Which single detail changes the correct decision? Explain both cases before checking.'
      case 'designer':return 'Rebuild the graph and predict how the final run changes before looking at the timeline.'
      case 'lookup':return 'Find the requirement that rules out your first choice. Check a short reference if you need it.'
      case 'incident':return 'One or more decisions took another try. Identify the evidence before making a change.'
      case 'slot':return 'Predict the effective settings and the live version before you complete each swap.'
      case 'rollout':return 'Compare the candidate and the baseline separately. Apply the first matching gate.'
      case 'release':return 'Check the review notes for decisions that needed correction. Trace the tested package into the live traffic sample.'
      default:return 'Try the task again and explain your decision before checking.'
    }
  }
  if(r.assisted) return 'You used help on this activity. Try it once from memory.'
  return ''
}

export function evidenceFor(s) {
  const items=[]
  for(const [key,r] of Object.entries(s.done)) {
    const item=practical(key)
    if(!item) continue
    const issue=reason(item.kind,r)
    const risk=!issue?0:r.transfer===false||r.hits===0?4:r.assisted&&r.hits===r.count?1:2
    items.push({...item,record:r,issue,risk,active:!!s.redo?.[key]})
  }
  return items
}
export function practiceQueue(s) {
  return evidenceFor(s).filter(x=>x.issue||x.active).sort((a,b)=>
    Number(b.active)-Number(a.active)||b.risk-a.risk||a.record.day.localeCompare(b.record.day)||a.key.localeCompare(b.key))
}

// A fresh draft does not rewrite the old attempt or its first-try fields.
// The previous outcome remains visible until another round is completed.
export function beginRetry(s,key,day,{discard=false}={}) {
  const item=practical(key)
  if(!item||!s.done[key]||(s.redo?.[key]&&!discard)) return s
  const drafts={...s.drafts}
  delete drafts[key]
  return {...s,drafts,redo:{...s.redo,[key]:day},last:{key,title:item.title,url:item.url}}
}
