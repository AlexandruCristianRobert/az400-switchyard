// Simulated learners using the actual planner, scoring, scheduling and backup
// code. Interactive activities are represented by their recorded outcomes.
// The separate browser suite uses the controls themselves.
import {fileURLToPath} from 'node:url'
import {plan,route} from '../src/core/route.mjs'
import {initial,ready,mark,begin,finish,editSession,reviewRows} from '../src/core/state.mjs'
import {acknowledge} from '../src/core/results.mjs'
import {catalog} from '../src/core/catalog.mjs'
import {rated} from '../src/core/memory.mjs'
import {questions,lessonBy} from '../src/core/questions.mjs'
import {pack} from '../src/core/backup.mjs'
import {plus} from '../src/core/dates.mjs'

const correct=(q,ok)=>{
  const answer=q.correct.slice()
  if(!ok){
    if(q.kind==='sequence'||q.kind==='match') answer.push(answer.shift())
    else answer[0]=q.options.findIndex((o,i)=>!q.correct.includes(i))
  }
  return answer
}
export function simulate({from='2026-12-19',days=12,minutes=180,priority='pipelines',skip=[],errors=0,overrides={},randomSeed=127,checkBackup=true}={}){
  const dated=[]
  const visited=[]
  let counter=0,exerciseCount=0,attempt=0
  let seed=randomSeed
  const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  let s=initial(from)
  s.profile={...s.profile,since:from,minutes,priority,goal:plus(from,days),overrides}
  for(let offset=0;offset<days;offset++){
    const day=plus(from,offset)
    const calendar=route(s.profile,day)
    const today=calendar.today
    const completed=[]
    let total=0,time=Date.parse(day+'T09:00:00')
    if(!skip.includes(offset)) {
      s=ready(s,day,time)
      const initialPlan=plan(s,calendar,catalog)
      const earlier=initialPlan.tasks.filter(t=>t.completed).map(t=>t.key)
      const planned=initialPlan.tasks.map(t=>t.key)
      while(true) {
        const p=plan(s,calendar,catalog)
        if(p.total>p.minutes) throw Error(day+' beyond budget')
        if(p.tasks.length!==new Set(p.tasks.map(t=>t.key)).size) throw Error(day+' duplicates')
        const t=p.next
        if(!t) break
        if(t.preview)throw Error(day+' preview became a task')
        if(completed.includes(t.key)||completed.length>65) throw Error(day+' same task returned '+t.key)
        time+=100
        const options=t.kind==='paper'?{form:t.id}:t.options
        if(options) {
          s=begin(s,{...options,key:t.key,title:t.title},time,rng)
          const {id,rows}=s.active
          const timed=!!s.active.deadline
          for(const [i,row] of rows.entries()){
            const q=questions[row.id]
            const bad=errors>0&&++counter%errors===0
            s=editSession(s,id,{question:q.id,answer:correct(q,!bad),confidence:errors&&counter%13===0?0:2,check:!timed},time+10)
            visited.push(q.id)
            if(i<rows.length-1)s=editSession(s,id,{jump:i+1},time+20)
          }
          s=finish(s,id,time+25)
          attempt++
        } else if(t.kind==='reflect') {
          const result=s.history.find(h=>h.id===t.id)
          for(const row of reviewRows(result)) s=acknowledge(s,result.id,row.id,questions[row.id].correct.slice(),day)
        } else {
          const key=t.kind==='retry'?t.id:t.key
          if(t.kind==='recall')for(const [i] of lessonBy[t.topic].recall.entries())s=rated(s,t.topic+'-'+i,true,day)
          if(t.kind==='cards')for(const id of s.plans[day].cards)s=rated(s,id,true,day)
          const missed=errors>0&&t.kind!=='retry'&&++exerciseCount%errors===0
          s=mark(s,key,{topic:t.topic,count:2,hits:missed?1:2,assisted:missed,transfer:!missed},day)
        }
        total+=t.time
        completed.push(t.key)
        time+=t.time*60000
      }
      const after=plan(s,calendar,catalog)
      if(checkBackup)pack(s,time)
      dated.push({day,id:today.id,completed,planned,earlier,total:after.total,work:total,available:after.minutes,optional:after.optional.map(t=>t.key)})
    } else dated.push({day,id:today.id,skipped:true})
  }
  const done=Object.keys(s.done)
  const totals=Object.fromEntries(['lab','brief','peer','incident','compare','assemble','paper','case','retry','reflect','guide'].map(kind=>[kind,done.filter(k=>k.startsWith(kind+'/')).length]))
  totals.retry=dated.flatMap(d=>d.completed||[]).filter(k=>k.startsWith('retry/')).length
  return {s,dated,attempt,totals,visited,unique:new Set(visited).size}
}
if(process.argv[1]===fileURLToPath(import.meta.url)) {
  const options=JSON.parse(process.argv[2]||'{}')
  const summary=simulate(options)
  for(const d of summary.dated)console.log(d.id,d.skipped?'skipped':d.total+'/'+d.available,d.earlier?.length||0,'done earlier ·',d.completed?.join(' ')||'')
  console.log(summary.totals,summary.unique+' unique, '+summary.visited.length+' decisions, '+summary.attempt+' sets')
}
