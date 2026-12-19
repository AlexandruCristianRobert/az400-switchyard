import {questions,domains,topicBy,pct,isRight,completeAnswer} from './questions.mjs'
import {mark,setDraft} from './state.mjs'
import {localDay,plus} from './dates.mjs'
import {reflective} from './reflection.mjs'

export const guessed=row=>row.confidence!=null&&row.confidence<2
export const repair=reflective
export const confidentMiss=row=>!row.right&&!row.blank&&row.confidence===2
export const tagsFor=row=>[
  row.blank?'Incomplete':row.right?'Correct':confidentMiss(row)?'Confident miss':'Incorrect',
  row.flag&&'Flagged',guessed(row)&&(row.confidence===0?'Guess':'Unsure')
].filter(Boolean)
export const groups=[
  ['review','For review',repair],
  ['blind','Confident misses',confidentMiss],
  ['wrong','Missed',x=>!x.right],
  ['guess','Unsure',guessed],
  ['flag','Flagged',x=>x.flag],
  ['all','All',()=>true]
]
export function summary(result) {
  const {rows,hits}=result
  const topics={}
  for(const row of rows) {
    const topic=questions[row.id].topic
    if(!topics[topic]) topics[topic]={...topicBy[topic],seen:0,correct:0,risk:0,misses:0,guessed:0,blind:0,flagged:0}
    const t=topics[topic]
    t.seen++
    if(row.right) t.correct++
    else t.misses++
    if(guessed(row)) t.guessed++
    if(confidentMiss(row)) t.blind++
    if(row.flag) t.flagged++
    if(repair(row)) t.risk+=confidentMiss(row)?6:row.blank?3:!row.right?5:guessed(row)?4:1
  }
  const scores=domains.map(d=>{
    const related=rows.filter(row=>questions[row.id].topic[0]===d.id)
    return {...d,hits:related.filter(x=>x.right).length,total:related.length}
  }).filter(x=>x.total)
  const target=Object.values(topics).filter(t=>t.risk>0)
    .sort((a,b)=>b.risk-a.risk||b.blind-a.blind||Number(b.domain==='3')-Number(a.domain==='3'))[0]
  return {scores,target,count:rows.length,hits,percent:pct(hits,rows.length),
    review:rows.filter(repair).length,blanks:rows.filter(r=>r.blank).length,
    unsureRight:rows.filter(x=>x.right&&guessed(x)).length,
    blind:rows.filter(confidentMiss).length}
}
export const reflectionKey=r=>'reflect/'+r.id
export function failedRetries(s,result) {
  const key=reflectionKey(result)
  const failed=(s.done[key]||s.drafts[key])?.failed||[]
  return result.rows.filter(row=>failed.includes(row.id))
}
export function reflection(s,result) {
  const checked=s.drafts[reflectionKey(result)]?.seen||[]
  const next=result.rows.find(x=>repair(x)&&!checked.includes(x.id))
  return {checked,next}
}
export function acknowledge(s,sessionId,id,answer=null,day=localDay()) {
  const result=s.history.find(x=>x.id===sessionId)
  if(!result) return s
  const row=result.rows.find(r=>r.id===id)
  const key=reflectionKey(result)
  if(!row||!repair(row)||s.done[key]) return s
  const {checked}=reflection(s,result)
  if(checked.includes(id)) return s
  if(answer&&!completeAnswer(questions[id],answer)) return s
  const seen=[...checked,id]
  const prior=s.drafts[key]||{}
  const correct=!!answer&&isRight(questions[id],answer)
  const failed=[...(prior.failed||[]),...(answer&&!correct?[id]:[])]
  const hits=(prior.hits||0)+Number(correct)
  const retried=(prior.retried||0)+Number(!!answer)
  const outcome={hits,retried,...(failed.length?{failed}:{})}
  const complete=result.rows.every(r=>!repair(r)||seen.includes(r.id))
  // A correct immediate retry earns a pause, never retention or a changed
  // score. An old debrief must not postpone a newer error on the same item.
  const record=s.records[id]
  const latest=s.history.find(h=>h.rows.some(r=>r.id===id&&!r.blank))
  if(correct&&!row.blank&&!row.right&&record&&!record.right&&record.due<=day&&latest===result&&
    !s.active?.rows?.some(r=>r.id===id&&r.checked)) {
    const records={...s.records,[id]:{...record,due:plus(day,1),repaired:day}}
    let plans=s.plans
    const current=plans[day]
    if(current?.due.includes(id)&&!s.done['review/'+day]&&s.active?.key!=='review/'+day)
      plans={...plans,[day]:{...current,due:current.due.filter(q=>q!==id)}}
    s={...s,records,plans}
  }
  return complete?mark(setDraft(s,key,null),key,{count:seen.length,...outcome},day):
    setDraft(s,key,{seen,...outcome},{url:'#/report/'+sessionId+'/review',title:'Review '+result.title})
}
