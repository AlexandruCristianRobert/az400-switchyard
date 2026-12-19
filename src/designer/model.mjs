import {formatYaml,parseYaml,simulate,inspectJobs} from './engine.mjs'
import {designKey,validDesign} from './draft.mjs'
import {blueprint} from './lessons.mjs'
import {mark,setDraft} from '../core/state.mjs'
import {localDay} from '../core/dates.mjs'

const same=(a,b)=>a.length===b.length&&a.every(k=>b.includes(k))
const byId=(list,id)=>list.find(j=>j.id===id)
const names=jobs=>jobs.map(j=>j.id)
export function designState(s,id){
  const lesson=blueprint(id)
  return lesson&&(s.drafts[designKey(id)]||lesson.initial)
}

export function previewRun(d,fail=d.fail){
  return simulate(d.jobs,{minutes:d.minutes,slots:d.slots,fail})
}
export function generate(d) {
  return formatYaml(d.jobs,d.platform)
}
function saved(d,changes){
  return {ok:true,value:{...d,checked:false,answer:null,...changes}}
}
function problem(error,line=null){return {ok:false,error,line}}
export function modifyJobs(id,d,jobs,lines={}){
  const shape=inspectJobs(jobs)
  if(!shape.ok)return problem(shape.error)
  const lesson=blueprint(id)
  if(!lesson)return problem('Choose a design.')
  const list=names(jobs)
  if(id!=='free'){
    const extra=list.find(key=>!Object.hasOwn(lesson.durations,key))
    if(extra)return problem('Keep the job names in this exercise. Use Free design to add '+extra+'.',lines[extra]||null)
    const missing=names(lesson.initial.jobs).find(key=>!list.includes(key))
    if(missing)return problem('Restore '+missing+' to the design. This exercise needs each original job.')
  }
  const timeFor=name=>id!=='free'?lesson.durations[name]:Object.hasOwn(d.minutes,name)?d.minutes[name]:3
  const minutes=Object.fromEntries(list.map(name=>[name,timeFor(name)]))
  return saved(d,{jobs,minutes,fail:list.includes(d.fail)?d.fail:null})
}

export function alter(id,d,change){
  const {type,key}=change
  if(type==='platform'&&['github','azure'].includes(key))return {ok:true,value:{...d,platform:key}}
  if(type==='fail'&&(key===null||byId(d.jobs,key)))return {ok:true,value:{...d,fail:key}}
  if(d.answer!==null)return problem('Start a new attempt to change the completed design.')
  if(type==='yaml'){
    const parsed=parseYaml(change.text,d.platform)
    if(!parsed.ok)return parsed
    return modifyJobs(id,d,parsed.jobs,parsed.lines)
  }
  if(type==='slots'&&Number.isInteger(change.slots)&&change.slots>=1&&change.slots<=4)
    return saved(d,{slots:change.slots})
  if(type==='add')return modifyJobs(id,d,[...d.jobs,{id:key,needs:[],always:false}])
  const job=byId(d.jobs,key)
  if(!job)return problem('Select a job in the graph.')
  if(type==='remove')return modifyJobs(id,d,d.jobs.filter(j=>j!==job).map(j=>({...j,needs:j.needs.filter(k=>k!==key)})))
  if(type==='duration'&&id==='free'&&Number.isInteger(change.minutes)&&change.minutes>=1&&change.minutes<=20)
    return saved(d,{minutes:{...d.minutes,[key]:change.minutes}})
  const replace=update=>modifyJobs(id,d,d.jobs.map(j=>j===job?{...j,...update}:j))
  if(type==='condition')return replace({always:!!change.always})
  if(type==='edge'){
    const dep=change.dependency
    return replace({needs:job.needs.includes(dep)?job.needs.filter(x=>x!==dep):[...job.needs,dep]})
  }
  return problem('Choose a valid job, duration or dependency.')
}

