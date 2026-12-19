import {questions} from './planner.mjs'
import {localDay} from './dates.mjs'

const standalone=q=>q&&(q.group==='library'||q.group==='reserve')
export const validPair=pair=>!!pair&&typeof pair.from==='string'&&typeof pair.id==='string'&&
  Object.hasOwn(questions,pair.from)&&standalone(questions[pair.id])&&questions[pair.from].links.includes(pair.id)
const retried=(s,result)=>{
  const key='reflect/'+result.id
  return (s.done[key]||s.drafts[key])?.failed||[]
}
const priority=(r,flag,missed)=>missed?8:!r.right?(r.repaired?4:r.confidence===2?7:6):r.uncertain?5:flag?3:r.corrected&&!r.retained?2:0
const recent=(a,b)=>b.risk-a.risk||b.day.localeCompare(a.day)||a.order-b.order

// Keep the first practice decision attached to the learner's own
// misconception. A sibling may apply the same skill in a different topic.
export function transferFor(s,date,assignment,{topic,placement=false}={}) {
  const block=new Set([...(assignment.picks||[]),...(assignment.sweep||[]),...(s.active?.rows||[]).map(r=>r.id)])
  const check=placement&&s.history.find(x=>x.form==='placement'&&localDay(x.finished)===date)
  if(placement&&!check)return
  const byId=new Map()
  for(const result of check?[check]:s.history) {
    const failed=retried(s,result)
    for(const row of result.rows){
      if(row.blank||byId.has(row.id))continue
      byId.set(row.id,{flag:row.flag,missed:failed.includes(row.id)})
    }
  }
  const list=[]
  for(const from of check?byId.keys():Object.keys(s.records)) {
    const r=s.records[from],q=questions[from],status=byId.get(from)
    if(!r||r.blank||r.day>date||!q||topic&&q.topic!==topic)continue
    const risk=priority(r,status?.flag,status?.missed)
    if(!risk)continue
    const id=q.links.find(id=>!s.records[id]&&!block.has(id)&&standalone(questions[id]))
    if(id)list.push({from,id,risk,day:r.day,order:list.length})
  }
  const best=list.sort(recent)[0]
  if(best)return {from:best.from,id:best.id}
}

// Exam eve draws only on questions the learner actually answered. Protect
// each untouched paper even if another form was submitted with blanks.
export function closingReview(s,date,due) {
  const open=id=>{
    const r=s.records[id]
    return !!r&&!r.blank&&r.day<date&&r.due<=date
  }
  const result=[]
  const add=id=>{if(result.length<8&&open(id)&&!result.includes(id))result.push(id)}
  const recentPapers=s.history.filter(h=>h.deadline&&localDay(h.finished)<date)
  for(const paper of recentPapers){
    const failed=retried(s,paper)
    const candidates=[]
    for(const [order,row] of paper.rows.entries()){
      if(row.blank||!open(row.id))continue
      const r=s.records[row.id]
      if(r.day!==localDay(paper.finished))continue
      const missed=failed.includes(row.id)
      const risk=priority(r,row.flag,missed)
      // Failing a retry is useful evidence even if the first answer was a
      // lucky guess. Keep it ahead of mistakes corrected during debrief.
      if(risk)candidates.push({id:row.id,risk:missed?30:!r.right?10+risk:risk,day:r.day,order})
    }
    for(const item of candidates.sort(recent))add(item.id)
    if(result.length>=8)break
  }
  for(const id of due)add(id)
  return {due:result.slice(0,3),closing:result.slice(3)}
}
