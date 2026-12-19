import {localDay,newProfile,budget,updateProfile,distance,validDay,choices} from './dates.mjs'
import {beginRetry} from './practicals.mjs'
import {route,assign,reviewPortion,closingPortion,dayCode} from './route.mjs'
import {validPair} from './targeting.mjs'
import {questions,forms,formNames,questionOrder,selectQuestions,completeAnswer,isRight} from './planner.mjs'
import {recordAttempt} from './memory.mjs'
import {takeSplits} from './pacing.mjs'
import {reflective} from './reflection.mjs'
import {firstEncounters} from './refresh.mjs'

export const storageKey='switchyard.az400.1'
export function initial(today=localDay()) {
  return {version:1,profile:newProfile(today),done:{},drafts:{},saved:[],history:[],records:{},notes:{},plans:{},
    later:{},log:{},oral:{},syntax:{},redo:{},active:null,expired:null,last:null,visited:{},imports:[],pins:[],terms:[]}
}
export function ready(s,today=localDay(),now=Date.now()) {
  if(s.active?.deadline&&s.active.deadline<=now) s=finish(s,s.active.id,s.active.deadline,true)
  if(!s.plans[today]) {
    const r=route(s.profile,today)
    s={...s,plans:{...s.plans,[today]:assign(s,r)}}
  }
  return reviewCredit(s,today)
}
export function changeDateBudget(profile,date,minutes){
  if(!validDay(date)||minutes!==0&&!choices.includes(minutes))throw Error('Choose a study length or a day off.')
  const overrides={...profile.overrides}
  if(minutes===profile.minutes)delete overrides[date]
  else overrides[date]=minutes
  return overrides
}
const changeInDays=(before,after,today)=>[...new Set([...Object.keys(before.overrides),...Object.keys(after.overrides)])]
  .some(date=>date>=today&&(!before.goal||date<before.goal)&&(budget(before,date)===0)!==(budget(after,date)===0))
