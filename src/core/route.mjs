import {sequences} from './sequences.mjs'
import {practiceQueue,practical} from './practicals.mjs'
import activities from '../data/activities.json' with {type:'json'}
import {localDay,plus,distance,budget,validDay} from './dates.mjs'
import {topicBy,formNames,cases,questions,forms} from './planner.mjs'
import {closingReview,transferFor} from './targeting.mjs'
import {missions} from '../release/material.mjs'
import {workshopFor} from '../author/draft.mjs'
import {deckFor} from '../dialect/model.mjs'
import {pendingPin,pinDetail,unfinished,adaptiveDay,suggestedFocus,choiceOfCase,previewPool,isOnlyExercise,needsExercise,firstEncounters,practiceFocus} from './refresh.mjs'
import {dueCards,dueIds,weak} from './memory.mjs'

export const official={
  guide:'https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/az-400',
  exam:'https://learn.microsoft.com/en-us/credentials/certifications/exams/az-400/',
  online:'https://learn.microsoft.com/en-us/credentials/certifications/online-exams',
  agreement:'https://learn.microsoft.com/en-us/credentials/support/certification-exam-candidate-agreement',
  demo:'https://aka.ms/examdemo',
  assessment:'https://aka.ms/AZ400-PA',
  duration:'https://learn.microsoft.com/en-us/credentials/support/exam-duration-exam-experience',
  scoring:'https://learn.microsoft.com/en-us/credentials/certifications/exam-scoring-reports'
}
export const scenes=[
  {id:'flow',title:'Repair a broken pipeline',topics:['3.4','3.2'],art:'viaduct',
    goal:'Find the missing dependency, fix the YAML and keep failed tests visible.'},
  {id:'runner',title:'Get builds moving',topics:['3.3','3.8'],art:'depot',
    goal:'Choose the right runner and find the reason a build is waiting.'},
  {id:'launch',title:'Release without downtime',topics:['3.5','3.6'],art:'lake',
    goal:'Read canary signals, swap a deployment slot and know when to roll back.'},
  {id:'config',title:'Ship the tested build',topics:['3.1','3.7','3.9'],art:'snow',
    goal:'Keep the same artifact across environments and read a Bicep deployment plan.'},
  {id:'access',title:'Deploy without a password',topics:['4.1','4.2'],art:'depot',
    goal:'Scope a workload identity and replace a stored secret with federation.'},
  {id:'source',title:'Protect the release branch',topics:['2.1','2.2'],art:'viaduct',
    goal:'Choose a merge policy and undo a problematic change on a shared branch.'},
  {id:'teams',title:'Find the bottleneck',topics:['1.1','1.2','1.3'],art:'lake',
    goal:'Trace a ticket to a release and use the right measure of waiting time.'},
  {id:'signals',title:'Catch a regression',topics:['4.3','5.1','5.2'],art:'snow',
    goal:'Choose the right scan and use telemetry to identify a slow dependency.'}
]
const special={
  rest:{id:'rest',title:'Day off',goal:'No study is scheduled. Your progress is saved and upcoming study days account for the break.',art:'lake',topics:[]},
  a:{id:'a',title:'Rehearse the exam',goal:'Work through a fresh paper under time pressure. Save the decisions you want to revisit.',art:'night',topics:[]},
  repair:{id:'repair',title:'Revisit difficult decisions',goal:'Rebuild a rule you missed, then solve a related problem without hints.',art:'depot',topics:[]},
  b:{id:'b',title:'Try a second paper',goal:'Test the same objectives in new scenarios. Compare your performance with the first rehearsal.',art:'night',topics:[]},
  final:{id:'final',title:'One last recall session',goal:'Keep this short. Explain a few decisions without notes and check the appointment details.',art:'depot',topics:[]},
  exam:{id:'exam',title:'Exam day',goal:'Use your booking confirmation for the appointment time, identification requirements and check-in details.',art:'snow',topics:[]},
  past:{id:'past',title:'Choose your next goal',goal:'Your target date has passed. Pick a new date or keep practising at your own pace.',art:'lake',topics:[]}
}
export const topicOrder=scenes.flatMap(x=>x.topics)
const files={
  flow:['template','gh-call'],runner:['gh-join','pool'],launch:['rolling','environment'],
  config:['download','upstream'],access:['gh-token','groups']
}
const unitBy=new Map(scenes.map(x=>[x.id,x]))
export const dayCode=d=>d.id==='revisit'?d.id+'/'+d.topics[0]:[d.id,...(d.combined||[])].join('+')
export function validCalendarCode(code){
  if(typeof code!=='string'||code.length>100)return false
  if(['a','b','repair','final','rest'].includes(code))return true
  if(code.startsWith('revisit/'))return topicOrder.includes(code.slice(8))
  const units=code.split('+')
  return units.length<=scenes.length&&units.every(id=>unitBy.has(id))&&new Set(units).size===units.length
}
function restoreDay(code){
  if(Object.hasOwn(special,code))return special[code]
  if(code.startsWith('revisit/')){
    const t=code.slice(8)
    return {...special.repair,id:'revisit',title:topicBy[t].name,topics:[t],labs:[]}
  }
  const group=code.split('+').map(k=>unitBy.get(k))
  return {...group[0],topics:group.flatMap(s=>s.topics),combined:group.slice(1).map(s=>s.id)}
}
const endingFor=n=>n>=10?['a','repair','b','final']:n>=7?['a','repair','final']:n>=4?['a','final']:n>=2?['a']:[]
function arrange(open,p,previous){
  if(!open)return []
  const taken=previous.flatMap(d=>[d.id,...(d.combined||[])])
  const end=endingFor(open+previous.filter(d=>d.id!=='rest').length)
  const preferred=p.priority==='balanced'?[0,5,1,4,2,6,3,7].map(i=>scenes[i]):scenes
  const earlier=(p.priorTopics||[]).map(id=>unitBy.get(id)).filter(Boolean)
  const order=[...new Set([...earlier,...preferred])].filter(x=>!taken.includes(x.id))
  const remaining=end.filter(id=>!taken.includes(id)||id==='final')
  const reserve=order.length&&open>1?open-1:open
  // When the date moves extremely close, protect a last light session
  // and a first paper ahead of a second paper or a repair day.
  const priority=['final','a','b','repair'].filter(id=>remaining.includes(id)).slice(0,reserve)
  const conclusion=remaining.filter(id=>priority.includes(id))
  const learn=open-conclusion.length
  const extra=previous.filter(x=>x.id==='revisit').length
  const days=[]
  for(let i=0;i<learn;i++){
    if(i>=order.length) {
      days.push(restoreDay('revisit/'+topicOrder[(extra+i-order.length)%topicOrder.length]))
      continue
    }
    const group=learn>=order.length?[order[i]]:order.slice(Math.floor(i*order.length/learn),Math.floor((i+1)*order.length/learn))
    days.push(restoreDay(group.map(x=>x.id).join('+')))
  }
  return days.concat(conclusion.map(id=>special[id]))
}
export function route(p,today=localDay()) {
  const hasDate=validDay(p.goal)
  const left=hasDate?distance(today,p.goal):null
  const since=validDay(p.since)&&p.since<=today?p.since:today
  if(hasDate&&left<=0) {
    const current={...special[left===0?'exam':'past'],date:today,index:0}
    return {days:[current],today:current,left,status:current.id}
  }
  const elapsed=distance(since,today)
  const start=hasDate?since:plus(since,Math.floor(elapsed/12)*12)
  const n=hasDate?distance(start,p.goal):12
  const previous=p.fixed?.start===start?p.fixed.days.slice(0,n).map(restoreDay):[]
  const dates=Array.from({length:n},(_,i)=>plus(start,i))
  const available=dates.slice(previous.length).filter(date=>budget(p,date)>0)
  const upcoming=arrange(available.length,p,previous)
  let lessons=0,active=0
  const days=dates.map((date,index)=>{
    let d=previous[index]||(budget(p,date)?upcoming[active++]:special.rest)
    if(['a','b'].includes(d.id)&&budget(p,date)<80)
      d={...d,short:true,title:'Short practice',goal:'Use the time available to work on individual decisions. Allow 80 minutes to take rehearsal '+d.id.toUpperCase()+'.'}
    return {...d,date,index,studyIndex:d.id==='rest'?-1:lessons++}
  })
  return {days,today:days[distance(start,today)],left,status:hasDate?'active':'open',studyDays:lessons}
}

