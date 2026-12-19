import React,{useState} from 'react'
import {ArrowRight,ChevronLeft,ChevronRight,Clock3,Check,BookOpen,Pin,Sun,ChartNoAxesColumn,RotateCcw} from 'lucide-react'
import {IconButton,Note,go,useApp} from '../base/ui'
import {formatDay,duration} from '../core/dates.mjs'
import {skillMap,selectDay} from './skills.mjs'
import {Row} from './Today'
import './skills.css'

const href=t=>'#/route/skills/'+t.id
const summary=t=>t.total?duration(t.total):t.optional?'Optional':'—'
function ChooseSkill({skill,groups}) {
  return <>
    <label className="skill-select">Choose a skill
      <select value={skill.id} onChange={e=>go('route/skills/'+e.target.value)}>
        {groups.map(g=><optgroup key={g.id} label={g.name+' · '+g.weight}>
          {g.items.map(t=><option key={t.id} value={t.id}>{t.id} · {t.name} · {summary(t)}{t.risk?' · Review':''}</option>)}
        </optgroup>)}
      </select>
    </label>
    <div className="skill-menu panel">
      <div className="split"><h2>Exam skills</h2><small>Planned time</small></div>
      {groups.map(g=><details key={g.id} open={skill.domain===g.id}>
        <summary>{g.name} <span>{g.weight}</span></summary>
        {g.items.map(t=><a className="skill-pick" key={t.id} href={href(t)} aria-current={skill.id===t.id?'page':undefined}>
          <span>{t.id}</span>
          <strong>{t.name}{t.risk>0&&<small>Needs review</small>}</strong>
          <span>{summary(t)}</span>
        </a>)}
      </details>)}
      <small>The percentages are Microsoft’s exam weights. Times include completed activities in this plan. Mixed sets, papers, breaks and optional work are excluded.</small>
    </div>
  </>
}

function SkillDay({x,peak,selected,choose}) {
  const {day}=useApp()
  const date=x.day.date
  const rest=x.day.id==='rest'
  const extra=x.optional.length
  const available=x.minutes>0||extra>0
  const tag=rest?'Day off':available?(x.minutes?duration(x.minutes)+' planned':'Optional only'):'No activities'
  const label=(date===day?'Today, ':'')+formatDay(date,true)+', '+tag+(x.complete?', complete':'')+
    (extra?', '+extra+' optional':'')
  const content=<>
    <span className="skill-number">{rest?<Sun size={15}/>:x.minutes|| (extra?'+':'–')}</span>
    {available&&<span className="sr-only">{x.minutes?' minutes planned on ':' optional only on '}</span>}
    <span aria-hidden="true" className="skill-column">{x.minutes>0&&<span style={{height:Math.max(7,100*x.minutes/peak)+'%'}}/>}</span>
    <span className="skill-date">{x.complete&&<Check size={12}/>}<span>{Number(date.slice(-2))}</span></span>
    {available&&<span className="sr-only">{' '+formatDay(date).split(' ').at(-1)+(date===day?', today':'')+(x.complete?', complete':'')+
      (extra?', '+extra+' optional':'')}</span>}
  </>
  return available?<button className={'skill-cell'+(date===day?' now':'')} onClick={choose}
    aria-pressed={selected} title={label}>{content}</button>:
    <span className={'skill-cell blank'+(date===day?' now':'')} role="img" aria-label={label} title={label}>{content}</span>
}

function Tasks({x}) {
  const {day}=useApp()
  const date=x.day.date
  const activity=(task,optional=false)=><Row key={task.key} task={task} date={date} optional={optional}/>
  return <section className="skill-tasks panel">
    <div className="split wrap">
      <h3>{date===day?'Today · ':''}{formatDay(date,true,true)}</h3>
      <a className="link" href={'#/route/'+date}>Full day <ArrowRight size={16}/></a>
    </div>
    <p>{x.day.title} · {x.minutes?duration(x.minutes)+' planned':'Optional only'}{x.complete?' · Complete':''}</p>
    {!!x.tasks.length&&<ol>{x.tasks.map(t=>activity(t))}</ol>}
    {!!x.optional.length&&<details className="optional" open={!x.tasks.length}>
      <summary>{x.optional.length} optional · {duration(x.optionalMinutes)}</summary>
      <ol>{x.optional.map(t=>activity(t,true))}</ol>
    </details>}
  </section>
}

