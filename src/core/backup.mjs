import {forms,questions,topicBy,cases,catalog,completeAnswer,isRight} from './planner.mjs'
import itinerary from '../data/itinerary.json' with {type:'json'}
import activities from '../data/activities.json' with {type:'json'}
import objectiveBy from '../data/pins.json' with {type:'json'}
import {pinDetail} from './refresh.mjs'
import {validPair} from './targeting.mjs'
import {validSplits} from './pacing.mjs'
import {validCause,reflective} from './reflection.mjs'
import {initial,mark,reviewRows} from './state.mjs'
import {scenes,validCalendarCode} from './route.mjs'
import {validDay,choices,plus,localDay,distance,lastGoal} from './dates.mjs'
import {validTimingDraft} from '../timing/model.mjs'
import {validSlotDraft} from '../slots/model.mjs'
import {validReleaseDraft} from '../release/progress.mjs'
import {validWritingDraft} from '../author/draft.mjs'
import {validDesign} from '../designer/draft.mjs'
import {validLookup} from '../reference/library.mjs'
import {validSyntaxRecord,validRound} from '../dialect/model.mjs'
import {practical} from './practicals.mjs'

const keys=Object.keys(questions)
const {lessons:lessonBy,canary,trace}=itinerary
const {assemble:buildBy,compare:comparisonBy,brief:shortBy,peer:proposals}=activities