const compactStudy=(s,r,t)=>s.profile.priority==='pipelines'&&budget(s.profile,t.date)>=150&&
  !['final','exam','past','rest'].includes(t.id)&&r.days.some(d=>d.combined?.length)

// A learner can open an upcoming recall deck from the plan before the
// morning snapshot exists. Keep that deck even if new answers change
// which skill is weakest in the meantime.
function savedRecall(s,day) {
  if(day.topics.length)return
  return topicOrder.find(topic=>{
    const key='recall/'+topic+'/'+day.date
    return s.drafts[key]||s.done[key]
  })
}
export function assign(s,r) {
  const t=r.today
  if(t.id==='rest')return {due:[],cards:[],pool:[],sweep:[]}
  const backlog=r.days.slice(0,t.index).flatMap(d=>d.topics)
    .filter(id=>!s.done['incident/'+id]&&!t.topics.includes(id))
  const ready=dueIds(s.records,t.date).filter(id=>s.records[id].day<t.date)
  // When several topics share a teaching day, use shorter spaced rounds
  // so a deployment can still be written and carried through to release.
  // The full due queue remains available from Review.
  const compact=compactStudy(s,r,t)
  const {due,closing}=t.id==='final'?closingReview(s,t.date,ready):{due:ready.slice(0,compact?5:12)}
  const risks=weak(s)
  const carry=risks.find(x=>backlog.includes(x.id))?.id||backlog[0]
  const cards=dueCards(s.oral,t.date).filter(k=>s.oral[k].day<t.date).slice(0,compact?4:6)
  const retry=practiceQueue(s).find(x=>x.record.day<t.date)?.key
  const pin=pendingPin(s,due)
  const weakTopic=practiceFocus(s,t,risks,due)
  const pool=unfinished(s,r,risks,carry,[pin.action,retry])
  const sweep=['repair','b'].includes(t.id)?firstEncounters(s,()=>.999).filter(id=>!pin.picks?.includes(id)).slice(0,7):[]
  const caseId=choiceOfCase(s,t,t.id==='revisit'?t.topics[0]:risks[0]?.id)
  const recall=savedRecall(s,t)
  return {carry,due,cards,priority:s.profile.priority,compact,weak:weakTopic,...pin,retry,pool,caseId,sweep,...(recall?{recall}:{}),...(closing?{closing}:{})}
}

