import {service} from './service.mjs'
import {pipelines} from './pipelines.mjs'

export const experience='https://learn.microsoft.com/en-us/credentials/support/exam-duration-exam-experience#accessing-microsoft-learn-during-your-certification-exam'
export const learnHome='https://learn.microsoft.com/en-us/'
export const learnSearch=query=>learnHome+'search/?terms='+encodeURIComponent(query)
export const drills=[
  [pipelines[0],service[0],pipelines[1]],
  [service[1],pipelines[2],service[2]],
  [pipelines[3],service[3],pipelines[4]],
  [service[4],pipelines[5],service[5]]
]
export const library=drills.flat()
export const referenceFor=id=>library.find(item=>item.id===id)
export const lookupKey=id=>'lookup/'+id
export const lookupURL=id=>'#/practice/reference/'+id
export function nextReference(s,id){
  const round=drills.find(rows=>rows.some(x=>x.id===id))
  if(!round)return null
  const unfinished=round.filter(x=>x.id!==id&&(!s.done[lookupKey(x.id)]||s.redo?.[lookupKey(x.id)]))
  return unfinished.find(x=>s.drafts[lookupKey(x.id)]?.phase!=='held')||unfinished[0]||null
}
export function lookupResult(s,item){
  const key=lookupKey(item.id)
  const d=s.drafts[key],r=s.done[key]
  const active=!!s.redo?.[key]
  const label=active?'Retry in progress':r?r.hits?(r.used?'Correct with reference':'Correct from memory'):'Review this decision':
    d?.phase==='held'?'Set aside':d?'Resume':'Start'
  return {key,record:r,draft:d,label,active,complete:!!r&&!active}
}

export const targetSeconds=90
export const emptyLookup=()=>({phase:'ready',selected:null,started:null,elapsed:0,used:false,clue:false})
const validTime=n=>Number.isSafeInteger(n)&&n>=0&&n<=Number.MAX_SAFE_INTEGER
export function validLookup(id,d){
  if(!referenceFor(id)||!d||typeof d!=='object'||Array.isArray(d))return false
  const props=Object.keys(emptyLookup())
  if(Object.keys(d).length!==props.length||props.some(k=>!Object.hasOwn(d,k)))return false
  if(!['open','held','paused','checked'].includes(d.phase))return false
  if(typeof d.used!=='boolean'||typeof d.clue!=='boolean'||(d.clue&&!d.used)||!validTime(d.elapsed))return false
  if(d.phase==='open'?!validTime(d.started):d.started!==null)return false
  return d.selected===null?d.phase!=='checked':Number.isInteger(d.selected)&&d.selected>=0&&d.selected<4
}
export function elapsedMs(d,now=Date.now()){
  const more=d.started===null?0:Math.max(0,now-d.started)
  return Math.min(Number.MAX_SAFE_INTEGER,d.elapsed+more)
}
export function elapsedLabel(ms) {
  const full=Math.floor(ms/1000)
  return full>=3600?'60+ min':Math.floor(full/60)+':'+String(full%60).padStart(2,'0')
}
export function referenceSummary(s){
  const result={total:library.length,tried:0,correct:0,used:0,found:0,recalled:0,held:0,resume:null}
  const entries=library.map(item=>({...lookupResult(s,item),item}))
  for(const {record:r,draft:d} of entries){
    if(d?.phase==='held')result.held++
    if(!r)continue
    result.tried++
    result.correct+=r.hits
    result.used+=Number(r.used)
    result.found+=Number(r.used&&r.hits===1)
    result.recalled+=Number(!r.used&&r.hits===1)
  }
  result.resume=(entries.find(x=>x.draft?.phase==='open')||entries.find(x=>x.draft?.phase==='paused')||
    entries.find(x=>!x.complete&&x.draft?.phase!=='held')||entries.find(x=>!x.complete))?.item||null
  return result
}
