import {objectives} from '../assessment/objectives.mjs'
import {bridgeTeams} from '../assessment/bridge-teams.mjs'
import {bridgePipelines} from '../assessment/bridge-pipelines.mjs'
import {bridgeOps} from '../assessment/bridge-ops.mjs'
import {lessonBy,questions} from '../core/questions.mjs'
import {setDraft,mark} from '../core/state.mjs'

export {objectives}
export const objectiveBy=Object.fromEntries(objectives.map(x=>[x.id,x]))
export const shorts=[...bridgeTeams,...bridgePipelines,...bridgeOps].map(x=>({...x,topic:objectiveBy[x.id].topic}))
export const shortBy=Object.fromEntries(shorts.map(x=>[x.id,x]))
export const shortKey=id=>'brief/'+id
const simulations={
  '3.4-01':['paired'],'3.4-03':['paired'],'3.4-04':['timing'],
  '3.5-01':['rollout'],'3.5-04':['slot'],'3.5-07':['rollout','slot'],'3.6-04':['slot']
}
export const objectiveLinks=o=>[
  ...(shortBy[o.id]?[{kind:'brief',id:o.id}]:[]),
  ...(simulations[o.id]||[]).map(id=>({kind:'sim',id})),
  ...o.activities
]

export function evidence(s,item) {
  const {kind,id}=item
  if(kind==='term') return ''
  if(kind==='question') {
    const row=s.records[id]
    return row?(!row.right||row.uncertain?'repair':row.retained?'retained':'tried'):''
  }
  const done=s.done[kind==='sim'?id:kind+'/'+id]
  if(!done) return ''
  if(kind==='guide') return 'read'
  if(kind==='incident') return done.transfer&&done.hits===done.count?'tried':'repair'
  if(kind==='lab') return done.assisted?'helped':'tried'
  return done.hits!==done.count?'repair':done.assisted?'helped':'tried'
}
export function activityLevel(s,o) {
  const levels=objectiveLinks(o).map(item=>evidence(s,item))
  return ['repair','retained','tried','helped','read'].find(x=>levels.includes(x))||'open'
}
export const levels={open:'Not started',read:'Guide read',tried:'Practised',helped:'With help',repair:'Revisit',retained:'Recalled'}
export function selectObjectives(s,{scope='',query='',status='',shortOnly=false}={}) {
  const words=query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const list=[]
  for(const item of objectives) {
    if(scope&&scope!==item.topic&&scope!==item.topic[0]) continue
    const short=shortBy[item.id]
    if(!short&&shortOnly) continue
    const level=activityLevel(s,item)
    const pinned=!!s.pins?.includes(item.id)
    if(status==='pins'&&!pinned||status==='untested'&&!['open','read'].includes(level)||status==='miss'&&level!=='repair') continue
    if(status==='unfinished'&&s.done[shortKey(item.id)]) continue
    if(words.length) {
      const match=[item.id,item.title,item.lesson,item.source.label,short?.title,short?.example,short?.task,short?.exhibit,
        ...item.activities.map(x=>x.kind==='question'?questions[x.id].skill:x.id)].join(' ').toLowerCase()
      if(!words.every(x=>match.includes(x))) continue
    }
    list.push({item,short,level,pinned})
  }
  return list
}
export function togglePin(s,id) {
  if(!Object.hasOwn(objectiveBy,id)) return s
  const pins=s.pins||[]
  return {...s,pins:pins.includes(id)?pins.filter(x=>x!==id):[...pins,id]}
}
export function guideLink(o,id) {
  const n=lessonBy[id].steps.findIndex(x=>x.title===o.lesson)
  return '#/guide/'+id+(n>=0?'/'+(n+1):'')
}
export const newBrief=()=>({started:false,answers:[null,null],checked:false,help:false})
export function updateBrief(s,x,a) {
  const key=shortKey(x.id),d=s.drafts[key]||newBrief()
  let next=d
  if(!d.started&&a.type==='begin') next={...d,started:true}
  if(d.started&&!d.checked) {
    if(a.type==='help') next={...d,help:true}
    if(a.type==='select'&&[0,1].includes(a.field)&&[0,1,2].includes(a.index))
      next={...d,answers:d.answers.map((v,i)=>i===a.field?a.index:v)}
    if(a.type==='check'&&d.answers.every(Number.isInteger)) {
      const hits=d.answers.filter((n,i)=>n===x.fields[i].correct).length
      next={...d,checked:true}
      s=mark(s,key,{topic:x.topic,count:2,hits,assisted:d.help,firstHits:s.done[key]?.firstHits??hits})
    }
  }
  if(a.type==='reset'&&d.checked) next={...newBrief(),started:true}
  if(next===d) return s
  return setDraft(s,key,next,{title:x.title,url:'#/brief/'+x.id},a.type==='reset')
}