export const modeNames={test:'Check',incident:'Investigation',lab:'YAML lab',recall:'Recall',compare:'Compare',assemble:'Rebuild',
  drill:'Practice',case:'Case study',rollout:'Simulation',slot:'Simulation',paired:'Trace',timing:'Trace',brief:'Short lesson',peer:'Peer review',
  paper:'Rehearsal',review:'Review',cards:'Recall',retry:'Try again',outside:'Microsoft',reflect:'Review',guide:'Guide',release:'Release simulation',write:'Write YAML',syntax:'YAML pairs',designer:'Pipeline design',lookup:'Reference drill'}
const small={
  assemble:[6,'Put the steps back in order and leave out the distractor.'],
  compare:[5,'One detail changes. Find the clue that changes the answer.'],
  peer:[4,'Read a teammate’s proposal. Decide whether to accept it and explain why.'],
  brief:[5,'Study a worked example, hide it, then make two decisions on your own.']
}
const labs={
  paired:['Trace two pipeline runs',12,'Change the trigger and job result in Azure Pipelines and GitHub Actions.','3.4'],
  timing:['Trace a variable through YAML',12,'Predict which value is read during expansion, at job start and before each step.','3.4'],
  rollout:['Control a canary release',12,'Inspect error rates and choose how much traffic to send.','3.5'],
  slot:['Swap the booking service',15,'Preview the release, check the settings and recover a working production slot.','3.5']
}
export const paths={
  incident:'investigate',lab:'lab',recall:'recall',compare:'compare',assemble:'build',rollout:'rollout',slot:'slot',
  paired:'trace',timing:'timing',brief:'brief',peer:'review/peer',guide:'guide',paper:'paper',reflect:'report',release:'release',write:'write',syntax:'syntax',designer:'designer',lookup:'practice/reference'
}
export function activityUrl(task) {
  if(task.url) return task.url
  return '#/'+paths[task.kind]+(task.id?'/'+task.id:'')
}
const followUp={
  a:['Sit rehearsal A','Review the decisions','Explain the gaps'],
  b:['Sit rehearsal B','Compare the two papers','Repair a weak skill'],
  repair:['Revisit the hardest skill','Check your approach','Test it in context'],
  revisit:['Reopen the example','Try a different case','Recall and mix'],
  final:['Finish with light recall'],
  exam:['Before you check in'],
  past:['Choose your next step']
}

