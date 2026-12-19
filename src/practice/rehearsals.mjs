import {forms,questions,topicBy,domains} from '../core/questions.mjs'
import {summary,reflection,repair,confidentMiss,guessed,failedRetries} from '../core/results.mjs'
import {causes} from '../core/reflection.mjs'
import {related,coaching} from '../coach/index.mjs'
import {localDay} from '../core/dates.mjs'

export const paperIds=['a','b']
export const containsAnswer=r=>r.rows.some(row=>!row.blank)
export const reportLink=(r,n)=>'#/report/'+r.id+(n?'/q-'+n:'')
export const compareLink=(result=null)=>'#/practice/rehearsals'+(result?'/'+result.id:'')

export function paperChoice(s,form,id){
  const runs=s.history.filter(r=>r.form===form&&r.deadline).reverse()
  const first=runs.find(containsAnswer)||runs[0]
  const result=runs.find(r=>r.id===id)||first
  if(!result)return {form,runs,slots:forms[form].length}
  const reviewed=!!s.done['reflect/'+result.id]
  const details=summary(result)
  const left=reviewed?0:Math.max(0,details.review-reflection(s,result).checked.length)
  return {form,runs,result,first:result===runs[0],primary:result===first,details,
    attempted:containsAnswer(result),left,elapsed:Math.max(0,(result.finished-result.started)/60000)}
}

function laterSuccess(s,paper,id) {
  const prior=s.history.indexOf(paper)
  const newResult=s.history.slice(0,prior).find(h=>h.rows.some(row=>row.id===id&&!row.blank))
  const later=newResult?.rows.find(row=>row.id===id)
  if(later)return later.right&&later.confidence===2&&!later.flag&&!failedRetries(s,newResult).includes(later)
  const r=s.records[id]
  // An old ordinary practice report may have fallen out of retained history.
  return !!(r&&r.day>localDay(paper.finished)&&r.right&&r.confidence===2&&!r.uncertain)
}

const risk=({row,retry})=>retry?8:confidentMiss(row)?7:!row.right&&!row.blank?6:guessed(row)&&row.right?4:row.blank?3:1
export const priorityNote=item=>item.retry?'Missed on retry':confidentMiss(item.row)?'Confident miss':
  item.row.blank?'Incomplete':!item.row.right?'Incorrect':guessed(item.row)?'Unsure but correct':'Flagged'
const byPriority=(a,b)=>risk(b)-risk(a)||b.report.finished-a.report.finished||a.number-b.number

// Compare one saved run per paper. Preserve the observed counts even if
// later practice means the learner no longer needs a particular follow-up.
export function comparePapers(s,selected={}) {
  const papers=paperIds.map(form=>paperChoice(s,form,selected[form]))
  const available=papers.filter(p=>p.result)
  const scores=domains.map(d=>({...d,counts:papers.map(p=>p.details?.scores.find(x=>x.id===d.id))}))
  const byTopic=new Map()
  const byCause=Object.entries(causes).map(([id,cause])=>({id,...cause,items:[]}))
  let resolved=0
  for(const p of available) {
    const report=p.result
    const failed=failedRetries(s,report)
    for(const [i,row] of report.rows.entries()){
      if(!repair(row))continue
      const topic=questions[row.id].topic
      const item={form:p.form,report,row,number:i+1,topic,retry:failed.includes(row)}
      if(row.cause)byCause.find(c=>c.id===row.cause)?.items.push(item)
      if(!p.attempted)continue
      if(!byTopic.has(topic))byTopic.set(topic,{...topicBy[topic],misses:[],open:[]})
      const entry=byTopic.get(topic)
      if(!row.blank&&!row.right)entry.misses.push(item)
      if(laterSuccess(s,report,row.id))resolved++
      else entry.open.push(item)
    }
  }
  const topics=[...byTopic.values()].map(t=>({...t,
    repeated:new Set(t.misses.map(x=>x.form)).size===2,
    open:t.open.sort(byPriority)
  }))
  const repeats=topics.filter(t=>t.repeated).sort((a,b)=>b.misses.length-a.misses.length)
  const ranked=topics.filter(t=>t.open.length).sort((a,b)=>
    Number(b.open[0].retry)-Number(a.open[0].retry)||
    Number(b.repeated)-Number(a.repeated)||
    risk(b.open[0])-risk(a.open[0])||b.open.length-a.open.length||
    Number(b.domain==='3')-Number(a.domain==='3')||byPriority(a.open[0],b.open[0]))
  const excluded=new Set([...(s.active?.rows||[]).map(r=>r.id),...available.flatMap(p=>p.result.rows.map(r=>r.id))])
  const prompts=ranked.slice(0,3).map(t=>{
    const item=t.open[0]
    const tip=coaching(item.row.id)
    const fresh=related(item.row.id,{limit:100}).find(id=>!s.records[id]&&!excluded.has(id))
    if(fresh)excluded.add(fresh)
    return {...item,name:t.name,tip,fresh,repeated:t.repeated}
  })
  const reasons=byCause.filter(r=>r.items.length).sort((a,b)=>b.items.length-a.items.length)
  return {papers,available,scores,repeats,prompts,reasons,resolved}
}
