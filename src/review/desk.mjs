import {questions,topicBy} from '../core/questions.mjs'
import {dueIds,priority} from '../core/memory.mjs'
import {catalog} from '../core/catalog.mjs'
import {buildBy,comparisonBy} from '../labs/fragment.mjs'
import {peerURL,proposals} from './proposals.mjs'
import {objectives} from '../assessment/objectives.mjs'
import {missions} from '../release/material.mjs'
import {workshopFor} from '../author/draft.mjs'
import {designFor} from '../designer/draft.mjs'
import {referenceFor,lookupURL} from '../reference/library.mjs'

export function notebookEntry(key) {
  const q=questions[key]
  if(q) return {title:q.prompt,topic:q.topic,question:key}
  const [kind,id]=key.split('/')
  const item={
    incident:()=>({title:catalog.stories[id]?.title,url:'#/investigate/'+id,topic:id}),
    lab:()=>({title:catalog.labs[id]?.title,url:'#/lab/'+id,topic:catalog.labs[id]?.topic}),
    assemble:()=>({title:buildBy[id]?.title,url:'#/build/'+id,topic:buildBy[id]?.topic}),
    compare:()=>({title:comparisonBy[id]?.title,url:'#/compare/'+id,topic:comparisonBy[id]?.topic}),
    peer:()=>({title:proposals[id]?.subject,url:peerURL(id),topic:proposals[id]?.topic}),
    rollout:()=>({title:'Control a canary release',url:'#/rollout',topic:'3.5'}),
    paired:()=>({title:'Trace two pipeline runs',url:'#/trace',topic:'3.4'}),
    timing:()=>({title:'Variable timing',url:'#/timing',topic:'3.4'}),
    slot:()=>({title:'Swap the booking service',url:'#/slot',topic:'3.5'}),
    release:()=>({title:missions.find(x=>x.id===id)?.title,url:'#/release/'+id,topic:'3.5'}),
    write:()=>({title:workshopFor(id)?.title,url:'#/write/'+id,topic:workshopFor(id)?.topic}),
    designer:()=>({title:designFor(id)?.title,url:'#/designer/'+id,topic:designFor(id)?.topic}),
    lookup:()=>({title:referenceFor(id)?.title,url:lookupURL(id),topic:referenceFor(id)?.topic}),
    brief:()=>({title:objectives.find(x=>x.id===id)?.title,url:'#/brief/'+id,topic:id?.split('-')[0]})
  }
  return Object.hasOwn(item,kind)?item[kind]():{title:'Study rule'}
}
export const practiced=(s,id)=>s.records[id]||null
export function queue(s,day) {
  const due=dueIds(s.records,day)
  const ids=Object.keys(s.records).filter(id=>questions[id]).sort((a,b)=>priority(s.records[b])-priority(s.records[a])||
    s.records[a].due.localeCompare(s.records[b].due))
  const blanks=new Set()
  const flagged=new Set()
  const visited=new Set()
  for(const result of s.history) for(const row of result.rows) {
    if(visited.has(row.id)) continue
    visited.add(row.id)
    if(row.blank) blanks.add(row.id)
    if(row.flag) flagged.add(row.id)
  }
  return {due,blind:ids.filter(id=>!s.records[id].right&&s.records[id].confidence===2),
    misses:ids.filter(id=>!s.records[id].right),unsure:ids.filter(id=>s.records[id].uncertain),
    flagged:[...flagged],blanks:[...blanks],upcoming:ids.filter(id=>s.records[id].due>day).sort((a,b)=>
      s.records[a].due.localeCompare(s.records[b].due))}
}
export function activityScores(s) {
  const grouped={}
  for(const [key,value] of Object.entries(s.done)){
    const [kind,id]=key.split('/')
    const topic=value.topic||(['incident','guide','recall'].includes(kind)?id:null)
    if(topic&&topicBy[topic]){
      const group=grouped[topic]??={}
      ;(group[kind]??=[]).push(value)
    }
  }
  return grouped
}
export function plannedReviewOptions(plan,ids) {
  const scheduled=plan.tasks.find(t=>t.kind==='review'&&!t.completed)
  const ordered=scheduled?.options?.ordered
  if(ordered?.length&&ordered.every(id=>ids.includes(id)))
    return {key:scheduled.key,ordered,title:scheduled.title}
  return {ordered:ids.slice(0,10),title:'Due for review'}
}