// A learner can also revisit due questions individually, in a custom set,
// or from bookmarks. Keep their place in the morning selection unchanged.
export function reviewPortion(s,date,minutes) {
  const key='review/'+date
  const morning=s.plans[date]
  const size=s.done[key]?.count||(minutes<=45?3:minutes<=90?5:minutes<=180?8:10)
  const ids=(morning?.due||[]).slice(0,size)
  return portion(s,key,ids,morning?.replied)
}
export function closingPortion(s,date) {
  const morning=s.plans[date]
  return portion(s,'mix/'+date,morning?.closing||[],morning?.replied)
}
function portion(s,key,ids,answers={}) {
  const open=s.active?.key===key?s.active.rows.map(row=>row.id):null
  const ordered=open||ids.filter(id=>!Object.hasOwn(answers,id))
  const hits=ids.filter(id=>answers[id]).length
  return {key,ids,ordered,hits}
}

// A shortened or missed start should not lose the diagnostic. Give the
// check one slot, on the next teaching day with enough time. A deliberate
// move to Optional retains its original date and remains reversible.
function placementDate(s,r) {
  const key='test/placement'
  const done=s.done[key]
  if(done)return done.plannedFor||done.first
  const deferred=Object.keys(s.later).find(date=>s.later[date].includes(key))
  if(deferred)return deferred
  const eligible=d=>unitBy.has(d.id)&&budget(s.profile,d.date)>=45
  const held=s.active?.key===key&&s.active.plannedFor
  if(held&&r.days.some(d=>d.date===held&&d.date>=r.today.date&&eligible(d)))return held
  return r.days.find(d=>d.date>=r.today.date&&eligible(d))?.date
}
// Forecast in date order. Many practice activities have a single shared
// completion key. Once one occupies a slot, later previews cannot spend
// the same minutes again. Missed work from the past is still eligible for
// catch-up. Existing snapshots and deliberate, dated retries remain intact.
export function calendarRows(s,r,catalog,through=r.days.length-1) {
  const reserved=new Set()
  return r.days.slice(0,through+1).map(day=>{
    const future=day.date>r.today.date&&!s.plans[day.date]
    const p=planDay(s,r,catalog,day,future?reserved:null)
    for(const t of p.tasks){
      if(day.date>=r.today.date||t.completed)reserved.add(t.key)
    }
    return {day,plan:p}
  })
}
export function plan(s,r,catalog,day=r.today) {
  if(day.date>r.today.date&&!s.plans[day.date]&&r.days[day.index]===day)
    return calendarRows(s,r,catalog,day.index).at(-1).plan
  return planDay(s,r,catalog,day)
}
function planDay(s,r,catalog,day,reserved) {
  const date=day.date, active=date===r.today.date
  const available=budget(s.profile,date)
  if(day.id==='rest')return packDay(s,[],{date,minutes:0,available:0,titles:[]})
  const minutes=day.id==='final'?Math.min(45,available):day.id==='exam'?5:available
  const assignment=s.plans[date]|| (active?assign(s,r):{
    pool:previewPool(day).filter(key=>!reserved?.has(key)),
    caseId:choiceOfCase(s,day,undefined,reserved),recall:savedRecall(s,day)
  })
  const pipelinesFirst=(assignment.priority||s.profile.priority)==='pipelines'
  const compact=assignment.compact??compactStudy(s,r,day)
  const all=[]
  const focus=day.topics[0]
  const placement=unitBy.has(day.id)&&minutes>=45&&date===placementDate(s,r)
  const opening=(day.studyIndex??day.index)===0&&!!focus
  const firstDay=opening||placement
  const test=['a','b'].includes(day.id)
  const paper=test&&minutes>=80
  const sequence=sequences[day.id]
  const prior=r.days.slice(0,day.index).findLast(d=>d.id!=='rest')
  const todayKey=kind=>kind+'/'+date
  const make=(stage,priority,kind,id,title,time,why,other={})=>{
    const key=other.key||kind+(id?'/'+id:'')
    if(reserved?.has(key))return
    const duplicate=all.find(x=>x.key===key)
    if(duplicate) {
      duplicate.priority=Math.min(duplicate.priority,priority)
      if(other.pinned) duplicate.pinned=true
      return duplicate
    }
    const task={kind,id,key,title,time,why,date,stage,priority,index:all.length,completed:s.done[key],...other}
    all.push(task)
    return task
  }
  function activity(key,stage,priority=4,extra={}) {
    const [kind,id='']=key.split('/')
    const add=(title,time,why,topic)=>make(stage,priority,kind,id,title,time,why,{topic,...extra})
    if(kind==='incident'&&topicBy[id]) return add(catalog.stories[id]?.title||topicBy[id].name,18,
      topicBy[id].name+'. Inspect the evidence and explain your decision.',id)
    if(kind==='lab') {
      const c=catalog.labs[id]
      if(c) return add(c.title,c.minutes,c.objective,c.topic)
    }
    if(labs[kind]) return add(...labs[kind])
    const info=activities[kind]?.[id]
    if(info) {
      if(isOnlyExercise(key)&&!extra.supplement) priority=Math.min(priority,3.8)
      return add(info.title,...small[kind],info.topic)
    }
  }
  const drill=(id,title,why,options,priority=4)=>{
    const key=todayKey(id)
    const n=s.done[key]?.count||(s.active?.key===key?s.active.rows.length:options.limit)
    make(2,priority,'drill',id,title,n*2,why,{key,options:{coverage:day.id!=='final',...options,limit:n},topic:s.done[key]?.topic||options.topic})
  }
  if(day.id==='exam') make(0,0,'outside','details','Check your exam details',5,'Confirm your appointment time with the provider.',
    {url:official.exam,completed:s.done['outside/details']?.day===date?s.done['outside/details']:null})
  const diagnostic=()=>make(0,0,'test','placement','Find your starting point',20,
    'Ten decisions across five domains. Flag guesses so your next set targets the gaps.',{options:{form:'placement',plannedFor:date}})
  if(placement&&opening)diagnostic()
  if(paper) {
    make(0,0,'paper',day.id,formNames[day.id],80,'Forty questions. You can flag and revisit answers before submitting.')
    const last=s.history.find(h=>h.form===day.id&&h.rows.some(row=>!row.blank))
    const count=last?.rows.filter(row=>!row.right||row.flag||(row.confidence!=null&&row.confidence<2)).length
    if(count) make(1,1,'reflect',last.id,'Explain your misses and guesses',Math.min(40,Math.max(5,2*count)),
      'Work through each marked decision and save a rule for next time.',{url:'#/report/'+last.id+'/review'})
    if(!last&&!s.done['paper/'+day.id]&&!(s.later[date]||[]).includes('paper/'+day.id)) make(1,1,'reflect','after-'+day.id,'Review marked decisions',20,
      'Reserved for misses, flags and guesses. The review time adjusts to your answers after submission.',{url:'#/paper/'+day.id,preview:true})
  }
  const review=reviewPortion(s,date,minutes)
  if(review.ids.length&&!['exam','past'].includes(day.id)) {
    const {key,ids,ordered,hits}=review
    const n=ids.length
    const why=ordered.length&&ordered.length<n&&!s.done[key]?
      'You answered '+(n-ordered.length)+' elsewhere today. Continue with the remaining '+ordered.length+'.':
      'Return to '+n+' earlier decision'+(n===1?'':'s')+'. '+(day.id==='final'?'Recent rehearsal mistakes come first.':'Confident errors come first.')
    make(paper?1:0,1,'review',date,'Recall earlier decisions',n*2,why,
      {key,options:{ordered},completed:s.done[key]||(!ordered.length?{day:date,count:n,hits}:null)})
  }
  if(assignment.cards?.length&&!['exam','past'].includes(day.id)) {
    const n=assignment.cards.length
    make(paper?1:0,minutes<=30&&day.id!=='final'?4.2:2,'cards',date,'Recall '+n+' earlier '+(n===1?'card':'cards'),Math.ceil(n*1.5),
      'Explain a decision from a previous session before you check the answer.',{url:'#/recall/due/'+date})
  }
  if(placement&&!opening)diagnostic()
  const revisit=sequences[prior?.id]?.revisit
  if(revisit&&minutes>=45&&!(adaptiveDay(day)&&s.done['peer/peer-'+revisit]?.first<date))
    activity('peer/peer-'+revisit,paper?1:0,3,{spaced:true})
  const lockedTopic=kind=>s.done[todayKey(kind)]?.topic||(s.active?.key===todayKey(kind)&&s.active.topic)
  const locked=lockedTopic('target')
  const check=firstDay&&!locked&&transferFor(s,date,assignment,{placement:true})
  const target=locked||questions[check?.from]?.topic||(firstDay?practiceFocus(s,day,weak(s),assignment.due):assignment.weak)||suggestedFocus(day)
  const bench=focus||assignment.recall||target
  const combined=(day.combined||[]).map(id=>sequences[id])
  if(sequence) {
    sequence.work.forEach((items,i)=>items.forEach(([key,priority])=>activity(key,i,priority)))
    // With fewer than eight teaching days, give each extra domain an
    // investigation and a hands-on task before spending time on extensions.
    for(const queue of combined) {
      const more=queue.work.flat()
      const practice=more.find(([key])=>/^(lab|assemble|rollout|timing|slot)/.test(key))
      for(const [key,priority] of more.filter(([key])=>key.startsWith('incident/'))) activity(key,1,priority===0?2:5)
      if(practice) activity(practice[0],1,2)
    }
  }
  if(assignment.carry&&!['final','exam','past'].includes(day.id)) {
    activity('incident/'+assignment.carry,1,2.9,{late:true})
  }
  if(assignment.pin&&!['exam','final','past'].includes(day.id)) {
    const pin=pinDetail(assignment.pin)
    if(assignment.picks?.length&&pin) make(1,2,'drill','pin',pin.title,assignment.picks.length*2,
      'Apply the pinned skill to a new question.',{key:todayKey('pin'),topic:pin.topic,pinned:true,options:{ordered:assignment.picks,topic:pin.topic}})
    else activity(assignment.action||'brief/'+assignment.pin,1,2,{pinned:true})
  }
  const retake=practical(assignment.retry)
  if(retake&&day.id!=='exam'&&day.id!=='final'&&s.done[retake.key]) {
    const {key,title,time,topic,url,retry}=retake
    make(1,3,'retry',key,title,time,'Return to an earlier miss or assisted attempt. Try it without hints today.',
      {key:todayKey('retry'),topic,url:s.redo?.[key]?url:retry,completed:s.done[key].day>=date?s.done[key]:null})
  }
  const adaptive=adaptiveDay(day)
  if(adaptive) {
    const skill=day.id==='revisit'?focus:target
    const prior=s.done['incident/'+skill]
    if(!paper&&(!prior||prior.first>=date)) activity('incident/'+skill,0,2)
    const study=cases.find(c=>c.id===assignment.caseId)
    const sweep=assignment.sweep
    if(sweep?.length)make(1,3,'drill','gaps','Practise missed topics',sweep.length*2,
      'These questions cover skills you hadn’t practised when the day began.',{key:todayKey('gaps'),options:{ordered:sweep}})
    if(study) make(2,sweep?.length?5:minutes<=45?4:3,'case',study.id,study.title,12,
      'Carry one brief through six decisions. '+study.focus+'.',{options:{ordered:study.ids,plannedFor:date}})
    if(day.id==='repair') {
      make(1,2,'outside','assessment','Take Microsoft’s practice assessment',55,'Check your reasoning on Microsoft’s sample material. Sign-in is required.',{url:official.assessment})
    }
  }
  const mission=day.id==='source'||compact&&day.combined?.includes('source')?missions[0]:day.id==='repair'?missions[1]:null
  const dialect=deckFor(({flow:'jobs',runner:'triggers',launch:'delivery',config:'data',access:'mix'})[day.id])
  if(dialect)make(2,8.5,'syntax',dialect.id,dialect.title,6,
    'Fill six gaps as you switch between Azure Pipelines and GitHub Actions.',{topic:dialect.topic})
  const workshops=[...(files[day.id]||[])]
  if(compact&&day.combined?.includes('launch'))workshops.push('rolling')
  for(const [index,id] of workshops.entries()) {
    const w=workshopFor(id)
    const priority=compact&&id==='rolling'?2.9:!index&&day.id!=='flow'&&minutes>=150&&pipelinesFirst?
      ['runner','launch'].includes(day.id)?3.7:4:8
    make(2,priority,'write',id,w.title,w.minutes,'Read a '+w.platform+' example, complete one file and write another from memory.',{topic:w.topic})
  }
  if(mission)make(2,compact&&mission===missions[0]?2.95:minutes>=150&&pipelinesFirst?3.95:6,'release',mission.id,
    mission.title,mission.time,mission.brief,{topic:mission.topic})
  // Only surface extra activities if they fit. This makes gaps from earlier
  // study days actionable without dumping the whole backlog into the plan.
  const pool=assignment.pool||[]
  const missingLabs=minutes>=150?pool.filter(key=>key.startsWith('lab/')).slice(0,compact?2:1):[]
  for(const [index,key] of pool.entries()) {
    const priority=missingLabs.includes(key)?(compact?2.9:3.9):!adaptive?7.5:index<4&&needsExercise(key)?2.95:index<2?3.5:index<7?4.5:6.5
    activity(key,adaptive&&index<6?1:2,priority,{supplement:true,late:!adaptive&&!s.drafts[key]})
  }
  if(!['exam','final'].includes(day.id)) {
    const waiting=placement&&!s.done['test/placement']&&!s.later[date]?.includes('test/placement')
    const saved=locked&&(s.active?.key===todayKey('target')?s.active:s.history.find(h=>h.key===todayKey('target')))
    const pair=locked?saved?.pair:check||(!waiting&&active&&transferFor(s,date,assignment,{topic:target}))
    const why=waiting?'The starting check helps select a topic.':
      pair?'First, try “'+questions[pair.from].concept+'” with different constraints. Then practise the wider topic.':
      assignment.weak===target||firstDay&&weak(s).some(t=>t.id===target)?
        'An earlier miss, guess or assisted attempt put this topic in the rotation. The set favours questions you haven’t seen.':
        'Use a new scenario to practise this topic. Fresh questions come first.'
    drill('target',waiting?'Practise one skill':topicBy[target].name,why,
      {topic:target,limit:minutes>=90?5:3,...(pair?{pair}:{})},3)
  }
  if(day.id!=='exam') {
    make(2,3,'recall',bench,'Explain it from memory',8,topicBy[bench].name,
      {topic:bench,key:'recall/'+bench+'/'+date,url:'#/recall/'+bench+'/'+date})
    if(day.id==='final') make(2,2,'outside','demo','Try the official exam sandbox',8,'Get familiar with navigation and review. Use your booking confirmation to check the time.',{url:official.demo})
    if(day.id==='final'){
      const {key,ids,ordered,hits}=closingPortion(s,date)
      const fromPaper=ids.some(id=>['a','b'].some(form=>forms[form].includes(id)))
      if(ids.length)make(2,3,'drill','mix',fromPaper?'Revisit rehearsal decisions':'Revisit earlier decisions',ids.length*2,
        'Use familiar questions to double-check earlier misses and guesses. No new material.',
        {key,options:{ordered,limit:ordered.length},completed:s.done[key]||(!ordered.length?{day:date,count:ids.length,hits}:null)})
    }else if(!paper) drill('mix','Mix the exam domains','Switch between topics without seeing the topic label.',
      {limit:minutes<90?5:minutes<150?8:minutes<210?10:15},4)
    if(focus||paper||day.id==='repair') {
      const t=day.topics.at(-1)||target
      if(!adaptive||!s.done['guide/'+t]||s.done['guide/'+t].first>=date)make(2,7,'guide',t,'Review the worked example',8,topicBy[t].name,{topic:t})
      const hard=lockedTopic('hard')||bench
      drill('hard','Try five harder scenarios',topicBy[hard].name,{limit:5,topic:hard,level:'challenge'},7)
    }
  }
  const titles=test&&!paper?['Practise a decision','Check your approach','Recall and mix']:sequence?.aims||followUp[day.id]
  return packDay(s,all,{date,minutes,available,paper,titles})
}