export function previewProfile(s,changes,day=localDay()) {
  const profile=updateProfile(s.profile,changes,day)
  const prior=s.profile
  if(profile.minutes!==prior.minutes){
    profile.overrides={...profile.overrides}
    for(const d of route(prior,day).days){
      if(d.date>=day)break
      if(profile.overrides[d.date]===prior.overrides[d.date])
        profile.overrides[d.date]=budget(prior,d.date)
    }
  }
  const same=profile.goal===prior.goal
  const changingDays=changeInDays(prior,profile,day)
  if(same&&prior.priority===profile.priority&&!changingDays)return profile
  delete profile.priorTopics
  delete profile.fixed
  const keep=profile.goal&&(!prior.goal||prior.goal>day)&&profile.goal>day&&distance(prior.since,profile.goal)<370
  if(keep||same&&!profile.goal){
    const r=route(prior,day)
    profile.since=r.days[0].date
    const keyDate=key=>key?.split('/').find(validDay)
    const activeDay=s.active&&(s.active.plannedFor||keyDate(s.active.key)||localDay(s.active.started))
    const draftDay=keyDate(s.last?.key)||s.last?.day
    const inProgress=!!(activeDay===day||s.log[day]?.length||draftDay===day)
    // A changed target or topic order must not replace a partly completed
    // session with a second full day's work or repeat the current paper.
    const holdToday=inProgress&&
      budget(prior,day)>0&&budget(profile,day)>0&&r.today.id!=='rest'
    const before=r.days.slice(0,r.today.index+Number(holdToday))
    if(before.length)profile.fixed={start:r.days[0].date,days:before.map(dayCode)}
  }
  return profile
}
export function replan(s,changes,day=localDay()) {
  const profile=previewProfile(s,changes,day)
  const result={...s,profile}
  if(profile.goal===s.profile.goal&&profile.priority===s.profile.priority&&!changeInDays(s.profile,profile,day))return result
  const prior=s.plans[day]
  if(prior&&profile.fixed&&distance(profile.fixed.start,day)<profile.fixed.days.length)return result
  const fresh=assign(result,route(profile,day))
  // Keep the IDs behind dated work. Otherwise a completed review or
  // pinned practice set can appear as credit for brand-new questions.
  if(prior) {
    const touched=key=>!!key&&(s.done[key]||s.active?.key===key||s.drafts[key]||s.redo?.[key])
    if(touched('review/'+day)||Object.keys(prior.replied||{}).length||prior.closing&&touched('mix/'+day)) {
      fresh.due=prior.due
      fresh.replied=prior.replied
      if(fresh.closing)fresh.closing=prior.closing||fresh.closing.filter(id=>!fresh.due.includes(id))
    }
    if(touched('mix/'+day)&&fresh.closing&&!prior.closing)fresh.closing=[]
    if(touched('cards/'+day))fresh.cards=s.drafts['cards/'+day]?.order||prior.cards
    if(touched('pin/'+day)||touched(prior.action)) {
      for(const field of ['pin','action','picks'])fresh[field]=prior[field]
    }
    if(touched('gaps/'+day))fresh.sweep=prior.sweep
    if(prior.retry&&(s.redo?.[prior.retry]||s.done[prior.retry]?.day===day))fresh.retry=prior.retry
    if(prior.caseId&&touched('case/'+prior.caseId))fresh.caseId=prior.caseId
  }
  // Earlier snapshots still own their recall and review links after a move.
  return {...result,plans:{...s.plans,[day]:fresh}}
}
export function mark(s,key,outcome={},day=localDay()) {
  const prior=s.done[key]
  const done={...s.done,[key]:{day,first:prior?.first||day,count:1,...outcome}}
  const current=s.log[day]||[]
  const last=s.last?.key===key?null:s.last
  const redo={...s.redo}
  delete redo[key]
  return {...s,done,redo,last,log:{...s.log,[day]:current.includes(key)?current:[...current,key]}}
}
export function externalCompletion(s,key,done,day=localDay()) {
  if(!['outside/demo','outside/details','outside/assessment'].includes(key))return s
  const prior=s.done[key]
  if(done)return prior&&(key!=='outside/details'||prior.day===day)?s:mark(s,key,{},day)
  if(!prior)return s
  const completed={...s.done},log={...s.log}
  delete completed[key]
  const remaining=(log[prior.day]||[]).filter(x=>x!==key)
  if(remaining.length)log[prior.day]=remaining
  else delete log[prior.day]
  return {...s,done:completed,log}
}
export function setDraft(s,key,value,meta=null,replay=false,day) {
  if(replay&&s.done[key])s=beginRetry(s,key,day||localDay())
  const drafts={...s.drafts}
  if(value==null) delete drafts[key]
  else drafts[key]=value
  const last=meta&&(!s.done[key]||s.redo?.[key])&&value!=null?{...meta,key,day:day||localDay()}:value==null&&s.last?.key===key?null:s.last
  return {...s,drafts,last}
}
export function defer(s,key,date) {
  const prior=s.later[date]||[]
  return {...s,later:{...s.later,[date]:prior.includes(key)?prior.filter(k=>k!==key):[...prior,key]}}
}
export function begin(s,options={},now=Date.now(),rng=Math.random) {
  if(s.active) throw Error('Finish the open session first.')
  const {form,key,topic}=options
  const title=options.title||formNames[form]||'Practice'
  const query=options.coverage?{...options,today:localDay(now),preferred:firstEncounters(s,rng)}:options
  const pair=options.pair
  if(pair&&(!validPair(pair)||form||options.ordered||questions[pair.from].topic!==topic||!s.records[pair.from]||
    s.records[pair.id]||!Number.isInteger(query.limit)||query.limit<1))
    throw Error('This follow-up has changed. Reopen your daily plan for the latest selection.')
  const ids=pair?[pair.id,...selectQuestions(s.records,{...query,limit:query.limit-1,exclude:[...(query.exclude||[]),pair.id,pair.from]},rng)]:
    form?forms[form]:options.ordered||selectQuestions(s.records,query,rng)
  if(!Array.isArray(ids)||!ids.length||ids.some(id=>!Object.hasOwn(questions,id))) throw Error('No matching questions. Try a different filter.')
  if(new Set(ids).size!==ids.length) throw Error('A question cannot appear twice in a session.')
  const rows=ids.map(id=>({id,order:questionOrder(questions[id],rng),answer:[],confidence:null,flag:false}))
  const timed=form==='a'||form==='b'
  const active={id:String(now),title,form,key:key||(form?(timed?'paper/':'test/')+form:undefined),topic,
    ...(pair?{pair:{from:pair.from,id:pair.id}}:{}),
    ...(options.plannedFor?{plannedFor:options.plannedFor}:{}),
    started:now,deadline:timed?now+80*60000:null,index:0,rows,review:false,
    ...(timed?{splits:[],showPace:false}:{})}
  return {...s,active,expired:null}
}
function scoreRow(row) {
  const q=questions[row.id]
  return {...row,checked:true,right:isRight(q,row.answer),blank:!completeAnswer(q,row.answer)}
}
function saveRow(s,row,day) {
  // A blank is useful during debrief, but should not erase evidence of a past attempt.
  if(row.blank) return s
  const records={...s.records,[row.id]:recordAttempt(s.records[row.id],row,day)}
  return {...s,records}
}
export function editSession(s,id,action,now=Date.now()) {
  const a=s.active
  if(!a||id!==a.id) return s
  if(a.deadline&&now>=a.deadline) return finish(s,id,a.deadline,true)
  let session={...takeSplits(a,now)}
  if(typeof action.showPace==='boolean'&&a.deadline)session.showPace=action.showPace
  if(action.review!==undefined&&a.deadline) session.review=action.review
  if(Number.isInteger(action.jump)&&action.jump>=0&&action.jump<a.rows.length) {
    if(!a.deadline&&action.jump>a.index&&!a.rows.slice(0,action.jump).every(x=>x.checked)) return s
    session.index=action.jump
    session.review=false
  }
  const row=a.rows[a.index]
  if(action.question===row.id&&!row.checked) {
    let next={...row}
    if(action.answer) next.answer=action.answer
    if([0,1,2].includes(action.confidence)) next.confidence=action.confidence
    if(action.toggle) next.flag=!row.flag
    if(action.check&&!a.deadline&&completeAnswer(questions[row.id],next.answer)) {
      next=scoreRow(next)
      s=saveRow(s,next,localDay(now))
    }
    session.rows=session.rows.map((r,i)=>i===a.index?next:r)
  }
  return {...s,active:session}
}
export function keepReports(history) {
  if(history.length<=80)return history
  // Long practice streaks should not displace a paper awaiting its debrief
  // or make a repeat look like a learner's first rehearsal.
  const keep=new Set()
  for(const name of ['placement','a','b']) {
    const runs=history.filter(h=>h.form===name)
    if(!runs.length)continue
    keep.add(runs[0])
    keep.add(runs.at(-1))
    const scored=runs.filter(h=>h.rows.some(row=>!row.blank))
    if(scored.length){keep.add(scored[0]);keep.add(scored.at(-1))}
  }
  for(const h of history)if(keep.size<80)keep.add(h)
  return history.filter(h=>keep.has(h))
}
function reviewCredit(s,day,result) {
  const morning=s.plans[day]
  const name='review/'+day
  const closing=morning?.closing||[]
  if(!morning?.due?.length&&!closing.length)return s
  if(s.done[name]&&(!closing.length||s.done['mix/'+day]))return s
  if(result) {
    const replied={...morning.replied}
    for(const row of result.rows)if(!row.blank&&s.records[row.id]?.day===day&&
      (morning.due.includes(row.id)||closing.includes(row.id))&&
      !Object.hasOwn(replied,row.id))replied[row.id]=row.right
    if(Object.keys(replied).length)s={...s,plans:{...s.plans,[day]:{...morning,replied}}}
  }
  if(!s.plans[day].replied)return s
  const minutes=budget(s.profile,day)
  const light=route(s.profile,day).today.id==='final'
  const portions=[reviewPortion(s,day,light?Math.min(minutes,45):minutes)]
  if(light&&closing.length)portions.push(closingPortion(s,day))
  for(const {key,ids,ordered,hits} of portions){
    if(s.done[key]||s.active?.key===key||ordered.length||!ids.length)continue
    const report=result?.key===key&&result.rows.length===ids.length?{id:result.id}:{}
    s=mark(s,key,{count:ids.length,hits,...report},day)
  }
  return s
}
export function finish(s,id,now=Date.now(),automatic=false) {
  const a=s.active
  if(!a||a.id!==id) return s
  if(!a.deadline&&!a.rows.every(row=>row.checked)) return s
  const finished=a.deadline?Math.min(now,a.deadline):now
  const day=localDay(finished)
  const rows=a.rows.map(row=>{
    if(row.checked) return row
    const scored=scoreRow(row)
    s=saveRow(s,scored,day)
    return scored
  })
  const hits=rows.filter(row=>row.right).length
  const result={...takeSplits(a,finished),rows,hits,finished,automatic}
  const history=keepReports([result,...s.history])
  if(s.history.length>=80) {
    for(const old of s.history) {
      if(!history.includes(old)&&s.drafts['reflect/'+old.id])s=setDraft(s,'reflect/'+old.id,null)
    }
  }
  s={...s,active:null,history,expired:automatic?id:null}
  const key=a.key||'quiz/'+id
  // Exiting an empty rehearsal should not earn completion for the day.
  if(!rows.some(r=>!r.blank))return s
  s=reviewCredit(s,day,result)
  if((key==='review/'+day||key==='mix/'+day&&s.plans[day]?.closing)&&s.done[key])return s
  const reserved=a.plannedFor||(key.startsWith('case/')&&s.done[key]?.plannedFor)
  const planned=reserved?{plannedFor:reserved}:{}
  return mark(s,key,{count:rows.length,hits,id,topic:a.topic,...planned},day)
}
export function reviewRows(result) {
  return result.rows.filter(reflective)
}
export function toggleSaved(s,id) {
  return {...s,saved:s.saved.includes(id)?s.saved.filter(x=>x!==id):[...s.saved,id]}
}
export function saveNote(s,id,value) {
  const notes={...s.notes}
  if(value.trim()) notes[id]=value.trim().slice(0,1500)
  else delete notes[id]
  return {...s,notes}
}
