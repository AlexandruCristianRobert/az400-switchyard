import React,{useEffect,useState} from 'react'
import {ArrowRight,ChevronDown,Check,Coffee,Pause,Play,Square,Timer} from 'lucide-react'
import {Dialog,TaskLink,Button,IconButton,Time,Segments,useApp} from './ui'
import {duration,clockText} from '../core/dates.mjs'
import {paceKey,shortWindows,breakWindow,scopeFor,windowFor,readClock,startClock,switchClock,remainingSeconds,pacedTasks} from '../core/pace.mjs'
import './pace.css'

export function usePace(plan,s) {
  const scope=scopeFor(plan,s.profile)
  const [stored,write]=useState(()=>{
    try{return readClock(sessionStorage.getItem(paceKey),scope)}catch{return null}
  })
  const clock=!s.active?.deadline&&stored?.scope===scope?stored:null
  const tasks=pacedTasks(clock,plan)
  const next=tasks.find(t=>!t.completed)
  const complete=clock?.mode==='work'&&tasks.length>0&&!next
  const set=value=>{
    write(value)
    try{
      if(value) sessionStorage.setItem(paceKey,JSON.stringify(value))
      else sessionStorage.removeItem(paceKey)
    } catch {}
  }
  useEffect(()=>{
    if(stored&&(!clock||clock.mode==='work'&&!tasks.length))set(null)
  },[scope,s.active?.deadline,tasks.length,stored])
  const stop=()=>set(null)
  function start(choice){if(choice&&!s.active?.deadline)set(startClock(scope,choice))}
  return {clock,tasks,next,complete,start,stop,pause:()=>set(switchClock(clock)),rest:()=>start(breakWindow)}
}
function useTimeLeft(clock) {
  const [now,tick]=useState(Date.now)
  useEffect(()=>{
    const refresh=()=>tick(Date.now())
    refresh()
    if(!clock||clock.left!=null)return
    const handle=setInterval(refresh,500)
    document.addEventListener('visibilitychange',refresh)
    return ()=>{clearInterval(handle);document.removeEventListener('visibilitychange',refresh)}
  },[clock])
  return remainingSeconds(clock,now)
}

export function PaceStrip() {
  const {pace,modal}=useApp()
  const {clock,tasks,complete,stop,pause,rest}=pace
  const left=useTimeLeft(clock)
  if(!clock)return null
  const paused=clock.left!=null
  const taking=clock.mode==='break'
  const title=taking?(left?'Break':'Break complete'):complete?'Focus session complete':!left?'Time for a break':clock.title
  const count=tasks.filter(t=>t.completed).length
  const status=paused&&!complete?'Paused':taking?'Break':'Study timer'
  const ring=100*(1-left*1000/clock.full)
  return <section className={'pace-strip'+(taking?' taking':'')+(complete||!left?' reached':'')} aria-label="Study timer">
    <div className="row pace-progress">
      <span className="pace-ring" aria-hidden="true" style={{'--done':ring+'%'}}>{complete||!left?<Check size={16}/>:taking?<Coffee size={16}/>:<Timer size={16}/>}</span>
      <span className="pace-time"><small>{status}</small>
        <b role="timer" aria-label={status+' remaining'}>{clockText(left)}</b>
      </span>
    </div>
    <button className="pace-which row" onClick={()=>modal({kind:'pace'})}>
      <span><strong>{title}</strong>{!taking&&<small>{count} of {tasks.length} complete</small>}</span>
      <ChevronDown size={16}/>
    </button>
    <div className="pace-tools row">
      {left>0&&!complete&&<IconButton label={paused?'Resume timer':'Pause timer'} onClick={pause}>
        {paused?<Play size={17}/>:<Pause size={17}/>}
      </IconButton>}
      {!taking&&(!left||complete)&&<button className="link" onClick={rest}><Coffee size={16}/>5 min break</button>}
      <IconButton label={taking?'End break':'End study timer'} onClick={stop}><Square size={16}/></IconButton>
    </div>
    <span className="sr-only" role="status">{complete?'You finished your focus session.':!left?taking?'Your break is over. Continue when ready.':'Study time is up. Nothing has been submitted.':''}</span>
  </section>
}