function Schedule({skill}) {
  const {day,calendar}=useApp()
  const [pick,set]=useState({})
  const {page,pageCount,list,selected}=selectDay(skill,pick,day)
  const peak=Math.max(1,...skill.days.map(x=>x.minutes))
  const start=list[0].day.date,end=list.at(-1).day.date
  const dates=start===end?formatDay(start,true):formatDay(start)+' – '+formatDay(end)
  const found=!!skill.total||!!skill.optional
  const ended=calendar.status==='exam'
  return <div className="stack skill-schedule">
    <section className="panel skill-main">
      <div className="split wrap">
        <small className="row"><ChartNoAxesColumn size={18}/> Skill {skill.id}</small>
        {!!skill.risk&&<a href="#/review" className="link"><RotateCcw size={15}/>Needs review</a>}
      </div>
      <h2>{skill.name}</h2>
      <div className="wrap skill-numbers">
        <strong className="row"><Clock3 size={16}/>{duration(skill.total)} planned</strong>
        <span>{skill.count} {skill.count===1?'day':'days'}</span><span>{skill.optional} optional</span>
        {skill.remaining!==skill.total&&<span>{duration(skill.remaining)} left from today</span>}
      </div>
      {found&&<>
        <div className="split wrap skill-period">
          <strong aria-live="polite">{dates}</strong>
          {pageCount>1&&<div className="row">
            <IconButton label="Earlier dates" disabled={!page} onClick={()=>set({page:page-1})}><ChevronLeft size={17}/></IconButton>
            <small>{page+1} / {pageCount}</small>
            <IconButton label="Later dates" disabled={page===pageCount-1} onClick={()=>set({page:page+1})}><ChevronRight size={17}/></IconButton>
          </div>}
          <small>Minutes by day</small>
        </div>
        <div className="skill-days" role="group" aria-label="Select a date to see its activities">
          {list.map(x=><SkillDay key={x.day.date} x={x} peak={peak} selected={x===selected}
            choose={()=>set({page,date:x.day.date})}/>)}
        </div>
        <small className="skill-caption">Select a date to see its activities.{list.some(x=>x.optional.length&&!x.minutes)?' + means optional only.':''} Future practice can change with your results.</small>
      </>}
      {!found&&<Note>{ended?'Your target day is clear for the exam.':'No dedicated time for this skill in your current plan. You can pin an objective or open its guide.'}</Note>}
      <div className="skill-links wrap">
        <a className="link" href={'#/objectives/'+skill.id}><Pin size={16}/>Pin an objective</a>
        <a className="link" href={'#/guide/'+skill.id}><BookOpen size={16}/>Read guide</a>
      </div>
    </section>
    {selected?<Tasks key={selected.day.date} x={selected}/>:found&&<Note>There’s no dedicated practice in this date range. Try another range above.</Note>}
    <section className="panel skill-evidence stack tight">
      <div className="split wrap"><h3>Your results</h3><a href="#/progress" className="link">Progress <ArrowRight size={16}/></a></div>
      {skill.seen||skill.practicals?<><p>{skill.seen?'Latest answers · '+skill.correct+' of '+skill.seen+' correct. '+skill.retained+' recalled confidently when due on a later day.':'No questions tried yet.'}</p>
        {!!skill.practicals&&<p>{skill.practicals} practical {skill.practicals===1?'activity':'activities'} tried{skill.returns?', '+skill.returns+' to retry':''}.</p>}</>:
        <p>Once you try a question or practical activity, your results for this skill will appear here.</p>}
      <small>Planned time is an estimate across this schedule. Mixed sets, rehearsals, breaks and optional activities are excluded.</small>
    </section>
  </div>
}

export default function SkillMap({rows}) {
  const {s,day,detail}=useApp()
  const {skills,groups,best}=skillMap(s,rows,day)
  const skill=skills.find(t=>t.id===detail)||skills.find(t=>t.id===best)||skills[0]
  return <div className="skill-atlas">
    <ChooseSkill skill={skill} groups={groups}/>
    <Schedule key={skill.id} skill={skill}/>
  </div>
}
