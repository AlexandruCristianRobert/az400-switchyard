import React,{useEffect,useRef,useState} from 'react'
import {ArrowRight,BookOpen,Check,Clock3,Eye,EyeOff,Flag,Pause,Play} from 'lucide-react'
import {Button,Crumb,Empty,Next,Note,RuleNote,Snippet,Source,go,jump,markChoice,useApp} from '../base/ui'
import {drills,elapsedLabel,elapsedMs,emptyLookup,experience,lookupKey,lookupURL,nextReference,referenceFor,targetSeconds} from './library.mjs'
import {updateLookup} from './update.mjs'
import SourcePanel,{PageNote,SearchPath} from './SourcePanel'
import './drills.css'

function Stopwatch({draft:d,act,visible,toggle}){
  const [now,tick]=useState(Date.now)
  const timer=useRef(null)
  const [outside,show]=useState(false)
  const running=d.phase==='open'
  useEffect(()=>{
    if(!('IntersectionObserver' in window))return
    const observer=new IntersectionObserver(([entry])=>show(!entry.isIntersecting&&entry.boundingClientRect.bottom<=0))
    observer.observe(timer.current)
    return ()=>observer.disconnect()
  },[])
  useEffect(()=>{
    if(!running||!visible)return
    tick(Date.now())
    const handle=setInterval(()=>tick(Date.now()),500)
    return ()=>clearInterval(handle)
  },[visible,running])
  const elapsed=elapsedMs(d,now)
  const late=elapsed>=1000*targetSeconds
  return <div className="lookup-stopwatch split wrap" ref={timer}>
    {visible?<div>
      <span className={'row'+(late?' lookup-late':'')} role="timer">
        <Clock3 size={17}/><b>{elapsedLabel(elapsed)}</b> / 1:30 target
      </span>
      {late&&<small role="status">Past target. You can still answer.</small>}
    </div>:<small>Clock hidden · Time still counts</small>}
    <div className="wrap">
      <button type="button" className="link" onClick={()=>toggle(!visible)}>
        {visible?<EyeOff size={16}/>:<Eye size={16}/>}{visible?'Hide time':'Show time'}
      </button>
      <button type="button" className="link" onClick={()=>act('pause')}><Pause size={15}/>Pause</button>
    </div>
    {outside&&visible&&<div className="clock-on-scroll" aria-hidden="true">
      <div className="shell split"><b><Clock3 size={16}/>{elapsedLabel(elapsed)}</b>
        <span>{late?'Past target · Keep going':'1:30 practice target'}</span></div>
    </div>}
  </div>
}

function Decision({item,d,act,opened,open,hold}){
  const complete=d.phase==='checked'
  return <section className="lookup-question panel stack" tabIndex={-1}>
    <p>{item.scenario}</p>
    {item.code&&<Snippet label="Given" text={item.code}/>}
    {!complete&&<div className="reference-toggle split wrap">
      <button type="button" className="link" onClick={()=>open(!opened)} aria-expanded={opened}>
        <BookOpen size={18}/>{opened?'Close notes':d.used?'Reopen references':'Look up a fact'}
      </button>
      <small>{d.used?'Using a reference':'Answering from memory'}</small>
    </div>}
    <div className="lookup-answers stack tight" tabIndex={-1} role="group" aria-label="Choose one answer">
      {item.options.map((x,i)=>{
        const chosen=d.selected===i
        const correct=complete&&item.correct===i
        return <button type="button" key={x} disabled={complete} aria-pressed={chosen} className={markChoice(correct,complete&&chosen)}
          onClick={()=>act('pick',{choice:i})}>
          <span className="alpha">{'ABCD'[i]}</span><span>{x}</span>
          {chosen&&<span className="sr-only">Your answer</span>}
          {correct&&<Check size={17} aria-label="Correct"/>}
        </button>
      })}
    </div>
    {!complete&&<div className="split wrap">
      <Button disabled={d.selected===null} onClick={()=>act('check',{choice:d.selected})}>Check decision <ArrowRight size={17}/></Button>
      <button className="link" type="button" onClick={hold}><Flag size={16}/>Set aside</button>
    </div>}
  </section>
}

