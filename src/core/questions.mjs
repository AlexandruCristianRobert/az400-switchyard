import bank from '../data/bank.json' with {type:'json'}
import lessons from '../data/lessons.json' with {type:'json'}
import {items} from '../assessment/index.mjs'
import {extensions} from '../extensions/index.mjs'

const keyed=(list,key='id')=>Object.fromEntries(list.map(x=>[x[key],x]))
export const domains=bank.domains
export const topics=bank.themes.map(t=>({id:t.id,name:t.name,domain:t.domain}))
export const topicBy=keyed(topics)
export const lessonBy=keyed(lessons,'theme')
export const cases=bank.studies
const caseBy=keyed(cases)
export const forms=Object.fromEntries(['placement','a','b'].map(id=>[id,items.filter(x=>x.form===id).map(x=>x.id)]))
export const extra=bank.questions.map(q=>({
  id:q.id, topic:q.th, skill:q.t, level:q.level||'core', kind:q.kind, exhibit:q.exhibit, rows:q.rows,
  prompt:q.q, options:q.o.map((label,i)=>({label,feedback:q.why?.[i]})), correct:q.a, rule:q.e,
  caseId:q.study, caseTitle:caseBy[q.study]?.title, context:caseBy[q.study]?.brief,
  source:{url:bank.references[q.reference],label:'Read the product documentation'}
}))
export const questions=keyed([...extra,...items.map(x=>({...x,kind:x.correct.length===1?'single':'multiple'})),...extensions])
export const keys=Object.keys(questions)
export function setChoice(q,previous,index,position) {
  const selected=previous.slice()
  if(q.kind==='match') {
    while(selected.length<q.rows.length) selected.push(null)
    const other=selected.indexOf(index)
    if(other>=0&&other!==position&&index!==null) selected[other]=selected[position]
    selected[position]=index
    return selected
  }
  if(q.kind==='single') return [index]
  if(selected.includes(index)) return selected.filter(n=>n!==index)
  if(selected.length>=q.correct.length) return selected
  return [...selected,index]
}
export const competencies=Object.fromEntries(topics.map(t=>[t.id,extra.filter(q=>q.topic===t.id&&!q.caseId)]))
export const ratingNames=['Guess','Unsure','Confident']
export const pct=(hits,total)=>total?Math.round(100*hits/total):0
export {shuffled,questionOrder,completeAnswer,isRight,formNames,domainSequence,selectQuestions} from './planner.mjs'