export const format='switchyard.az400.progress.v1'
export const previousFormat='cloudprep.az400.progress.v1'
export const previousKey='cloudprep.az400.v2'
export const maxBackup=5*1024*1024
export const rates=[.75,.9,1,1.1,1.25,1.5,1.75,2]
const text=(x,max=200)=>typeof x==='string'&&x.length<=max
const int=(x,high=1e7,low=0)=>Number.isSafeInteger(x)&&x>=low&&x<=high
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
const list=(x,n=1e4)=>Array.isArray(x)&&x.length<=n
const flag=x=>typeof x==='boolean'
const orNull=(x,f)=>x==null||f(x)
const unique=x=>new Set(x).size===x.length
const topic=x=>typeof x==='string'&&Object.hasOwn(topicBy,x)
const qid=x=>typeof x==='string'&&Object.hasOwn(questions,x)
const stamp=x=>int(x,8.64e15,1)
const code=x=>text(x,140)&&/^[a-zA-Z0-9._/-]+$/.test(x)
const key=x=>code(x)&&!['constructor','prototype','__proto__','toString'].includes(x)
const pairs=x=>Object.entries(x)
const option=n=>int(n,2)
const picks=(a,n=2,max=2)=>list(a,n)&&a.every(x=>x==null||int(x,max))
const topicCards=new Set(Object.keys(lessonBy).flatMap(l=>Array.from({length:lessonBy[l].recall},(_,i)=>l+'-'+i)))
const terms=new Set(itinerary.glossary)
function check(ok,what='study data') {
  if(!ok) throw Error('This file has invalid '+what+'. No changes were made.')
}
function validateObject(x,depth=0) {
  check(depth<14,'nested data')
  if(x==null||['number','string','boolean'].includes(typeof x)) return
  if(Array.isArray(x)) {check(list(x));for(const a of x) validateObject(a,depth+1);return}
  check(obj(x))
  for(const [k,v] of pairs(x)) {
    check(!Object.hasOwn(Object.prototype,k)&&k!=='prototype'&&text(k,160),'field names')
    validateObject(v,depth+1)
  }
}
function checkQuestion(r,timed,final) {
  check(obj(r)&&qid(r.id),'question identifiers')
  const q=questions[r.id],n=q.size
  check(list(r.order,n)&&r.order.length===n&&unique(r.order)&&r.order.every(i=>int(i,n-1)),'answer order')
  check(list(r.answer,q.correct.length)&&unique(r.answer.filter(i=>i!=null))&&
    r.answer.every(i=>(q.kind==='match'&&i===null)||int(i,n-1)),'answer choices')
  check(flag(r.flag)&&orNull(r.confidence,option),'answer ratings')
  check(r.cause==null||final&&timed&&reflective(r)&&validCause(r.cause),'reflection choice')
  if(final||r.checked) {
    check(r.checked===true&&flag(r.right)&&flag(r.blank)&&r.blank===!completeAnswer(q,r.answer)&&r.right===isRight(q,r.answer),'recorded answer')
  }
  if(timed&&!final) check(!r.checked&&r.right==null&&r.blank==null,'unsubmitted timed answers')
}
function checkSession(a,final) {
  check(obj(a)&&text(a.id,25)&&/^\d+$/.test(a.id)&&text(a.title,400)&&orNull(a.topic,x=>x===''||topic(x)),'practice session')
  check(list(a.rows,keys.length)&&a.rows.length&&int(a.index,a.rows.length-1)&&stamp(a.started),'session position')
  check(orNull(a.key,key)&&orNull(a.plannedFor,validDay)&&flag(a.review),'session settings')
  check(orNull(a.pair,pair=>obj(pair)&&validPair(pair)&&!a.form&&questions[pair.from].topic===a.topic&&
    a.rows[0]?.id===pair.id&&!a.rows.some(r=>r?.id===pair.from)),'follow-up question')
  const timed=a.form==='a'||a.form==='b'
  check(timed?a.deadline===a.started+4800000:a.deadline==null&&!a.review,'timer')
  check(validSplits(a,final),'pacing checkpoints')
  if(a.form!=null) {
    const ids=forms[a.form]
    check(Array.isArray(ids)&&ids.length===a.rows.length&&ids.every((id,i)=>a.rows[i]?.id===id),'paper')
  }
  for(const r of a.rows) checkQuestion(r,timed,final)
  check(unique(a.rows.map(x=>x.id)),'repeated answers')
  if(final) check(stamp(a.finished)&&a.hits===a.rows.filter(r=>r.right).length&&flag(a.automatic),'practice score')
  if(!final&&!timed) check(a.rows.slice(0,a.index).every(r=>r.checked),'practice position')
}
function validStory(x,d) {
  const phase=['brief','inspect','explain','transfer','solved'].indexOf(d.phase)
  const file=id=>x.files.includes(id)
  const step=i=>int(i,2)
  if(phase<0||!step(d.step)||!list(d.log,3)||!file(d.file)||!orNull(d.cited,file)||!orNull(d.pick,option)) return false
  if(!text(d.explanation,2000)||!picks(d.rubric,3)||!d.rubric.every(option)||!orNull(d.transfer,option)) return false
  if(![d.checked,d.revealed,d.assisted,d.transferChecked].every(flag)) return false
  if(d.log.some(v=>!obj(v)||!int(v.attempts)||!flag(v.hint)||!flag(v.correct))) return false
  if(d.step>d.log.length||phase===1&&d.checked&&(!d.log[d.step]||!d.cited||d.pick===null)) return false
  if(phase>=2&&(d.log.length!==3||!d.log.every(l=>l.correct))) return false
  return phase!==4||option(d.transfer)
}
function validDraft(k,d) {
  if(!key(k)||!obj(d)) return false
  const [type,id,date]=k.split('/')
  if(type==='timing') return validTimingDraft(d)
  if(type==='slot') return validSlotDraft(d)
  if(type==='release') return k==='release/'+id&&validReleaseDraft(id,d)
  if(type==='write') return k==='write/'+id&&validWritingDraft(id,d)
  if(type==='designer') return k==='designer/'+id&&validDesign(id,d)
  if(type==='lookup')return k==='lookup/'+id&&validLookup(id,d)
  if(type==='spelling')return k==='spelling/'+id&&validRound(id,d)
  if(type==='cards'||type==='cardset') return validDay(id)&&list(d.order,6)&&d.order.length>0&&unique(d.order)&&d.order.every(x=>topicCards.has(x))&&
    int(d.index,d.order.length)&&list(d.result,6)&&d.result.length===d.index&&d.result.every(flag)&&text(d.text,1500)&&flag(d.revealed)
  if(type==='guide') return topic(id)&&int(d.index,lessonBy[id].steps-1)&&orNull(d.example,flag)
  if(type==='incident') return !!catalog.stories[id]&&validStory(catalog.stories[id],d)
  if(type==='lab') {
    const c=catalog.labs[id]
    return !!c&&text(d.text,16000)&&text(d.ran,16000)&&int(d.attempts)&&int(d.hints,c.hintCount)&&
      flag(d.revealed)&&flag(d.opened)&&int(d.run,c.cases-1)
  }
  if(type==='recall') {
    const n=lessonBy[id]?.recall
    return n&&validDay(date)&&list(d.order,n)&&d.order.length===n&&unique(d.order)&&d.order.every(i=>int(i,n-1))&&
      int(d.index,n)&&int(d.rights,d.index)&&orNull(d.result,x=>list(x,n)&&x.length===d.index&&x.every(flag)&&x.filter(Boolean).length===d.rights)&&
      orNull(d.text,x=>text(x,1500))&&orNull(d.revealed,flag)
  }
  if(type==='assemble'||type==='compare') {
    const build=type==='assemble'
    if(!Object.hasOwn(build?buildBy:comparisonBy,id)) return false
    const n=build?5:3
    return list(d.order,n)&&d.order.length===n&&unique(d.order)&&d.order.every(i=>int(i,n-1))&&
      (build?list(d.answers,4)&&unique(d.answers)&&d.answers.every(i=>int(i,4)):picks(d.answers,3)&&d.answers.length===3)&&
      flag(d.checked)&&(!d.checked||d.answers.length===(build?4:3)&&d.answers.every(Number.isInteger))&&
      flag(d.hints)&&int(d.attempts)&&orNull(d.first,x=>int(x,4))
  }
  if(type==='reflect') return list(d.seen,keys.length)&&unique(d.seen)&&d.seen.every(qid)&&int(d.retried,d.seen.length)&&
    int(d.hits,d.retried)&&validRetryIds(d,d.seen)
  if(type==='spark') return validDay(id)&&int(d.variant,1)&&picks(d.answers,2,2)
  if(type==='peer') return Object.hasOwn(proposals,id)&&orNull(d.verdict,flag)&&orNull(d.pick,option)&&
    text(d.note,1200)&&flag(d.checked)&&(!d.checked||option(d.pick)&&flag(d.verdict))
  if(type==='brief') return Object.hasOwn(shortBy,id)&&flag(d.started)&&flag(d.help)&&flag(d.checked)&&
    picks(d.answers)&&d.answers.length===2&&(!d.checked||d.started&&d.answers.every(option))
  if(type==='paired') {
    const c=d.config
    return obj(c)&&trace.events.includes(c.event)&&trace.guards.includes(c.guard)&&flag(c.pass)&&flag(c.policy)&&
      ['guided','free'].includes(d.mode)&&int(d.step,trace.scenarios-1)&&list(d.submitted,trace.scenarios)&&
      d.submitted.length>=d.step&&d.submitted.length<=d.step+1&&d.submitted.every(a=>picks(a)&&a.length===2&&a.every(option))&&
      picks(d.predictions)&&d.predictions.length===2
  }
  if(type==='rollout'){
    const reason=k=>canary.policies.includes(k),action=k=>canary.decisions.includes(k)
    return int(d.index,canary.windows)&&flag(d.tried)&&orNull(d.action,action)&&orNull(d.reason,reason)&&
      list(d.log,canary.windows)&&d.log.length>=d.index&&d.log.length<=d.index+1&&
      d.log.every(x=>obj(x)&&action(x.action)&&reason(x.reason)&&flag(x.correct))
  }
  return false
}
function validRetryIds(record,allowed) {
  const {failed,retried,hits}=record
  // Early versions kept only totals. A partially completed review from
  // one of those backups can include additional missed retries today.
  return failed==null||int(retried,keys.length)&&int(hits,retried)&&list(failed,retried-hits)&&
    unique(failed)&&failed.every(id=>qid(id)&&(!allowed||allowed.includes(id)))
}
function validateProfile(p) {
  check(obj(p)&&orNull(p.large,flag)&&orNull(p.shortcuts,flag),'learning preferences')
  check(orNull(p.priorTopics,x=>list(x,scenes.length)&&unique(x)&&x.every(id=>scenes.some(d=>d.id===id))),'previous study days')
  check(obj(p)&&choices.includes(p.minutes)&&rates.includes(p.rate)&&validDay(p.since)&&
    (!p.goal?p.goal==='':validDay(p.goal)&&p.goal>=p.since&&p.goal<=lastGoal&&distance(p.since,p.goal)<370)&&
    ['pipelines','balanced'].includes(p.priority),'study plan')
  check(obj(p.overrides)&&pairs(p.overrides).every(([day,time])=>validDay(day)&&(time===0||choices.includes(time))),'time overrides')
  check(orNull(p.fixed,x=>obj(x)&&validDay(x.start)&&list(x.days,369)&&x.days.every(validCalendarCode)&&
    (p.goal?x.start===p.since&&x.days.length<=distance(x.start,p.goal):x.days.length<=12)&&
    x.days.every((id,i)=>(id==='rest')===(p.overrides[plus(x.start,i)]===0))),'saved study dates')
}
function checkRecord(r) {
  check(obj(r)&&flag(r.right)&&validDay(r.day)&&validDay(r.due)&&r.due>=r.day&&int(r.tries,1e6,1)&&
    int(r.hits,r.tries)&&int(r.level,5)&&orNull(r.retained,n=>int(n,r.hits)),'question review dates')
}
export function validateState(s) {
  validateObject(s)
  check(obj(s)&&s.version===1,'version')
  validateProfile(s.profile)
  const dictionaries=['done','records','notes','drafts','plans','later','log','oral','visited']
  check(dictionaries.every(k=>obj(s[k])),'study sections')
  check(orNull(s.syntax,x=>obj(x)&&pairs(x).every(([k,r])=>validSyntaxRecord(k,r))),'YAML comparisons')
  check(orNull(s.redo,x=>obj(x)&&pairs(x).every(([key,d])=>practical(key)&&s.done[key]&&validDay(d))),'activity retries')
  for(const [id,r] of pairs(s.records)) {
    check(qid(id),'question references')
    checkRecord(r)
    check(orNull(r.confidence,option)&&orNull(r.first,flag)&&flag(r.uncertain)&&orNull(r.repaired,validDay)&&orNull(r.wrongConfident,n=>int(n,r.tries)),'review ratings')
  }
  for(const [id,r] of pairs(s.oral)) check(topicCards.has(id)&&obj(r)&&validDay(r.day)&&validDay(r.due)&&flag(r.right)&&int(r.retained),'recall cards')
  check(list(s.saved,keys.length)&&s.saved.every(qid)&&unique(s.saved),'saved questions')
  check(orNull(s.pins,a=>list(a)&&unique(a)&&a.every(id=>Object.hasOwn(objectiveBy,id))),'pinned skills')
  check(orNull(s.terms,a=>list(a)&&unique(a)&&a.every(item=>terms.has(item))),'saved terms')
  check(pairs(s.notes).every(([id,n])=>key(id)&&text(n,1500)),'written rules')
  check(list(s.history,80),'session history')
  s.history.forEach(a=>checkSession(a,true))
  if(s.active!=null) checkSession(s.active,false)
  const marked=k=>{
    const report=s.history.find(h=>'reflect/'+h.id===k)
    return report&&reviewRows(report).map(row=>row.id)
  }
  for(const [k,d] of pairs(s.drafts)) {
    check(validDraft(k,d),'saved work for '+(key(k)?k:'an activity'))
    if(k.startsWith('reflect/')&&d.failed)check(validRetryIds(d,marked(k)),'review retries')
  }
  for(const [k,r] of pairs(s.done)) {
    check(key(k)&&obj(r)&&validDay(r.day)&&validDay(r.first)&&int(r.count,1e5)&&orNull(r.hits,x=>int(x,r.count))&&
      orNull(r.id,x=>text(x,25))&&orNull(r.plannedFor,validDay)&&orNull(r.topic,x=>x===''||topic(x))&&
      pairs(r).every(([name,v])=>v==null||typeof v!=='object'||name==='failed'&&k.startsWith('reflect/')),'completion records')
    if(k.startsWith('reflect/')&&r.failed!=null)check(int(r.retried,r.count)&&validRetryIds(r,marked(k)),'review retries')
  }
  for(const section of ['log','later']) for(const [d,ids] of pairs(s[section])) check(validDay(d)&&list(ids)&&ids.every(key),'daily activities')
  for(const [d,plan] of pairs(s.plans)) check(validDay(d)&&obj(plan)&&list(plan.due,12)&&unique(plan.due)&&plan.due.every(qid)&&
    orNull(plan.priority,q=>['pipelines','balanced'].includes(q))&&
    orNull(plan.compact,flag)&&orNull(plan.recall,topic)&&
    orNull(plan.closing,x=>list(x,5)&&unique(x)&&x.every(id=>qid(id)&&!plan.due.includes(id)&&!!s.records[id]))&&
    orNull(plan.replied,x=>obj(x)&&pairs(x).length<=17&&pairs(x).every(([k,r])=>qid(k)&&flag(r)))&&
    orNull(plan.cards,x=>list(x,6)&&unique(x)&&x.every(k=>topicCards.has(k)))&&
    orNull(plan.retry,practical)&&
    orNull(plan.pool,x=>list(x,28)&&unique(x)&&x.every(k=>!!practical(k)))&&
    orNull(plan.sweep,x=>list(x,7)&&unique(x)&&x.every(id=>qid(id)&&questions[id].group==='library'))&&
    orNull(plan.caseId,id=>cases.some(c=>id===c.id))&&
    orNull(plan.action,k=>!plan.picks&&!!pinDetail(plan.pin)?.exercises.includes(k))&&
    orNull(plan.picks,x=>list(x,3)&&x.length>0&&unique(x)&&x.every(id=>pinDetail(plan.pin)?.ids.includes(id)))&&
    orNull(plan.weak,topic)&&orNull(plan.carry,topic)&&orNull(plan.pin,id=>typeof id==='string'&&Object.hasOwn(objectiveBy,id)),'review schedule')
  check(orNull(s.last,last=>obj(last)&&key(last.key)&&orNull(last.day,validDay)&&text(last.title,400)&&text(last.url,200)&&/^#\/[A-Za-z0-9._/-]+$/.test(last.url)),'resume link')
  check(orNull(s.expired,id=>text(id,25)&&/^\d+$/.test(id))&&list(s.imports,80),'previous sessions')
  return s
}
const size=text=>new TextEncoder().encode(text).length
export function pack(state,now=Date.now()) {
  const json=JSON.stringify({format,exportedAt:new Date(now).toISOString(),state})
  check(size(json)<=maxBackup,'backup size')
  validateState(JSON.parse(json).state)
  return json
}
export function readBackup(raw,{browser=false,today=localDay()}={}) {
  check(typeof raw==='string'&&raw.length<=maxBackup&&size(raw)<=maxBackup,'file size')
  let data
  try {data=JSON.parse(raw)}catch{throw Error('Choose a Switchyard or CloudPrep progress JSON file.')}
  check(obj(data),'backup format')
  if(data.format===format&&!browser) return {kind:'switchyard',state:validateState(data.state)}
  if(data.format!==previousFormat&&!browser) throw Error('This isn’t a recognized study backup. Choose a progress file exported by Switchyard or CloudPrep.')
  const source={records:data.records,saved:data.saved||[],learned:data.learned||[],oral:data.oral||{}}
  validateObject(source)
  check(obj(source.records)&&obj(source.oral)&&list(source.saved)&&list(source.learned),'CloudPrep sections')
  const ids=new Set(keys.filter(id=>['case','library'].includes(questions[id].group)))
  for(const [id,r] of pairs(source.records)) {
    check(ids.has(id),'CloudPrep question')
    checkRecord(r)
    check(r.day<=plus(today,1)&&orNull(r.firstRight,flag)&&orNull(r.unsure,flag),'CloudPrep confidence')
  }
  check(source.learned.every(topic)&&unique(source.learned)&&source.saved.every(id=>ids.has(id))&&unique(source.saved),'CloudPrep bookmark')
  for(const [id,n] of pairs(source.oral)) check(topicCards.has(id)&&(n===-1||stamp(n)&&n<=Date.parse(plus(today,3))),'CloudPrep recall')
  return {kind:'previous',source}
}
export function previewImport(s,backup,today=localDay()) {
  if(backup.kind==='switchyard') {
    const state=backup.state
    return {state,replace:true,summary:[['Saved answers',Object.keys(state.records).length],['Completed activities',Object.keys(state.done).length],
      ['Bookmarks',state.saved.length],['Sessions',state.history.length],['Rules',Object.keys(state.notes).length]]}
  }
  const {records,oral,learned,saved}=backup.source
  const state={...s,records:{...s.records},oral:{...s.oral},saved:[...s.saved],done:{...s.done}}
  const fresh=pairs(records).filter(([id])=>!s.records[id])
  const voices=pairs(oral).filter(([id])=>!s.oral[id])
  const guides=learned.filter(id=>!s.done['guide/'+id])
  const marks=saved.filter(id=>!s.saved.includes(id))
  for(const [id,r] of fresh) state.records[id]={right:r.right,day:r.day,due:r.due,tries:r.tries,hits:r.hits,level:r.level,
    first:r.firstRight??null,confidence:r.unsure?1:null,uncertain:!!(r.right&&r.unsure),wrongConfident:0,
    retained:r.retained||0,corrected:false,blank:false}
  for(const [id,t] of voices) state.oral[id]={day:t===-1||t<1000000000?today:localDay(t),due:today,right:t>0,retained:0}
  for(const id of guides) state.done['guide/'+id]={day:today,first:today,count:1,imported:true}
  state.saved.push(...marks)
  const summary=[['Question records',fresh.length],['Recall cards',voices.length],['Guides read',guides.length],['Bookmarks',marks.length]]
  const total=summary.reduce((n,[,v])=>n+v,0)
  if(total) state.imports=[{day:today,from:'CloudPrep',total},...s.imports].slice(0,80)
  return {state,replace:false,summary,total}
}