// Keep activity order independent of the order in which the learner finishes
// things. Only a deliberate change to the budget or a deferral moves work.
function packDay(s,all,{date,minutes,available,paper,titles}) {
  const later=s.later[date]||[]
  const ranked=all.slice().sort((a,b)=>a.priority-b.priority||a.index-b.index)
  const selected=new Set()
  let used=0
  let hasPaper=false
  for(const item of ranked) {
    // On a 90-minute rehearsal day leave any spare minutes for checking
    // flags. A five-minute unrelated exercise can wait until after review.
    if(paper&&minutes<120&&hasPaper&&!['paper','reflect'].includes(item.kind))continue
    if(later.includes(item.key)) {
      item.deferred=true
      continue
    }
    const withPaper=hasPaper||item.kind==='paper'
    const fits=time=>{
      const sum=used+time
      const blocks=withPaper?1+Math.ceil((sum-80)/60):Math.ceil(sum/60)
      return sum+Math.max(0,blocks-1)*5<=minutes
    }
    // Keep an interleaved set on longer study days even when the learner
    // needs extra time for a workshop or a retry. Once opened it stays fixed.
    if(item.id==='mix'&&item.kind==='drill'&&!item.options.ordered&&minutes>=90&&!item.completed&&s.active?.key!==item.key) {
      for(let n=item.options.limit-1;n>=3&&!fits(item.time);n--){
        if(fits(n*2)){
          item.options.limit=n
          item.time=n*2
        }
      }
    }
    if(fits(item.time)) {
      selected.add(item.key)
      used+=item.time
      hasPaper=withPaper
    }
  }
  const order=(a,b)=>a.stage-b.stage||a.index-b.index
  const tasks=all.filter(t=>selected.has(t.key)).sort(order)
  const optional=all.filter(t=>!selected.has(t.key)&&(!t.supplement||t.deferred)&&!t.preview).sort((a,b)=>Number(!!b.deferred)-Number(!!a.deferred)||order(a,b))
  const next=tasks.find(x=>!x.completed&&!x.preview)
  const groups=blocks(tasks,titles)
  const breaks=Math.max(0,groups.length-1)*5
  const total=used+breaks
  return {tasks,optional,groups,minutes,available,breaks,total,next,date,
    finished:tasks.filter(t=>t.completed).length,
    remaining:tasks.filter(t=>!t.completed).reduce((a,t)=>a+t.time,0)}
}

