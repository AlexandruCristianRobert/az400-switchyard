import React,{useState,useRef,useEffect} from 'react'
import {ArrowRight,ArrowUpRight,Check,ChevronRight,ChevronDown,ChevronUp,Play,CalendarDays,Clock3,Settings2,RotateCcw,Lightbulb,ArrowDownToLine,Ellipsis,FlaskConical,FileSearch2,SquareCode,PanelsTopLeft,AudioLines,MessagesSquare,ClipboardCheck,BookOpen,TrainFront,MapPin,Repeat2,Timer,GitBranch,MousePointerClick,ListChecks,Shuffle,NotebookPen,Flag,PanelRightOpen,CircleCheck,ChartNoAxesCombined,ArchiveRestore} from 'lucide-react'
import {Button,IconButton,TaskLink,Time,Meter,Source,useApp,go,Empty,Note} from '../base/ui'
import {duration,formatDay,localDay} from '../core/dates.mjs'
import {externalCompletion,defer} from '../core/state.mjs'
import {dueCards,dueIds,weak} from '../core/memory.mjs'
import {modeNames,plan,activityUrl,official} from '../core/route.mjs'
import {catalog,topicName} from '../core/planner.mjs'
import {sparks} from './sparks.mjs'
import {practiceQueue} from '../core/practicals.mjs'
import {windowFor} from '../core/pace.mjs'
import './route.css'

const icons={test:ListChecks,release:TrainFront,write:SquareCode,syntax:GitBranch,incident:FileSearch2,lab:SquareCode,recall:AudioLines,compare:Shuffle,assemble:PanelsTopLeft,
  slot:Repeat2,brief:BookOpen,peer:MessagesSquare,timing:Clock3,cards:AudioLines,retry:RotateCcw,
  drill:ClipboardCheck,case:BookOpen,rollout:GitBranch,paired:Repeat2,paper:Timer,review:ArchiveRestore,outside:ArrowUpRight,reflect:NotebookPen,guide:BookOpen}
const verbs={test:'Start check',release:'Lead the release',write:'Write YAML',syntax:'Practise YAML',incident:'Investigate',lab:'Open lab',recall:'Start recall',compare:'Compare',assemble:'Rebuild',
  slot:'Practise a swap',brief:'Start lesson',peer:'Review a proposal',timing:'Trace a variable',cards:'Review cards',retry:'Practise again',
  drill:'Start practice',case:'Start case',rollout:'Start rollout',paired:'Trace a run',paper:'View rehearsal',review:'Start review',outside:'Open Microsoft',reflect:'Review paper',guide:'Open guide'}
// The poster is wider than its visible area on phones. Include the hidden
// width in the browser's image choice so high-density screens stay sharp.
export function Scenery({art,banner=false}) {
  const path='./images/'+art
  const width=art==='viaduct'?2098:2100
  return <img alt="" className={banner?'scenery':undefined} fetchPriority={banner?'high':'auto'}
    sizes={banner?'(max-width: 600px) clamp(490px, 135vw, 700px), 1260px':'(max-width: 600px) max(445px, 100vw), 860px'}
    srcSet={path+'-1120.webp 1120w, '+path+'.webp '+width+'w'} src={path+'.webp'}/>
}
function Banner({day,p}) {
  const {s,calendar,modal,day:today,pace}=useApp()
  const here=day.date===today
  const next=(here&&pace.next)||p.next
  const exam=['exam','past'].includes(day.id)
  const rest=day.id==='rest'
  const open=s.active&&here&&(!exam||s.active.deadline)
  const resume=here&&s.last&&s.last.key===next?.key
  const night=day.art==='night'
  return <section className={'banner '+day.art}>
    <Scenery art={day.art} banner/>
    <div className="landscape-copy">
      <div className="dateline row">
        <CalendarDays size={17}/>{formatDay(day.date,true)}
        {!exam&&!rest&&<><i/> Day {day.studyIndex+1} of {calendar.studyDays}</>}
      </div>
      <h1>{here&&!next&&!open&&!exam&&!rest?'Today’s plan is complete':day.title}</h1>
      <p>{open?'Continue '+s.active.title+' from decision '+(s.active.index+1)+' of '+s.active.rows.length+'.':
        !next&&day.id==='final'?'That’s enough for today. Check your appointment and put your study notes away.':
        !next&&!exam&&!rest?'Your work is saved. Take a break or preview your next session.':day.goal}</p>
      <div className="wrap banner-action">
        {open?<Button href="#/session"><Play size={16} fill="currentColor"/> Resume session</Button>:
        day.id==='past'?<Button onClick={()=>modal({kind:'date'})}>Edit study plan</Button>:
        next?<TaskLink className="button primary" task={next}>
          <Play size={15} fill="currentColor"/>{resume?'Continue':verbs[next.kind]}{next.kind==='test'?' · 10 questions':''}
        </TaskLink>:here&&!exam&&p.tasks.length?<Button href={day.id==='final'?'#/recap':'#/recap/'+today}>Personal recap <ArrowRight size={16}/></Button>:
          <Button href="#/route">View schedule</Button>}
        {next&&!open&&<Time value={next.time}/>}
        {!here&&<a className="link" href="#/">Return to today</a>}
      </div>
    </div>
    <a className="course-ticket" href="#/route"><TrainFront size={17}/>AZ-400<span>DevOps Engineer</span></a>
  </section>
}

