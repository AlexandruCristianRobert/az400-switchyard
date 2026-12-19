import React,{lazy,useLayoutEffect,useMemo,useRef,useState} from 'react'
import {Check,ArrowRight,Settings2,ChevronRight,TrainFront,CalendarDays,Flag,Rows3,BookOpen,Sun,FileDown} from 'lucide-react'
import {Button,Heading,Source,useApp} from '../base/ui'
import {formatDay,duration,budget} from '../core/dates.mjs'
import {calendarRows,official} from '../core/route.mjs'
import {catalog,topicName} from '../core/planner.mjs'
import {DailyPlan,Scenery} from './Today'
import {openSkills} from '../core/refresh.mjs'
import pinIndex from '../data/pins.json'
import ExportPlan from './ExportPlan'
import './route.css'

const SkillMap=lazy(()=>import('./SkillMap.jsx'))

export default function Calendar(){
  const {s,calendar:r,day,modal,id}=useApp()
  const skills=id==='skills'
  const [picked,set]=useState(id||r.today.date)
  const list=useRef(null)
  const preview=useRef(null)
  const move=useRef(false)
  const focus=r.days.find(d=>d.date===picked)||r.today
  const rows=useMemo(()=>calendarRows(s,r,catalog),[s,r])
  const p=rows[focus.index].plan
  const upcoming=!!s.profile.goal&&r.left>0
  const daysLeft=r.days.filter(d=>d.date>=day&&d.id!=='rest').length
  const upcomingRows=rows.filter(x=>x.day.date>=day&&x.plan.next&&x.day.id!=='exam'&&x.day.id!=='past')
  const earlier=[...new Set(r.days.flatMap(x=>x.date<day?x.topics:[]))]
  const unfinished=earlier.filter(topic=>!s.done['incident/'+topic])
  const gaps=openSkills(s)
  const size=Object.keys(pinIndex).length
  const open=()=>modal({kind:'date'})
  function choose(date) {
    move.current=true
    set(date)
  }
  useLayoutEffect(()=>{
    const node=list.current?.querySelector('[aria-pressed=true]')
    if(!node) return
    // The first stop is already visible on initial layout.
    if(!move.current&&focus.index===0)return
    const small=matchMedia('(max-width:800px)').matches
    const box=list.current
    if(small) box.scrollLeft=node.offsetLeft+(node.offsetWidth-box.clientWidth)/2
    else if(node.offsetTop<box.scrollTop||node.offsetTop+node.offsetHeight>box.scrollTop+box.clientHeight)
      box.scrollTop=node.offsetTop+(node.offsetHeight-box.clientHeight)/2
    if(move.current) {
      const {top}=preview.current.getBoundingClientRect()
      if(top<-15||top>innerHeight-115)preview.current.scrollIntoView({block:'start'})
    }
    move.current=false
  },[focus.date,skills,focus.index])
  return <>
    <Heading title="Your study plan" description={upcoming?
      'Targeting '+formatDay(s.profile.goal,true,true)+' with '+duration(s.profile.minutes)+' a day.':
      r.status==='open'?'A repeating twelve-day plan. Set a date to match your exam.':'Your study target is '+formatDay(s.profile.goal,true,true)+'.'}>
      <div className="wrap plan-tools">
        <nav className="plan-views" aria-label="View study plan">
          <a href="#/route" aria-current={!skills?'page':undefined}><CalendarDays size={16}/>By day</a>
          <a href="#/route/skills" aria-current={skills?'page':undefined}><Rows3 size={16}/>By skill</a>
        </nav>
        {upcomingRows.length>0&&<ExportPlan rows={upcomingRows}/>}
        <Button variant="secondary" onClick={open}><Settings2 size={17}/>Edit plan</Button>
      </div>
    </Heading>
    {skills?<SkillMap rows={rows}/>:<>
    {unfinished.length>0&&<details className="backlog">
      <summary>{unfinished.length} earlier investigation{unfinished.length===1?'':'s'} still open</summary>
      <p>One can move into a later session when there’s room. You can also pick one here.</p>
      {unfinished.map(t=><a key={t} className="list-item" href={'#/investigate/'+t}>{topicName(t)}<ChevronRight size={17}/></a>)}
    </details>}
    <div className="calendar-layout">
      <aside className="stops">
        <div className="split"><h2>Study days</h2><small>{r.status==='active'?daysLeft+' left':r.status==='open'?'Open schedule':'Target date'}</small></div>
        {rows.length>1&&<div className="day-picker row">
          <select aria-label="Jump to a study day" value={focus.date} onChange={event=>choose(event.target.value)}>
            {rows.map(({day:d})=><option key={d.date} value={d.date}>{formatDay(d.date,true)} · {d.title}</option>)}
          </select>
          {focus.date!==day&&<button className="link" onClick={()=>choose(day)}>Today</button>}
        </div>}
        <div className="station-list" ref={list}>
          {rows.map(({day:d,plan:row})=>{
            const done=!!row.tasks.length&&row.finished===row.tasks.length
            return <button key={d.date} className={'station'+(d.date===day?' here':'')+(done?' done':'')}
              aria-pressed={d.date===focus.date} onClick={()=>choose(d.date)}>
              <span className="stop-dot">{d.id==='rest'?<Sun size={16}/>:done?<Check size={16}/>:d.date===day?<TrainFront size={17}/>:d.studyIndex===undefined?d.index+1:d.studyIndex+1}</span>
              <span className="day-label"><small>{d.date===day?'Today · ':''}{formatDay(d.date,true)}{row.finished?' · '+row.finished+'/'+row.tasks.length:''}</small>{d.title}</span>
              <span className="day-mini"><small>{formatDay(d.date,true).slice(0,3)}</small>{Number(d.date.slice(-2))}
                <span className="sr-only">{' '+formatDay(d.date).split(' ').at(-1)+' · '+d.title+(d.date===day?' · Today':'')}</span>
              </span>
              {done&&<span className="sr-only">Complete</span>}
              <ChevronRight className="right" size={17}/>
            </button>
          })}
        </div>
        {upcoming&&<div className="terminus"><Flag size={17}/> Exam target · {formatDay(s.profile.goal)}</div>}
      </aside>
      <div className="stack loose">
        <div className={'landscape '+focus.art} ref={preview}>
          <Scenery art={focus.art}/>
          <div className="landscape-copy" aria-live="polite"><small>{formatDay(focus.date,true,true)}{focus.id==='rest'?'':' · '+duration(p.total)}</small><h2>{focus.title}</h2><p>{focus.goal}</p>
          <Button href={focus.date===day?'#/':'#/day/'+focus.date}>{focus.date===day?'Open today':'Open this day'}<ArrowRight size={17}/></Button></div>
        </div>
        <DailyPlan key={focus.date} p={p} day={focus}/>
        <div className="split wrap">
          <a className="link" href={gaps.length?'#/objectives/open':'#/objectives'}>
            <BookOpen size={17}/>{size-gaps.length} of {size} exam tasks practised <ArrowRight size={16}/>
          </a>
          {!!s.pins?.length&&<a className="link" href="#/objectives/pinned">{s.pins.length} pinned <ChevronRight size={16}/></a>}
        </div>
        <div className="stack tight">
          <a className="link" href="./december-practice.pdf" download="Switchyard-December.pdf"><FileDown size={17}/>December worksheet (PDF)</a>
          <small>Print the 19–31 December sample plan or fill in the YAML and rollout exercises on screen. Your answers stay in your copy.</small>
        </div>
        <details className="panel plan-notes"><summary>How the schedule adapts</summary>
          <div className="stack tight">
            <p>Days begin at local midnight. Review starts with earlier mistakes and uncertain answers. A proposal from the previous day’s topic gives you a different problem to solve.</p>
            <p>A missed investigation or a task you pinned in Exam objectives can move into a later session. When time allows, the plan adds unfinished practice and prioritizes the topics you find difficult. Shorter schedules combine topics.</p>
            <p>Mixed practice favours skills you haven’t tried. One attempt counts as practice. A confident answer on a later review is stronger evidence of recall.</p>
            <p>Future days show estimates. Each rehearsal reserves time to review your decisions. The time adjusts after you submit your paper.</p>
            <p>Use Adjust time to change one day. Edit plan lets you choose days off, the target date and the usual time. A full rehearsal takes 80 minutes. Export a fresh calendar if those dates move.</p>
            <p>The last available study day is lighter on plans with at least four study days. The target date itself is reserved for checking appointment details. Switchyard cannot book an exam.</p>
            <Source url={official.exam}>Microsoft exam scheduling</Source>
          </div>
        </details>
      </div>
    </div>
    </>}
  </>
}