export function blocks(tasks,titles=[]) {
  const result=[]
  const left=tasks.slice()
  const take=n=>{
    const items=left.splice(0,n)
    const time=items.reduce((sum,t)=>sum+t.time,0)
    const remaining=items.reduce((sum,t)=>sum+(t.completed?0:t.time),0)
    result.push({items,time,remaining,complete:!remaining})
  }
  const sum=()=>left.reduce((total,t)=>total+t.time,0)
  if(left[0]?.kind==='paper') take(1)
  let count=Math.min(left.length,Math.ceil(sum()/60))
  while(count>1) {
    const goal=sum()/count
    let size=0,diff=Infinity,index=1
    for(let i=0;i<=left.length-count;i++) {
      size+=left[i].time
      const d=Math.abs(goal-size)+(left[i].stage===left[i+1]?.stage?5:0)
      if(d<diff){diff=d;index=i+1}
    }
    take(index)
    count--
  }
  if(left.length) take(left.length)
  return result.map((g,i)=>{
    const items=g.items
    let title=titles[i]
    if(items[0].kind==='paper') title=titles[0]
    else if(result.length===1&&titles.length>1) title=items.length===1?modeNames[items[0].kind]:items.some(t=>t.kind==='incident')?'Investigate and practise':'Practise and recall'
    else if(i===result.length-1&&items.some(t=>t.kind==='drill'||t.kind==='recall')) title='Recall and apply'
    else if(i===1&&items[0].kind==='outside') title='Check your understanding'
    if(!i&&items[0].kind!=='paper'&&title?.startsWith('Sit rehearsal')) title='Short practice'
    return {...g,title:title||'Extra practice'}
  })
}