function Selection({items}) {
  return <ol className="pace-list">
    {items.map(t=><li key={t.key} className="split">
      <span>{t.completed&&<Check size={16}/>} {t.title}</span><Time value={t.time}/>
    </li>)}
  </ol>
}
function Current({close}) {
  const {pace,plan,s}=useApp()
  const {clock,stop,pause,rest,next,complete,tasks}=pace
  const left=useTimeLeft(clock)
  const taking=clock.mode==='break'
  const action=f=>{close();f()}
  const resumed=clock.left!=null
  const active=s.active
  const item=next||plan.next
  return <Dialog title={taking?'Five-minute break':clock.title} close={close}>
    <div className="pace-summary split wrap">
      <b role="timer" aria-label="Time remaining">{clockText(left)}</b>
      {left>0&&!complete&&<Button variant="secondary" onClick={pause}>{resumed?'Resume timer':'Pause timer'}</Button>}
    </div>
    {taking?<p>{left?'Step away from the screen. Your next activity will be here when you return.':'Break complete. You can continue at your own pace.'}</p>:
      <><Selection items={tasks}/>
      <small>{complete?'All the activities in this session are done.':'Your work stays open when the timer ends. Only timed papers submit automatically.'}</small></>}
    <div className="wrap">
      {complete&&!taking?<Button onClick={()=>action(rest)}><Coffee size={17}/>Start a 5 min break</Button>:
        active?<Button href="#/session" onClick={()=>action(taking?stop:()=>{})}>Resume session <ArrowRight size={17}/></Button>:
        item&&<TaskLink task={item} className="button primary" onBegin={()=>action(taking?stop:()=>{})}>
          {taking?'End break and continue':'Go to current activity'} <ArrowRight size={17}/>
        </TaskLink>}
      <Button variant="plain" onClick={()=>action(stop)}>{taking?'End break':'End study timer'}</Button>
    </div>
  </Dialog>
}

export function PaceDialog({close}) {
  const {s,pace,plan}=useApp()
  const [length,choose]=useState(null)
  if(pace.clock)return <Current close={close}/>
  const first=windowFor(plan)
  const selection=windowFor(plan,length)
  const options=[[null,'This block'],...shortWindows.map(n=>[n,duration(n)])]
  const resume=s.active&&s.active.key!==selection?.keys[0]
  return <Dialog title="Focus on a few tasks" close={close}>
    <p>Choose the time you have right now. This keeps your full plan intact.</p>
    <Segments value={length} onChange={choose} options={options} label="Study length"/>
    {selection?<div className="stack tight">
      <div className="split wrap"><strong>{selection.title}</strong><Time value={selection.minutes}/></div>
      <Selection items={selection.tasks}/>
      {selection.used<selection.minutes&&<small>Use any spare minutes to explain a rule in your own words.</small>}
    </div>:<p>{first?'No task fits in this window. Try a longer session or use a recall card.':'Continue with your next planned activity.'}</p>}
    <small>The timer runs in this tab, including while you’re away. It never submits your work. At the end you can take a five-minute break.</small>
    <div className="wrap">
      {resume?<Button href="#/session" onClick={close}>Resume open session</Button>:selection?
        <TaskLink className="button primary" task={selection.tasks[0]} onBegin={()=>{pace.start(selection);close()}}>
          <Play size={16} fill="currentColor"/> Start {duration(selection.minutes)} session
        </TaskLink>:<Button href="#/recall/due" onClick={close}>Open recall</Button>}
      <button className="link" onClick={()=>{pace.rest();close()}}><Coffee size={16}/>Take a break</button>
    </div>
  </Dialog>
}