export function Row({task,current,date,canMove,optional,highlight=false}) {
  const {change}=useApp()
  const Icon=icons[task.kind]
  const [detail,show]=useState(highlight)
  const ref=useRef(null)
  useEffect(()=>{
    if(!highlight)return
    const frame=requestAnimationFrame(()=>{
      ref.current?.querySelector('.task')?.focus({preventScroll:true})
      ref.current?.scrollIntoView({block:'center'})
    })
    return ()=>cancelAnimationFrame(frame)
  },[highlight])
  const done=task.completed
  const denominator=task.kind==='reflect'?done?.retried:done?.count
  const external=task.kind==='outside'
  return <li ref={ref} data-task={task.key} className={'activity'+(current?' current':'')+(done?' complete':'')}>
    <div className="task-row">
      <TaskLink className="task" task={task}>
        <span className="task-icon">{done?<Check size={20} aria-label="Complete"/>:<Icon size={20}/>}</span>
        <span className="task-info">
          <small>{current?'Up next · ':''}{task.preview?'After submission · ':task.pinned?'Pinned · ':task.late?'Catch up · ':task.spaced?'Earlier skill · ':task.supplement?'Extra practice · ':''}{modeNames[task.kind]}{task.topic?' '+task.topic:''}</small>
          <strong>{task.title}</strong>
        </span>
        <Time value={task.time}/>
        {external?<ArrowUpRight size={17}/>:<ChevronRight size={17}/>}
      </TaskLink>
      <IconButton label={'Details for '+task.title} className="task-detail" aria-expanded={detail} onClick={()=>show(!detail)}>
        {detail?<ChevronUp size={18}/>:<Ellipsis size={19}/>}
      </IconButton>
    </div>
    {(detail||external)&&<div className="task-explainer stack tight">
      <p>{task.why}</p>
      {external&&<button className="link" onClick={()=>change(prev=>externalCompletion(prev,task.key,!done))}>
        {done?'Undo completion':'Mark as done'}
      </button>}
      {canMove&&!task.preview&&((!done&&!optional)||task.deferred)&&<button className="link" onClick={()=>change(prev=>defer(prev,task.key,date))}>
        {task.deferred?'Restore to plan':'Move to optional'}</button>}
      {done&&<small>Completed on {formatDay(done.day)}{done.hits!=null&&denominator?' · '+done.hits+'/'+denominator+(task.kind==='reflect'?' retries correct':' correct'):''}</small>}
    </div>}
  </li>
}

