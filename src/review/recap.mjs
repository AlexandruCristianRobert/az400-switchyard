import {formatDay,validDay,localDay} from '../core/dates.mjs'
import {questions,topicBy,lessonBy} from '../core/questions.mjs'
import {coaching,related} from '../coach/index.mjs'
import {evidenceFor} from '../core/practicals.mjs'
import {catalog} from '../core/catalog.mjs'
import {appliedPrompt} from './applied.mjs'
import {contrasts} from '../dialect/examples.mjs'
import {side,platforms} from '../dialect/model.mjs'

const byNewest=(a,b)=>b.localeCompare(a)
const guideSource=source=>typeof source==='string'?{url:source,label:'Read the reference'}:source
export function recapDays(s,now) {
  const values=[
    ...s.history.map(h=>localDay(h.finished)),
    ...Object.values(s.records).map(r=>r.day),
    ...Object.values(s.oral).map(r=>r.day),
    ...Object.values(s.syntax||{}).map(r=>r.day),
    ...Object.values(s.done).map(r=>r.day)
  ]
  return [...new Set(values.filter(d=>validDay(d)&&d<=now))].sort(byNewest)
}
const contextOnly=r=>r.blank||!r.checked
const concern=r=>{
  if(r.retryMissed)return [115,'Missed retry']
  if(!r.right)return r.confidence===2?[90,'Confident miss']:[80,'Incorrect']
  if(r.uncertain||r.confidence!=null&&r.confidence<2)return [60,'Unsure']
  if(r.flag)return [55,'Flagged']
  if(r.corrected&&!r.retained)return [45,'Recent correction']
  return [10,'Recall check']
}
function fromQuestion(s,id,r,blocked) {
  const c=coaching(id)
  if(!c||blocked.has(id)||!Object.hasOwn(questions,id))return null
  const [urgency,label]=concern(r)
  const {topic,concept,check,url,action,advice}=c
  const follow=related(id,{exclude:[...blocked],records:s.records,limit:1})[0]
  return {key:id,id,topic,concept,day:r.day,urgency,label,url,action,advice,
    follow,source:questions[id].source,prompt:check.prompt,answer:check.answer}
}
function fromPractice(s,item){
  const {key,title:concept,topic,kind,url,record,issue}=item
  const label=issue?(record.assisted?'Used help':'Try again'):'Recall check'
  const common={key,topic,concept,label,url,action:'Reopen the activity',day:record.day,urgency:issue?70:15}
  if(kind==='lab') {
    const lab=catalog.labs[key.split('/')[1]]
    return {...common,prompt:'Which rule would you apply? '+lab.objective,answer:lab.rule,source:lab.sources[0]}
  }
  if(kind==='incident'){
    const story=catalog.stories[topic]
    return {...common,prompt:story.recall.prompt,answer:story.recall.model,source:story.sources[0]}
  }
  const cue=appliedPrompt(s,item)
  return cue?{...common,...cue,source:guideSource(cue.source)}:null
}

// One small oral check per concept. A miss outranks a correct answer.
// Within a group, make room for a different topic before repeating one.
function choose(pool,notes,limit) {
  const list=[],seen=new Set(),used=new Set()
  const rank=c=>c.urgency+(notes[c.key]?3:0)-(seen.has(c.topic)?19:0)
  while(list.length<limit&&pool.length){
    pool.sort((a,b)=>rank(b)-rank(a)||byNewest(a.day,b.day)||a.key.localeCompare(b.key))
    const entry=pool.shift()
    if(used.has(entry.prompt))continue
    used.add(entry.prompt)
    seen.add(entry.topic)
    list.push(entry)
  }
  return list
}

