// Only metadata, order and grading are required before the first activity.
// Regenerate the data with node scripts/plan-index.mjs after editing content.
import itinerary from '../data/itinerary.json' with {type:'json'}
export const {forms,cases,topics,domains}=itinerary
export const topicBy=Object.fromEntries(topics.map(t=>[t.id,t]))
export const topicName=id=>topicBy[id]?.name||'Mixed practice'
export const catalog={stories:itinerary.stories,labs:itinerary.labs}
export const questions=Object.fromEntries(itinerary.decisions.map(([id,topic,kind,level,size,correct,group,links,concept])=>
  [id,{id,topic,kind,level,size,correct,group,links,concept}]))
const library=Object.values(questions).filter(q=>q.group==='library')
const optionCount=q=>q.size??q.options.length

export function shuffled(list,rng=Math.random) {
  const a=list.slice()
  for(let i=a.length-1;i>0;i--) {
    const j=Math.floor(rng()*(i+1))
    ;[a[i],a[j]]=[a[j],a[i]]
  }
  return a
}
export function questionOrder(q,rng=Math.random) {
  const list=shuffled(Array.from({length:optionCount(q)},(_,i)=>i),rng)
  // Matching and ordering exercises must still ask the learner to do the work.
  if((q.kind==='sequence'||q.kind==='match')&&isRight(q,list)) list.push(list.shift())
  return list
}
export function completeAnswer(q,answer) {
  return Array.isArray(answer)&&answer.length===q.correct.length&&new Set(answer).size===answer.length&&
    answer.every(i=>Number.isInteger(i)&&i>=0&&i<optionCount(q))
}
export function isRight(q,answer) {
  return completeAnswer(q,answer)&&answer.every((n,i)=>q.kind==='multiple'?q.correct.includes(n):q.correct[i]===n)
}
export const formNames={placement:'Starting check',a:'Rehearsal A',b:'Rehearsal B'}
export const domainSequence=['3','4','3','2','3','1','5','3','4','3','2','3','1','3','3','5','3','1','2','3']
export function selectQuestions(records,{topic,domain,kind,level,ids,limit=10,unseen=false,exclude=[],saved=false,preferred=[],today}={},rng=Math.random) {
  const source=ids?[...new Set(ids)].filter(id=>Object.hasOwn(questions,id)).map(id=>questions[id]):library
  const fresh=q=>!records[q.id]
  const pool=source.filter(q=>(q.group!=='paper'||saved)&&(!topic||topic===q.topic)&&(!domain||q.topic[0]===domain)&&
    (!kind||q.kind===kind)&&(!level||q.level===level)&&(!unseen||fresh(q))&&!exclude.includes(q.id))
  const order=new Map(preferred.map((id,i)=>[id,i]))
  const readiness=r=>!today||!r?0:r.day===today?3:r.due<=today?1:2
  const candidates=shuffled(pool,rng).sort((a,b)=>{
    const x=records[a.id],y=records[b.id]
    return readiness(x)-readiness(y) || (x?.day||'').localeCompare(y?.day||'') || (x?.tries||0)-(y?.tries||0)||
      (order.get(a.id)??order.size)-(order.get(b.id)??order.size)
  })
  const chosen=[]
  while(chosen.length<limit&&candidates.length) {
    const next=domainSequence[chosen.length%domainSequence.length]
    const pull=topic||domain?-1:candidates.findIndex(q=>q.topic[0]===next&&(fresh(q)||!fresh(candidates[0])))
    chosen.push(candidates.splice(Math.max(0,pull),1)[0].id)
  }
  return chosen
}