function SessionGroup({block,index,open,date,canMove,highlight}) {
  const current=block.items.some(t=>t.key===open)
  const [manual,set]=useState(null)
  const expanded=manual&&manual.key===open?manual.open:current||block.items.some(t=>t.key===highlight)
  const state=block.complete?'finished':current?'live':'future'
  return <section className={'block '+state}>
    <button className="block-heading" aria-expanded={expanded} onClick={()=>set({key:open,open:!expanded})}>
      <span className="track-node">{block.complete?<Check size={16}/>:index+1}</span>
      <span><strong>{block.title}</strong>{!expanded&&<small>{block.complete?'All activities complete':block.items.length+' '+(block.items.length===1?'activity':'activities')+(index?' · 5 min break before':'')}</small>}</span>
      <Time value={block.time}/>{expanded?<ChevronUp size={18}/>:<ChevronDown size={18}/>}
    </button>
    {expanded&&<ol>{block.items.map(task=><Row key={task.key} current={task.key===open} task={task} date={date} canMove={canMove} highlight={task.key===highlight}/>)}</ol>}
    {current&&index>0&&block.items[0].key===open&&<small className="rest">Take five minutes before you start this block.</small>}
  </section>
}
export function DailyPlan({p,day}) {
  const {modal,day:now,s,pace,section,detail}=useApp()
  const highlight=section==='day'&&detail==='target'?'target/'+day.date:null
  if(day.id==='rest')return <section className="agenda panel stack">
    <h2>{day.date===now?'No study today':'No study on '+formatDay(day.date)}</h2>
    <p>New calendar exports skip this day. Remove any reminders you imported earlier in your calendar app. Your work stays saved.</p>
    {day.date>=now&&<Button variant="secondary" onClick={()=>modal({kind:'date',date:day.date})}><Settings2 size={16}/>Make this a study day</Button>}
  </section>
  const canAdjust=day.date>=now&&!['exam','past'].includes(day.id)
  const canMove=canAdjust&&day.id!=='final'
  const hideTimer=day.id==='exam'
  const canFocus=day.date===now&&!['exam','past'].includes(day.id)&&!pace.clock&&!s.active?.deadline&&windowFor(p)
  const next=(day.date===now&&pace.next)||p.next
  return <section className="agenda">
    <div className="split wrap">
      <h2>{day.date===now?'Today’s plan':formatDay(day.date,true)}</h2>
      <div className="wrap plan-tools">
        {canFocus&&<button className="link" onClick={()=>modal({kind:'pace'})}><Timer size={16}/>Study timer</button>}
        {canAdjust&&<button className="link adjust" onClick={()=>modal({kind:'date',date:day.date})}>
          <Settings2 size={16}/>{s.profile.overrides[day.date]?duration(p.minutes)+' available':'Adjust time'}</button>}
      </div>
    </div>
    <div className="agenda-metrics">
      <span>{p.finished} of {p.tasks.length} complete</span>
      <Meter value={p.finished} total={p.tasks.length} label="Plan completion"/>
      {!hideTimer&&<span>{p.finished?duration(p.remaining)+' of work left':duration(p.total)+(p.breaks?' incl. breaks':' planned')}</span>}
    </div>
    {day.date>now&&<small className="forecast">Preview an activity or start early. Review questions are added on the day.</small>}
    {day.combined?.length>0&&<small className="forecast">This schedule combines topics. Check optional work for anything that didn’t fit.</small>}
    {['a','b'].includes(day.id)&&p.available<80&&<Note type="hint">A full paper needs 80 minutes. Allow more time or use the shorter practice below.</Note>}
    {['a','b'].includes(day.id)&&p.available>=80&&p.available<120&&<Note>
      Reserve 80 minutes for the paper. If the review runs over, return to <a href="#/history">Results</a> later to finish it.
    </Note>}
    {!!p.groups.length&&<div className="day-track">
      {p.groups.map((g,index)=><SessionGroup key={index} block={g} index={index} open={next?.key} date={day.date} canMove={canMove} highlight={highlight}/>)}
    </div>}
    {!p.tasks.length&&<p>No activities left in the main plan. Restore one below or adjust your time.</p>}
    {!!p.optional.length&&<details className="optional"><summary>Optional work ({p.optional.length})</summary>
      <ol>{p.optional.map(task=><Row key={task.key} task={task} date={day.date} canMove={canMove} optional/>)}</ol>
    </details>}
  </section>
}

