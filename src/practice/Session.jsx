import React,{useEffect,useLayoutEffect,useRef,useState} from 'react'
import {ArrowRight,ArrowLeft,Check,Flag,Clock3,CornerDownRight,Layers,Save,Timer,Send,Lock,Bookmark,Eye,Lightbulb,ArrowUpRight,PanelTop,Target,Volume2} from 'lucide-react'
import {useApp,go,Button,IconButton,Note,Empty,Segments,Meter,BookmarkButton,Next,Crumb,Source,jump,Heading} from '../base/ui'
import {editSession,finish} from '../core/state.mjs'
import {official} from '../core/route.mjs'
import {questions,forms,formNames,completeAnswer} from '../core/questions.mjs'
import {clockText} from '../core/dates.mjs'
import {runningGuide} from '../core/pacing.mjs'
import Speech from '../audio/Speech'
import {QuestionBody} from './Question'
function Countdown({deadline,progress,total}){
  const ref=useRef(null)
  const [outside,show]=useState(false)
  const [seconds,set]=useState(Math.max(0,Math.ceil((deadline-Date.now())/1000)))
  useEffect(()=>{
    const tick=()=>set(Math.max(0,Math.ceil((deadline-Date.now())/1000)))
    const timer=setInterval(tick,500)
    document.addEventListener('visibilitychange',tick)
    return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',tick)}
  },[deadline])
  useEffect(()=>{
    if(!('IntersectionObserver' in window))return
    const observer=new IntersectionObserver(([entry])=>show(!entry.isIntersecting&&entry.boundingClientRect.bottom<=0))
    observer.observe(ref.current)
    return ()=>observer.disconnect()
  },[])
  return <>
    <div ref={ref} role="timer" aria-label="Time remaining" className={'countdown'+(seconds<300?' ending':'')}>
      <Timer size={18}/>{clockText(seconds)}
    </div>
    {outside&&<div className={'clock-on-scroll'+(seconds<300?' ending':'')} aria-hidden="true">
      <div className="shell split"><b><Timer size={16}/>{clockText(seconds)}</b>
        <span>{progress} / {total} answered</span></div>
    </div>}
  </>
}
function PaceGuide({a}){
  const [now,time]=useState(Date.now)
  useEffect(()=>{
    const tick=()=>time(Date.now())
    const timer=setInterval(tick,1000)
    document.addEventListener('visibilitychange',tick)
    return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',tick)}
  },[])
  const {each,open,target,count,complete}=runningGuide(a,now)
  const flags=a.rows.filter(r=>r.flag).length
  const label=!open?'Every question has an answer':!target?'Check incomplete answers first':
    'Aim for '+count+' answered by minute '+target
  const pace=each<60?(each?each+'s':'under 1s'):clockText(each)
  return <section id="paper-pace" aria-label="Pace guide" className="paper-pace split wrap">
    <div><strong>{label}</strong>
      <small>{!open?(flags?'Revisit your '+flags+' flagged '+(flags===1?'decision.':'decisions.'):'Use Review for one last check.'):
        target?'Answering five questions every nine minutes leaves eight minutes for review.':'The last eight minutes include any answers you still need to finish.'}</small></div>
    <div><b>{complete} of {a.rows.length} answered</b>
      {open>0&&<small>About {pace} each {target?'before review':'until submission'}</small>}
    </div>
  </section>
}
const filters=[['all','All'],['flag','Flagged'],['open','Incomplete'],['unsure','Guesses']]
const answered=row=>completeAnswer(questions[row.id],row.answer)
function ReviewBoard({a,edit,submit}) {
  const [filter,choose]=useState('all')
  const shown=(row,name)=>name==='all'||(name==='open'&&!answered(row))||(name==='flag'&&row.flag)||(name==='unsure'&&row.confidence!=null&&row.confidence<2)
  const open=a.rows.filter(r=>!answered(r)).length
  const options=filters.map(([id,text])=>[id,text+' ('+a.rows.filter(row=>shown(row,id)).length+')'])
  return <div className="paper-board stack">
    <h2 tabIndex={-1}>Review before submitting</h2>
    <p>{open===0?'All questions have an answer.':open+' incomplete. Unanswered questions earn no points.'} Choose a number to return to the question. Your time keeps running.</p>
    <Segments value={filter} onChange={choose} options={options} label="Review filter"/>
    <nav className="paper-index" aria-label="Jump to question">
      {a.rows.map((row,i)=>{
        if(!shown(row,filter)) return null
        const has=answered(row)
        return <button key={i} className={has?'filled':''} onClick={()=>edit({jump:i})}
          aria-label={'Question '+(i+1)+(has?', answered':', incomplete')+(row.flag?', flagged':'')}>
          <span>{i+1}</span> {row.flag?<Flag size={14} fill="currentColor"/>:has?<Check size={16}/>:null}
        </button>
      })}
    </nav>
    {!a.rows.some(row=>shown(row,filter))&&<p>No questions in this group.</p>}
    <div className="split wrap">
      <Button variant="secondary" onClick={()=>edit({jump:a.index})}><ArrowLeft size={17}/> Back to paper</Button>
      <Button onClick={submit}>Submit paper <Send size={17}/></Button>
    </div>
  </div>
}
function SessionBody({active:a}) {
  const {s,change,modal}=useApp()
  const i=a.index
  const row=a.rows[i],q=questions[row.id]
  const timed=!!a.deadline
  const index=i+1,count=a.rows.length,last=index===count
  const total=a.rows.filter(answered).length
  const first=useRef(true)
  const prior=useRef(null)
  const close=()=>go(a.key&&!a.key.startsWith('quiz/')?'':'practice')
  function edit(action){
    change(prev=>editSession(prev,a.id,action))
  }
  const update=value=>edit({question:q.id,...value})
  const done=()=>{
    const result=change(prev=>finish(prev,a.id))
    if(result.history.some(x=>x.id===a.id)) go('report/'+a.id)
  }
  function submit(){
    modal({kind:'confirm',title:'Submit your paper?',message:
      (count-total===1?'One question is incomplete and will score zero. ':total<count?(count-total)+' questions are incomplete and will score zero. ':'All questions have answers. ')+
      'Your score will be saved and you can review each decision. Answers cannot be changed afterwards.',
      action:'Submit and score',ok:done})
  }
  useLayoutEffect(()=>{
    if(!first.current) {
      window.scrollTo(0,0)
      // Start before any exhibits. On shorter screens the new stem can be
      // below the fold and jumping to it would skip the context needed first.
      const heading=document.querySelector(a.review?'.paper-board h2':'.q-count strong')
      heading?.focus({preventScroll:true})
      if(heading&&heading.getBoundingClientRect().bottom>window.innerHeight-110) heading.scrollIntoView({block:'center'})
    }
    first.current=false
  },[i,a.review])
  useEffect(()=>{
    if(row.checked&&prior.current===row.id) jump('.feedback')
    prior.current=row.id
  },[row.id,row.checked])
  useEffect(()=>{
    function handle(e) {
      if(s.profile.shortcuts===false||e.metaKey||e.altKey||e.ctrlKey||e.shiftKey||e.defaultPrevented||e.repeat||a.review||
        document.querySelector('dialog[open]')||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.target.isContentEditable)return
      if(e.key.toLowerCase()==='f'&&!row.checked){e.preventDefault();update({toggle:true});return}
      if(/^[1-6]$/.test(e.key)&&!row.checked&&q.kind!=='match'){
        const button=document.querySelectorAll('.question-input .pick')[Number(e.key)-1]
        if(button&&!button.disabled) {
          e.preventDefault()
          button.click()
          button.focus({preventScroll:true})
          button.scrollIntoView({block:'nearest'})
        }
      }
    }
    document.addEventListener('keydown',handle)
    return ()=>document.removeEventListener('keydown',handle)
  },[a,s.profile.shortcuts])
  const next=()=>last?timed?edit({review:true}):done():edit({jump:i+1})
  const ready=answered(row)
  return <>
    <div className="paper-head split wrap">
      <div><small>{timed?'Timed rehearsal':a.form==='placement'?'Starting check':'Practice'}</small><h1>{a.title}</h1></div>
      <div className="wrap">
        {timed&&<Countdown deadline={a.deadline} progress={total} total={count}/>}
        <button className="link" onClick={close}><Save size={17}/> Save &amp; exit</button>
      </div>
    </div>
    {timed&&<div className="unsaved-tip split wrap">
      <p>The timer keeps running after you leave. Explanations appear after submission.</p>
      <button className="link" aria-expanded={!!a.showPace} onClick={()=>edit({showPace:!a.showPace})}>
        <Target size={16}/> {a.showPace?'Hide':'Show'} pace guide
      </button>
    </div>}
    {timed&&a.showPace&&<PaceGuide a={a}/>}
    <div className="stack paper panel">
      {a.review?<ReviewBoard a={a} edit={edit} submit={submit}/>:<>
        <div className="split wrap question-bar">
          <div className="q-count">
            <strong tabIndex={-1}>Question {index} of {count}</strong>
            <Meter label="Answers complete" value={timed?total:a.rows.filter(r=>r.checked).length} total={count}/>
          </div>
          <div className="wrap tools-q">
            <Speech key={q.id+'-'+row.checked} row={row} q={q}/>
            {!timed&&<BookmarkButton id={q.id}/>}
            <button className="link flag" disabled={row.checked} aria-pressed={row.flag} onClick={()=>update({toggle:true})}>
              <Flag size={17} fill={row.flag?'currentColor':'none'}/>{row.flag?'Flagged':'Flag'}</button>
          </div>
        </div>
        <div key={q.id} className="stack question-stage">
          <QuestionBody row={row} update={update} answered={row.checked}/>
        </div>
        <div className="split question-tools wrap" tabIndex={-1}>
          <div className="row wrap">
            <Button className="q-prev" variant="plain" disabled={i===0} onClick={()=>edit({jump:i-1})}><ArrowLeft size={16}/> Previous</Button>
            {timed&&<Button variant="secondary" onClick={()=>edit({review:true})}><Layers size={16}/> Review</Button>}
          </div>
          {!timed&&!row.checked?<div className="answer-submit wrap">
            {ready&&row.confidence==null&&<small>Choose your confidence to continue.</small>}
            <Button onClick={()=>update({check:true})} disabled={!ready||row.confidence==null}>Check answer</Button>
          </div>:
            <Button onClick={next}>{last?(timed?'Review paper':'See results'):'Next question'} <ArrowRight size={17}/></Button>}
        </div>
      </>}
    </div>
    {!a.review&&<div className="paper-bottom wrap">
      {timed&&<small>{total} of {count} answered. Confidence is optional and has no effect on the score.</small>}
      {s.profile.shortcuts!==false&&<small className="kbd-guide">Use 1–6 to select an option and F to flag.</small>}
    </div>}
  </>
}
export default function Session(){
  const {s}=useApp()
  if(!s.active) {
    const last=s.history[0]
    return <Empty title="No open session" to={last?'#/report/'+last.id:'#/practice'} action={last?'Review last session':'Start practice'}>
      {last?'Your last result is saved.':'Choose an activity to get started.'}
    </Empty>
  }
  return <SessionBody key={s.active.id} active={s.active}/>
}
export function Paper(){
  const {s,id,start}=useApp()
  if(!['a','b'].includes(id)) return <Empty title="Unknown rehearsal" to="#/practice" action="Choose a paper"/>
  const results=s.history.filter(x=>x.form===id)
  const resume=s.active?.form===id
  return <>
    <Crumb href="#/practice" parent="Practice">Timed rehearsal</Crumb>
    <div className="wide-narrow">
      <div className="paper-prep">
        <h1>{formNames[id]}</h1>
        <div className="paper-spec wrap"><span>40 questions</span><span>80 minutes</span><span>5 domains</span></div>
        <p>Work through single and multiple-answer decisions, including questions that share a case brief. Select every required answer. Each fully correct response earns one point.</p>
        <h2 className="minor-title">Before you start</h2>
        <ul>
          <li>The 80-minute clock continues even if you leave or close the tab. When you return after time expires, Switchyard scores your saved answers.</li>
          <li>Flag uncertain decisions. Before submitting, use the review screen to check for blanks.</li>
          <li>To save eight minutes for review, turn on the optional pace guide. The report shows how many questions had answers at nine-minute intervals.</li>
          <li>Explanations are held until the end. You can mark confidence to help choose what to revisit.</li>
        </ul>
        <Note title="Independent practice format">This paper follows Microsoft’s published topic weights. Its length, clock and raw score are specific to Switchyard. Microsoft uses scaled scoring.</Note>
        {results.length>0&&<small>You’ve already seen this paper. A repeat is useful for review, but it’s no longer a fresh assessment.</small>}
        {resume?<Button href="#/session">Resume rehearsal <ArrowRight size={17}/></Button>:
          <Button disabled={forms[id].length!==40} onClick={()=>start({form:id})}><Timer size={19}/>{results.length?'Retake paper':'Start timed paper'}</Button>}
      </div>
      <aside className="stack">
        <section className="panel stack">
          <h2 className="minor-title">Questions by domain</h2>
          {[['Build and release',21],['Processes',5],['Source control',5],['Security',5],['Instrumentation',4]].map(([label,num])=>
            <div className="split domain-count" key={label}><span>{label}</span><b>{num}</b></div>)}
        </section>
        {results.length>0&&<a href={'#/report/'+results[0].id} className="link">Review last attempt<ArrowRight size={17}/></a>}
        <Source url={official.duration}>Actual exam timing</Source>
        <Source url={official.scoring}>Microsoft scoring</Source>
        <Source url={official.demo}>Exam sandbox</Source>
      </aside>
    </div>
  </>
}
