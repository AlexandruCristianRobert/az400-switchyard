import {plus,localDay} from './dates.mjs'
import {questions,topics} from './planner.mjs'
import {evidenceFor} from './practicals.mjs'

const intervals=[0,1,3,6,12,24]
export function recordAttempt(old,{right,confidence=1,blank=false},day=localDay()) {
  const first=old?(old.first??null):right
  const tries=(old?.tries||0)+1
  const hits=(old?.hits||0)+Number(right)
  const sure=confidence===2
  const wrongConfident=(old?.wrongConfident||0)+Number(!right&&sure&&!blank)
  const delayed=!!old?.right&&old.day<day&&old.due<=day
  const early=!!old?.right&&old.due>day
  const independent=right&&sure&&!blank
  const uncertain=right&&((!sure&&confidence!=null)||!!(early&&old.uncertain))
  const level=!right?0:uncertain||confidence==null?1:early?old.level:delayed?Math.min(5,old.level+1):1
  const due=early&&independent?old.due:plus(day,intervals[level])
  const retained=independent&&!uncertain?(old?.retained||0)+Number(delayed):0
  return {first,day,due,level,tries,hits,confidence,uncertain,wrongConfident,retained,right,blank,
    corrected:!!(right&&!retained&&(old?.corrected||old?.right===false))}
}
export function priority(record) {
  if(!record) return 0
  if(!record.right) return record.blank?3:record.confidence===2?6:5
  return record.uncertain?4:record.corrected?2:record.retained?0:1
}
export const needsWork = r=>!!r&&priority(r)>1
export function dueCards(oral,today=localDay()) {
  return Object.keys(oral).filter(k=>oral[k].due<=today).sort((a,b)=>
    Number(oral[a].day===today)-Number(oral[b].day===today)||
    Number(oral[a].right)-Number(oral[b].right)||oral[a].due.localeCompare(oral[b].due)||a.localeCompare(b))
}
export function rated(s,key,right,day) {
  const prior=s.oral[key]
  const later=right&&prior?.right&&prior.day<day&&prior.due<=day
  const retained=right?(prior?.retained||0)+Number(!!later):0
  const due=right&&prior?.right&&prior.due>day?prior.due:plus(day,right?[1,3,6,12][Math.min(3,retained)]:0)
  return {...s,oral:{...s.oral,[key]:{day,due,right,retained}}}
}
export const dueIds = (records,today=localDay())=>Object.keys(records)
  .filter(id=>questions[id]&&records[id].due<=today)
  .sort((a,b)=>Number(records[a].day===today)-Number(records[b].day===today)||
    priority(records[b])-priority(records[a])||records[a].due.localeCompare(records[b].due))
export function statsFor(s) {
  const scores=Object.fromEntries(topics.map(t=>[t.id,{...t,seen:0,correct:0,unsure:0,missed:0,retained:0,risk:0,blind:0}]))
  for(const [id,r] of Object.entries(s.records)) {
    const t=scores[questions[id]?.topic]
    if(!t) continue
    t.seen++
    if(r.right) t.correct++
    else t.missed++
    if(r.uncertain) t.unsure++
    if(!r.right&&r.confidence===2&&!r.blank) t.blind++
    if(r.retained) t.retained++
    if(needsWork(r)) t.risk+=priority(r)
  }
  for(const item of evidenceFor(s)) {
    const t=scores[item.topic]
    if(!t) continue
    t.practicals=(t.practicals||0)+1
    t.returns=(t.returns||0)+Number(!!item.risk)
    if(item.risk) t.risk+=item.risk
  }
  for(const t of Object.values(scores)) {
    const solved=s.done['incident/'+t.id]
    t.solved=!!solved
    t.transfer=solved?.transfer
  }
  return scores
}
export function weak(s) {
  return Object.values(statsFor(s)).filter(t=>t.risk>0)
    .sort((a,b)=>b.risk-a.risk||b.blind-a.blind||Number(b.domain==='3')-Number(a.domain==='3'))
}
export function uncertainty(s) {
  const rows=Object.values(s.records).filter(x=>!x.blank)
  const sure=rows.filter(x=>x.confidence===2)
  return {total:rows.length,sure:sure.length,sureRight:sure.filter(x=>x.right).length,
    unsureRight:rows.filter(x=>x.right&&x.uncertain).length,incorrect:rows.filter(x=>!x.right).length,
    later:rows.filter(x=>x.retained).length}
}