function MiniRun({version,asked}) {
  const start=version?5:3
  return <div className="mini-run" role="img" aria-label={'Fares completes at minute 3. Tickets completes at minute 5. Package '+(asked?'starts at minute '+start:'start time unknown.')}>
    <div className="mini-row"><span>Fares</span><div><i style={{width:'42.857%'}}>3 min</i></div></div>
    <div className="mini-row"><span>Tickets</span><div><i style={{width:'71.429%'}}>5 min</i></div></div>
    <div className="mini-row"><span>Package</span><div>{asked?<i className="dependent" style={{marginLeft:start*100/7+'%',width:'28.571%'}}>2 min</i>:<span>?</span>}</div></div>
  </div>
}
function QuickDecision({item,unit,date}) {
  const {s,change}=useApp()
  const key='spark/'+date+'/'+unit
  const data=s.drafts[key]||{variant:0,answers:[]}
  const i=data.variant
  const selected=data.answers[i]
  const asked=Number.isInteger(selected)
  const correct=selected===item.answers[i]
  const update=value=>change(prev=>({...prev,drafts:{...prev.drafts,[key]:value}}))
  const choose=index=>{
    const answers=data.answers.slice()
    answers[i]=index
    update({...data,answers})
  }
  return <section className="quick">
    <div className="split">
      <div className="row"><Lightbulb size={18}/>Quick decision</div>
      {asked?<IconButton className="spark-reset" label="Try the decision again" onClick={()=>choose(null)}><RotateCcw size={16}/></IconButton>:<small>1 min</small>}
    </div>
    <h3>{item.title}</h3>
    <p>{item.sub}</p>
    {item.nodes&&<MiniRun asked={asked} version={i}/>}
    <code className="spark-code">{item.code[i]}</code>
    {!asked?<div className="quick-choices">
      {item.choices.map((choice,j)=><button onClick={()=>choose(j)} key={choice}>{choice}</button>)}
    </div>:<div role="status" className="spark-result">
      <p><strong>{correct?'That’s right.':item.choices[item.answers[i]]+'.'}</strong> {item.why[i]}</p>
      <button className="link" onClick={()=>update({...data,variant:i?0:1})}><Repeat2 size={17}/>{i?'See the first version':'Change one detail'}</button>
      {data.answers.filter(Number.isInteger).length===2&&<a href={'#/'+item.link} className="link">{item.action||'Open the lesson'} <ArrowRight size={16}/></a>}
    </div>}
    {!asked&&i===1&&<button className="link" onClick={()=>update({...data,variant:0})}>Back to first version</button>}
  </section>
}
function Appointment({exam=false}){
  return <section className="side-hints appointment">
    <h3>{exam?'Before you check in':'Before tomorrow'}</h3>
    <p>Use your provider’s confirmation to check the time zone, ID requirements and location. A Switchyard target date doesn’t reserve a seat.</p>
    <details>
      <summary>Taking it online?</summary>
      <p>Run the system test on the computer and network you’ll use. For Pearson VUE, open your Learn profile and go to Certifications to find your appointment.</p>
      <Source url={official.online}>Microsoft’s online exam guide</Source>
    </details>
    <p>Close study apps and put away personal notes before the exam.</p>
    <Source url={official.agreement}>Exam candidate agreement</Source>
  </section>
}
function Reminder({day}) {
  const {s,calendar,plan}=useApp()
  if(day.id==='rest'){
    const next=calendar.days.find(d=>d.date>day.date&&d.id!=='rest')
    return <aside className="stack loose"><section className="side-hints">
      {next?<><h3>Next session · {formatDay(next.date,true)}</h3>
        <a className="list-item" href={'#/day/'+next.date}>{next.title} <ArrowRight size={16}/></a></>:
        <><h3>No later study days</h3><a className="link" href="#/route">Review the calendar <ArrowRight size={16}/></a></>}
    </section></aside>
  }
  if(day.id==='exam')return <aside className="stack loose"><Appointment exam/></aside>
  if(day.id==='final')return <aside className="stack loose">
    <section className="side-hints">
      <h3>Keep this session short</h3>
      <p>Use the small review set in the plan. You can leave the rest of the queue for another day.</p>
      <a href="#/recap" className="list-item">My personal recap <ChevronRight size={16}/></a>
      {Object.keys(s.notes).length>0&&<a href="#/notes" className="link">Read my rules <ArrowRight size={15}/></a>}
    </section>
    <Appointment/>
  </aside>
  const misses=weak(s)
  const waiting=dueIds(s.records,calendar.today.date)
  const planned=plan.tasks.find(t=>t.kind==='review')
  const included=planned&&!planned.completed?planned.options.ordered.filter(id=>waiting.includes(id)).length:0
  const waitingCards=dueCards(s.oral,calendar.today.date)
  const cardBlock=plan.tasks.find(t=>t.kind==='cards')
  const today=day.date===calendar.today.date
  const limit=Math.min(10,waiting.length)
  const again=practiceQueue(s)
  const item=sparks[day.id]||sparks.repair
  return <aside className="stack loose">
    <QuickDecision item={item} date={day.date} unit={day.id}/>
    <div className="side-hints">
      {misses.length>0?<><h3>One skill to revisit</h3>
        <p>{misses[0].name}. {misses[0].blind?'Start with the answer you felt confident about.':'Try explaining it without notes.'}</p>
        <a className="link" href={'#/guide/'+misses[0].id}>Read the example <ArrowRight size={15}/></a>
      </>:<><h3>How this plan works</h3>
        <p>Inspect a run, try a fix and explain the result from memory. Missed answers and guesses return for another try.</p>
        <a className="link" href="#/route">View study plan <ArrowRight size={15}/></a>
      </>}
      {today&&!!waiting.length&&<a className="list-item" href="#/review">{included?included+' left in today’s review':
        planned?.completed?'Today’s review is complete':'Optional review · '+limit+' question'+(limit===1?'':'s')}<ChevronRight size={16}/></a>}
      {today&&waiting.length>included&&<small>{included||planned?.completed?'Any extra questions in Review can wait.':'The plan sets your pace. The review queue is optional.'}</small>}
      {today&&!!waitingCards.length&&!cardBlock?.completed&&<a className="list-item" href="#/recall/due">Recall up to {Math.min(6,waitingCards.length)} {waitingCards.length===1?'card':'cards'} <ChevronRight size={16}/></a>}
      {today&&!!again.length&&<a className="list-item" href="#/review">Try an activity again <ChevronRight size={16}/></a>}
      {!!s.log[day.date]?.length&&<a className="list-item" href={'#/recap/'+day.date}>Personal recap <ChevronRight size={16}/></a>}
    </div>
    <div className="side-hints">
      <h3>Exam resources</h3>
      <p>Microsoft assigns 50–55% of AZ-400 to build and release pipelines. This plan starts there.</p>
      <Source url={official.guide}>Skills outline</Source>
      <Source url={official.assessment}>Microsoft practice assessment</Source>
      <Source url={official.demo}>Exam sandbox</Source>
      <a className="link" href="#/practice/reference">Practise a Microsoft Learn lookup <ArrowRight size={16}/></a>
      <Source url={official.exam}>Exam details and scheduling</Source>
    </div>
  </aside>
}
export default function Today() {
  const {s,calendar,plan:p,id,section,day:now}=useApp()
  const day=section==='day'?calendar.days.find(d=>d.date===id):calendar.today
  if(!day) return <Empty title="That day is outside your current plan." to="#/route" action="Choose another day"/>
  const daily=day.date===now?p:plan(s,calendar,catalog,day)
  const paused=!['exam','final','rest'].includes(day.id)&&!s.active&&s.last&&(!s.done[s.last.key]||s.redo?.[s.last.key])&&s.last.key!==daily.next?.key
  const resumeUrl=s.last?.key.startsWith('recall/')?'#/'+s.last.key:
    s.last?.key.startsWith('cardset/')?'#/recall/due/extra-'+s.last.key.split('/')[1]:s.last?.url
  return <div className="today">
    <Banner p={daily} day={day}/>
    {paused&&<a className="paused-link split" href={resumeUrl}><span><Play size={16}/> Pick up where you left off <strong>{s.last.title}</strong></span><ChevronRight size={18}/></a>}
    <div className="today-body">
      <DailyPlan p={daily} day={day}/>
      <Reminder day={day}/>
    </div>
  </div>
}