function Result({item,d,retry,next}){
  const correct=d.selected===item.correct
  return <section className="reference-result stack panel" tabIndex={-1}>
    <div className="split wrap">
      <h2>{correct?'Correct decision':'Check the requirement'}</h2>
      <span className="tag neutral">{d.clue?'With search hint':d.used?'With reference':'From memory'} · {elapsedLabel(d.elapsed)}</span>
    </div>
    {!correct&&<Note type="bad" title={'Your choice · '+item.options[d.selected]}>{item.why[d.selected]}</Note>}
    <Note type="good" title={item.options[item.correct]}>{item.why[item.correct]}</Note>
    <details>
      <summary>Why the other options miss</summary>
      <div className="stack tight">
        {item.options.map((answer,i)=>i===item.correct||i===d.selected?null:<div key={answer}>
          <strong>{answer}</strong><p>{item.why[i]}</p>
        </div>)}
      </div>
    </details>
    <div className="stack tight reference-followup">
      <h3>Find this detail again</h3>
      <SearchPath item={item}/>
      <p>{item.trap}</p>
      <PageNote item={item}/>
    </div>
    <div className="stack tight">
      <small>Cover the explanation and say it in your own words</small>
      <h3>{item.recall}</h3>
      <details>
        <summary>Check my explanation</summary>
        <p>{item.rule}</p>
      </details>
    </div>
    <RuleNote id={lookupKey(item.id)} prompt="Save a search clue or rule"/>
    <div className="wrap">
      {next?<Button href={lookupURL(next.id)}>Next in this round <ArrowRight size={17}/></Button>:
        <Button href="#/practice/reference">View all four rounds <ArrowRight size={17}/></Button>}
      <button className="link" type="button" onClick={retry}>Try again</button>
    </div>
    <Next current={lookupKey(item.id)}/>
  </section>
}

function Work({item}){
  const {s,day,change,modal}=useApp()
  const key=lookupKey(item.id)
  const d=s.drafts[key]||emptyLookup()
  const [panel,setPanel]=useState(false)
  const [visible,toggle]=useState(true)
  const opened=panel&&d.phase==='open'
  const group=drills.findIndex(g=>g.includes(item))
  const number=drills[group].indexOf(item)+1
  const next=nextReference(s,item.id)
  const timed=!!s.active?.deadline
  function act(type,info={}){
    let updated=false
    change(prev=>{
      const after=updateLookup(prev,item.id,{phase:d.phase,type,...info},day)
      updated=after!==prev
      return after
    })
    if(updated&&type==='check')jump('.reference-result')
    if(updated&&type==='pause')jump('.lookup-idle')
    if(updated&&type==='start'&&d.phase!=='ready')jump('.lookup-heading')
    return updated
  }
  useEffect(()=>{
    if(d.phase==='ready'&&!timed)act('start')
  },[d.phase,timed])
  useEffect(()=>{
    if(d.phase!=='open')setPanel(false)
  },[d.phase])
  function open(on){
    if(on)act('reference')
    setPanel(on)
    if(!on)jump('.lookup-answers')
  }
  function hold(){
    if(!act('hold'))return
    const alternative=next&&s.drafts[lookupKey(next.id)]?.phase!=='held'
    go(alternative?lookupURL(next.id):'practice/reference')
  }
  function retry(){
    modal({title:'Try again from memory?',message:'The clock starts again. The first result and any saved rule stay in your record.',action:'Start again',
      ok:()=>{if(act('retry'))jump('.lookup-heading')}})
  }
  const done=d.phase==='checked'
  const idle=d.phase!=='open'&&!done
  return <div className="lookup-work stack">
    <Crumb href="#/practice/reference" parent="Reference drills" end={<span className="tag neutral">Round {group+1} · {number} of 3</span>}>Skill {item.topic}</Crumb>
    <div className="lookup-heading split wrap" tabIndex={-1}>
      <h1>{item.title}</h1>
      {d.phase==='open'&&<Stopwatch draft={d} act={act} visible={visible} toggle={toggle}/>}
      {done&&<button type="button" className="link" onClick={()=>jump('.reference-result')}>See explanation <ArrowRight size={16}/></button>}
    </div>
    {idle?<section className="lookup-idle panel stack" tabIndex={-1}>
      <h2>{d.phase==='held'?'Set aside':d.phase==='paused'?'Time paused':'Ready to start'}</h2>
      {timed?<Note type="hint">A timed rehearsal is running. Finish it before starting a reference drill.</Note>:<>
        <p>{elapsedLabel(d.elapsed)} so far. The practice target is 90 seconds. You can keep working after that, without a penalty.</p>
        <Button onClick={()=>act('start')}><Play size={16}/>Resume drill</Button>
      </>}
      <a className="link" href="#/practice/reference">Choose another drill</a>
    </section>:<>
      <div className={opened?'lookup-layout':'lookup-alone'}>
        <Decision item={item} d={d} act={act} opened={opened} open={open} hold={hold}/>
        {opened&&<SourcePanel item={item} clue={d.clue} ask={()=>act('hint')} close={()=>open(false)} choose={()=>open(false)}/>}
      </div>
      {done?<Result item={item} d={d} next={next} retry={retry}/>:<div className="lookup-help stack tight">
        <small>The practice clock keeps running while you open articles or leave this page. Pause it or set the question aside before taking a break. No automatic submission.</small>
        <Source url={experience}>Microsoft Learn access on exam day</Source>
      </div>}
    </>}
  </div>
}

export default function Drill(){
  const {detail}=useApp()
  const item=referenceFor(detail)
  return item?<Work item={item}/>:<Empty title="Reference drill unavailable" to="#/practice/reference" action="Choose a drill"/>
}
