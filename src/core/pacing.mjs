import {completeAnswer,questions} from './planner.mjs'

// A practice aid for Switchyard's own 40-decision, 80-minute papers.
// Store only counts at regular points. No reading-time or focus tracking.
export const firstPass=72
export const checkpoints=Array.from({length:8},(_,i)=>(i+1)*9)
const minute=60000
export const filled=a=>a.rows.filter(r=>completeAnswer(questions[r.id],r.answer)).length
const passed=(a,now)=>checkpoints.filter(m=>a.started+m*minute<=now).length

// The previous state was in effect until this action, including gaps while
// the tab was closed. A response at precisely 09:00 belongs to the next split.
export function takeSplits(a,now){
  if(!a.deadline||!a.splits)return a
  const gap=passed(a,now)-a.splits.length
  if(gap<0)return {...a,splits:a.splits.slice(0,gap)}
  if(!gap)return a
  return {...a,splits:[...a.splits,...Array(gap).fill(filled(a))]}
}
export function validSplits(a,final){
  if(a.showPace!=null&&(!a.deadline||typeof a.showPace!=='boolean'))return false
  if(a.splits==null)return true // A saved rehearsal from before the guide.
  return !!a.deadline&&Array.isArray(a.splits)&&a.splits.length<=checkpoints.length&&
    (!final||a.splits.length===passed(a,a.finished))&&
    a.splits.every(n=>Number.isSafeInteger(n)&&n>=0&&n<=a.rows.length)
}

export function runningGuide(a,now=Date.now()){
  const complete=filled(a)
  const open=a.rows.length-complete
  const seconds=Math.max(0,Math.ceil((a.deadline-now)/1000))
  const left=Math.max(0,Math.ceil((a.started+firstPass*minute-now)/1000))
  const target=checkpoints.find(m=>now<a.started+m*minute)
  const count=target?Math.ceil(a.rows.length*target/firstPass):a.rows.length
  const each=open?Math.floor((left||seconds)/open):0
  return {complete,open,seconds,left,target,count,each}
}

export function timeline(result) {
  if(!result.deadline||!result.splits)return []
  const total=result.rows.length
  const end=Math.min(result.deadline,Math.max(result.started,result.finished))
  const at=(end-result.started)/minute
  const points=result.splits.map((n,i)=>({at:checkpoints[i],n,target:total*checkpoints[i]/firstPass}))
  const final={at,n:filled(result),target:total*Math.min(at/firstPass,1),final:true}
  if(points.at(-1)?.at===at)points.pop()
  return [{at:0,n:0,target:0},...points,final]
}