// Comparisons check behavior and the required edges. Independent siblings
// can be written in either order unless order itself is the lesson.
export function grade(id,d){
  const l=blueprint(id)
  if(!l?.solution||!validDesign(id,d))return []
  const expected=l.solution
  const checks=[]
  const add=(ok,label,detail,focus,fail)=>checks.push({ok:!!ok,label,detail,focus,fail})
  const missing=names(expected.jobs).filter(key=>!byId(d.jobs,key))
  if(missing.length) {
    add(false,'Complete the job list','Still needed · '+missing.join(', ')+'. Add the missing jobs before checking the release.')
    return checks
  }
  const changed=names(d.jobs).some(k=>!Object.hasOwn(l.durations,k)||d.minutes[k]!==l.durations[k])
  if(changed||d.jobs.length!==expected.jobs.length){
    add(false,'Use this exercise’s jobs and durations','Restore the starter or work on a separate graph in Free design.')
    return checks
  }
  const clean=previewRun(d,null)
  if(!clean.ok){add(false,'Check the job setup',clean.error);return checks}
  const job=key=>byId(d.jobs,key)
  const runAt=(run,key)=>byId(run.jobs,key)
  const wrongEdges=expected.jobs.find(j=>!same(j.needs,job(j.id).needs))
  const wrongPolicy=expected.jobs.find(j=>j.always!==job(j.id).always)
  const wrongOrder=id==='capacity'&&names(d.jobs).some((key,i)=>key!==expected.jobs[i].id)
  const wrongSetup=wrongOrder||wrongEdges
  const goodSetup=({join:'Bundle waits directly for both tests. Ship waits for Bundle.',parallel:'Unit and API both start from Compile. Publish waits for both tests.',
    capacity:'The three checks become ready together in their original order.',cleanup:'Ship and Report both wait for Unit and Smoke.',create:'The two checks share a starting point. Ship joins them, then Report follows Ship.'})[id]
  add(!wrongSetup,'Dependencies',wrongOrder?'Keep the original job order to compare only the number of slots.':wrongEdges?
    'Check what '+wrongEdges.id+' waits for. '+(job(wrongEdges.id).needs.length?'It currently needs '+job(wrongEdges.id).needs.join(' and ')+'.':'It can start immediately.'):goodSetup,wrongEdges?.id,null)
  add(!wrongPolicy,'Run conditions',wrongPolicy?
    'Revisit '+wrongPolicy.id+'. '+(wrongPolicy.always?'This job must still run after a failure.':'This job should wait for successful prerequisites.'):
    l.always?'Only Report can run when a prerequisite fails.':'All jobs keep the default success requirement.',wrongPolicy?.id)
  const target=previewRun(expected,null)
  const limit=d.slots===expected.slots&&clean.total===target.total
  const measure=clean.total+' min on '+d.slots+(d.slots===1?' slot.':' slots.')
  const timeText=id==='capacity'&&d.slots>expected.slots?' Try meeting the same deadline with fewer slots.':
    d.slots!==expected.slots&&id!=='capacity'?' Keep two slots for this exercise.':
    !limit?' Check for unnecessary waits or a missing prerequisite.':' No extra time is needed.'
  add(limit,'Healthy run',measure+timeText,null,null)
  const failures={join:['Seats','Fares'],parallel:['Compile','Unit','API'],capacity:['Express'],cleanup:['Unit','Smoke','Build'],create:['Scan','Test','Build','Ship']}[id]
  for(const name of failures) {
    const run=previewRun(d,name)
    const reference=previewRun(expected,name)
    const bad=reference.jobs.find(x=>runAt(run,x.id).status!==x.status)
    const last=runAt(run,l.always?'Report':id==='parallel'?'Publish':id==='capacity'?'Finish':'Ship')
    const describe=x=>x.id+' '+(x.status==='skipped'?'is skipped':x.status==='failed'?'fails':'runs')
    const label=name+' fails'
    const observed=bad&&runAt(run,bad.id)
    const mismatch=bad&&(observed.status==='skipped'?'Your run skipped '+bad.id+'. It should still run after '+name+' fails.':
      'Your run started '+bad.id+'. It should be skipped after '+name+' fails.')
    add(!bad,label,bad?mismatch:
      describe(last)+'. '+(l.always&&name!=='Ship'?'Ship is skipped.':'The expected jobs ran.'),bad?.id||last.id,name)
  }
  return checks
}
export function passed(checks){
  return !!checks.length&&checks.every(x=>x.ok)
}
export function storeDesign(s,id,next,day=localDay()){
  if(!validDesign(id,next))return s
  const l=blueprint(id)
  const key=designKey(id)
  return setDraft(s,key,next,id==='free'?null:{title:l.title,url:'#/'+key},false,day)
}
export function assessDesign(s,id,answer,day=localDay()){
  const l=blueprint(id)
  const key=designKey(id)
  const current=designState(s,id)
  if(!l?.solution||!current.checked||current.answer!==null||!Number.isInteger(answer)||answer<0||answer>2||
     !passed(grade(id,current)))return s
  const hits=Number(answer===l.correct)
  const assisted=current.help>0
  const prior=s.done[key]
  const updated=storeDesign(s,id,{...current,answer},day)
  return mark(updated,key,{count:1,hits,topic:l.topic,assisted,attempts:current.attempts,
    firstHits:prior?.firstHits??hits,firstAssisted:prior?.firstAssisted??assisted,firstAttempts:prior?.firstAttempts??current.attempts},day)
}