// A dated recap uses the last submitted answer on that date. It does not
// retroactively mark it correct when a later session improves the score.
export function recap(s,date='',today=localDay()) {
  const days=recapDays(s,today)
  const blocked=new Set(s.active?.rows?.map(r=>r.id))
  const rows=new Map()
  for(const result of s.history) {
    const day=localDay(result.finished)
    if(day>today||date&&day!==date)continue
    const key='reflect/'+result.id
    const failed=(s.done[key]||s.drafts[key])?.failed||[]
    for(const row of result.rows){
      if(contextOnly(row)||rows.has(row.id)||blocked.has(row.id))continue
      rows.set(row.id,{...row,day,retryMissed:failed.includes(row.id)})
    }
  }
  for(const [id,r] of Object.entries(s.records)) {
    if(r.day>today||date&&r.day!==date||blocked.has(id)||r.blank)continue
    if(!date||!rows.has(id))rows.set(id,{...r,flag:rows.get(id)?.flag,retryMissed:rows.get(id)?.retryMissed&&rows.get(id).day===r.day})
  }
  const questionsForDay=[...rows].map(([id,r])=>fromQuestion(s,id,r,blocked)).filter(Boolean)
  const practicals=evidenceFor(s).filter(x=>x.record.day<=today&&(!date||x.record.day===date))
  const items=practicals.map(item=>fromPractice(s,item)).filter(Boolean)
  const oral=[]
  for(const [key,r] of Object.entries(s.oral)) {
    if(r.day>today||date&&r.day!==date)continue
    const [topic,index]=key.split('-')
    const lesson=lessonBy[topic],card=lesson?.recall[index]
    if(card)oral.push({key:'oral/'+key,prompt:card.prompt,answer:card.answer,concept:topicBy[topic].name,
      day:r.day,label:r.right?'Recall check':'Revisit',urgency:r.right?6:51,source:guideSource(lesson.source),
      topic,action:'Study the guide',url:'#/guide/'+topic})
  }
  const syntax=[]
  for(const [k,r] of Object.entries(s.syntax||{})){
    if(r.day>today||date&&date!==r.day)continue
    const {id,dest,source}=side(k)
    const item=contrasts.find(x=>x.id===id)
    if(!item)continue
    syntax.push({key:'syntax/'+k,concept:item.title,topic:item.topic,day:r.day,urgency:r.right?8:71,
      label:r.right?'YAML recall':'YAML to revisit',url:'#/syntax/see/'+id,action:'Compare the two files',
      prompt:platforms[dest]+' · '+item[dest].cue,answer:item[dest].answer+' in '+platforms[dest]+'. Compare with '+
        item[source].answer+' in '+platforms[source]+'.',advice:item.caution,source:item[dest].source})
  }
  const cards=choose([...questionsForDay,...items,...oral,...syntax],s.notes,5)
  const records=[...rows.values()]
  const correct=records.filter(r=>r.right).length
  const assisted=practicals.filter(x=>x.record.assisted).length
  const independent=practicals.filter(x=>!x.issue).length
  const uncertain=records.filter(r=>r.right&&(r.uncertain||r.confidence!=null&&r.confidence<2)).length
  const confidentMiss=records.filter(r=>!r.right&&r.confidence===2).length
  return {date,days,cards,correct,uncertain,confidentMiss,answered:rows.size,assisted,oral:oral.length,
    practicals:practicals.length,syntax:syntax.length,independent,topics:new Set(cards.map(x=>x.topic)).size}
}
export const titleForRecap=date=>date?formatDay(date,true,true):'All study days'

export function plainReview(report) {
  const parts=['SWITCHYARD    /    AZ-400','Personal review · '+titleForRecap(report.date),
    'For practice before the exam. Keep this sheet outside the exam.','',
    'SAY YOUR ANSWER FIRST','']
  report.cards.forEach((card,i)=>parts.push((i+1)+'. '+card.concept,card.prompt,''))
  parts.push('CHECK YOUR REASONING','')
  report.cards.forEach((card,i)=>{
    parts.push((i+1)+'. '+card.topic+' · '+card.concept,card.answer)
    if(card.advice)parts.push(card.advice)
    if(card.source?.url)parts.push(card.source.url)
    parts.push('')
  })
  return parts.join('\n')
}
