import React,{useEffect,useMemo,useState} from 'react'
import {ArrowRight,ArrowUpRight,Bookmark,BookOpen,CalendarCheck2,Check,ChevronDown,ChevronRight,Clock3,Columns2,Filter,Lightbulb,Pin,PinOff,RotateCcw,Search,SquareCode,Target,NotebookPen} from 'lucide-react'
import {Button,Heading,Source,Meter,BookmarkButton,Next,Crumb,Empty,Time,Note,Segments,RuleNote,Tabs,Inline,useApp,go,jump,IconButton,LookupButton,Snippet,markChoice} from '../base/ui'
import {questions,topicBy,topics,domains,lessonBy} from '../core/questions.mjs'
import {catalog} from '../core/catalog.mjs'
import {official,topicOrder} from '../core/route.mjs'
import {proposals,peerURL} from '../review/proposals.mjs'
import {objectives,objectiveBy,shorts,shortBy,shortKey,objectiveLinks,evidence,activityLevel,levels,selectObjectives,togglePin,guideLink,newBrief,updateBrief} from './objectives.mjs'
import './objectives.css'
import Speech from '../audio/Speech'
import {links} from './links.mjs'
import {practical} from '../core/practicals.mjs'
import Worked from '../diagrams/Worked.jsx'
import Catchup from './Catchup.jsx'

function PinButton({item}) {
  const {s,change}=useApp()
  const on=!!s.pins?.includes(item.id)
  return <IconButton label={(on?'Unpin ':'Pin ')+item.title} onClick={()=>change(prev=>togglePin(prev,item.id))} aria-pressed={on}>
    <Pin size={17} fill={on?'currentColor':'none'}/>
  </IconButton>
}
const levelColors={open:'neutral',read:'neutral',tried:'sky',helped:'warm',repair:'warm',retained:''}
function Level({value}) {
  return <span className={'tag '+levelColors[value]}>{levels[value]}</span>
}
function Actions({item}) {
  const {s,start,modal}=useApp()
  const links=objectiveLinks(item)
  const ids=links.filter(x=>x.kind==='question').map(x=>x.id)
  return <div className="objective-actions">
    {links.map(entry=>{
      const {kind,id}=entry
      const status=evidence(s,entry)
      if(kind==='question') return null
      if(kind==='term') return <button key={kind+id} className="list-item" onClick={()=>modal({kind:'lookup',query:id})}>
        <span>Term · {id}</span><Search size={16}/></button>
      const [name,label,url]=kind==='guide'?['Guide',item.lesson||lessonBy[id].title,guideLink(item,id)]:
        kind==='sim'?['Simulation',practical(id).title,practical(id).url]:
        kind==='lab'?['YAML lab',catalog.labs[id].title,'#/lab/'+id]:
        kind==='peer'?['Peer review',proposals[id].subject,peerURL(id)]:
        kind==='brief'?['5 min lesson',shortBy[id].title,'#/brief/'+id]:
        ['Investigation',catalog.stories[id].title,'#/investigate/'+id]
      return <a className="list-item" key={kind+id} href={url}>
        <span><small>{name}</small>{label}</span>
        {status&&<Level value={status}/>}<ChevronRight size={16}/>
      </a>
    })}
    {ids.length>0&&<button className="list-item" onClick={()=>start({ordered:ids,title:item.title,topic:item.topic})}>
      <span>Try {ids.length} related question{ids.length===1?'':'s'}<small>{ids.filter(id=>s.records[id]).length} attempted</small></span><ChevronRight size={16}/>
    </button>}
    <Source {...item.source}/>
  </div>
}

function EvidenceLegend() {
  return <details className="objective-help">
    <summary>What the labels mean</summary>
    <p>These tasks unpack Microsoft’s published skills in Switchyard’s own words. Some exercises cover several related tasks. The labels describe the activities linked to each one.</p>
    <p>A guide marked read stays separate from a practical attempt. “Practised” means you tried an exercise. “Revisit” means a related answer was wrong or uncertain. “Recalled” needs a correct confident answer on a later due date.</p>
    <p>Use this as a map of what you’ve tried. It can’t certify competence or estimate your exam score.</p>
    <Source url={official.guide}>Check Microsoft’s current study guide</Source>
  </details>
}
export function Explorer({shortOnly=false}) {
  const {s,id,detail,calendar}=useApp()
  const initial=topicBy[id]?id:objectiveBy[id]?.topic||''
  const selected=objectiveBy[id]?.id
  useEffect(()=>{
    if(selected&&!shortOnly)jump('.objective-line details[open] summary')
  },[selected,shortOnly])
  const [scope,pick]=useState(initial)
  const [query,search]=useState('')
  const [status,filter]=useState(!shortOnly&&id==='open'?'untested':id==='pinned'?'pins':'')
  const upcoming=calendar.today.topics
  const results=selectObjectives(s,{scope,query,status,shortOnly})
  const order=[...new Set([...upcoming,...topicOrder])]
  const tried=objectives.filter(o=>!['open','read'].includes(activityLevel(s,o))).length
  const learned=shorts.filter(x=>s.done[shortKey(x.id)]).length
  const count=shortOnly?learned:tried
  const total=shortOnly?shorts.length:objectives.length
  const all=()=>{pick('');search('');filter('')}
  return <>
    <Heading title={shortOnly?'Short lessons':'Exam objectives'} description={shortOnly?'See one worked example, then apply the rule to a new case.':'Find a specific skill, check the evidence and choose an activity.'}>
      <div className="objective-count stack tight"><small>{count} of {total} {shortOnly?'lessons completed':'tasks with practice'}</small>
        <Meter label="Activities attempted" value={count} total={total}/></div>
    </Heading>
    <Tabs active={shortOnly?'briefs':'objectives'} links={links} label="Learning library"/>
    <section className="objective-search stack">
      <div className="grid-2">
        <input type="search" value={query} onChange={e=>search(e.target.value)} aria-label="Search objectives" placeholder="Search a skill, technology or term…"/>
        <select value={scope} onChange={e=>pick(e.target.value)} aria-label="Skill area">
          <option value="">All domains</option>
          <optgroup label="Domains">{domains.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</optgroup>
          <optgroup label="Topics">{topics.map(t=><option key={t.id} value={t.id}>{t.id} · {t.name}</option>)}</optgroup>
        </select>
      </div>
      <div className="split wrap"><Segments label="Evidence filter" value={status} onChange={filter}
        options={[['','All'],shortOnly?['unfinished','Unfinished']:['untested','No practice'],['miss','Revisit'],['pins','Pinned']]}/>
        <small role="status">{results.length} {shortOnly?'lessons':'tasks'} shown</small></div>
      {!shortOnly&&<EvidenceLegend/>}
    </section>
    {!shortOnly&&status==='untested'&&results.length>0&&<Catchup results={results}/>}
    {!results.length&&<Empty title={status==='untested'&&tried===total?'You’ve tried every mapped task':'Nothing matches these filters'}>
      {status==='untested'&&tried===total?<Button href="#/review">Review misses and guesses</Button>:
        <Button variant="secondary" onClick={all}>Show everything</Button>}
    </Empty>}
    {order.map(t=>{
      const rows=results.filter(row=>row.item.topic===t)
      if(!rows.length) return null
      return <section className="objectives-group" key={t}>
        <div className="split wrap">
          <div className="wrap"><h2>{t} · {topicBy[t].name}</h2>
            {upcoming.includes(t)&&<span className="tag">Today</span>}</div>
          <div className="wrap">
            <a className="link" href={'#/route/skills/'+t}>See study days</a>
            <a className="link" href={'#/guide/'+t}>Read guide <ArrowRight size={15}/></a>
          </div>
        </div>
        <div className="objective-body">
          {rows.map(({item,level,short})=><div key={item.id} className="objective-line">
            <PinButton item={item}/>
            {shortOnly?<a href={'#/brief/'+short.id} className="list-item">
              <span>{short.title}<small>{item.title}</small></span>
              {s.done[shortKey(short.id)]?<Level value={evidence(s,{kind:'brief',id:short.id})}/>:<Time value={5}/>}<ChevronRight size={16}/>
            </a>:<details open={item.id===selected||undefined}>
              <summary><span className="flex">{item.title}</span><Level value={level}/><ChevronDown size={16}/></summary>
              <Actions item={item}/>
            </details>}
          </div>)}
        </div>
      </section>
    })}
    <Source url={official.guide}>Microsoft’s published skills outline</Source>
  </>
}

export function Brief(){
  const {s,id,change}=useApp()
  const [reopened,setReopened]=useState('')
  const x=shortBy[id]
  if(!x) return <Empty title="We couldn’t find this lesson" action="Choose another" to="#/briefs"/>
  const key=shortKey(id)
  const d=s.drafts[key]||newBrief()
  const done=s.done[key]
  const fire=(type,props={})=>{
    change(prev=>updateBrief(prev,x,{type,...props}))
    if(type==='check') jump('.brief-feedback')
    if(type==='begin'||type==='reset') jump('.short-task')
  }
  function reopen(){
    if(!d.checked&&!d.help) fire('help')
    setReopened(id)
    jump('.short-start')
  }
  function proceed(){
    setReopened('')
    if(d.started) jump(d.checked?'.brief-feedback':'.short-task')
    else fire('begin')
  }
  const i=shorts.indexOf(x)
  const next=shorts.slice(i+1).concat(shorts.slice(0,i)).find(y=>!s.done[shortKey(y.id)]&&y.topic===x.topic)
  return <>
    <Crumb href="#/briefs" parent="Short lessons" end={<div className="wrap"><LookupButton topic={x.topic}/><Time value={5}/></div>}>{x.topic}</Crumb>
    <div className="split short-title">
      <h1>{x.title}</h1>
      <PinButton item={objectiveBy[id]}/>
    </div>
    {!d.started||reopened===id?<article tabIndex={-1} className="short-start panel">
      <div className="short-explain stack">
        <small>Worked example · {topicBy[x.topic].name}</small>
        <h2>{objectiveBy[id].title}</h2>
        <p className="short-rule"><Inline>{x.example}</Inline></p>
        <Speech passage={{id,theme:'short-lessons',label:'Listen to example',text:x.example}}/>
      </div>
      <Worked key={id} id={id}/>
      <div className="short-actions stack">
        <Button onClick={proceed}>{!d.started?'Try a new scenario':d.checked?'Back to results':'Back to decisions'} <ArrowRight size={16}/></Button>
        <Source {...x.source}/>
      </div>
    </article>:<>
      <div className="short-task grid-2" tabIndex={-1}>
        <div className="stack">
          <div className="stack tight">
            <small>Apply the rule</small>
            <h2>{x.task}</h2>
          </div>
          <Snippet label="Scenario" text={x.exhibit}/>
          {d.help||d.checked?<Note title="Worked example"><Inline>{x.example}</Inline></Note>:null}
          <button className="link" onClick={reopen}><Lightbulb size={17}/>{d.help||d.checked?'Explore the example again':'See the example again'}</button>
        </div>
        <article className="panel stack">
          {x.fields.map((field,f)=><fieldset key={f} className="stack tight">
            <legend>{f+1}. {field.label}</legend>
            {field.options.map((text,n)=><button key={n} className={markChoice(d.checked&&field.correct===n,d.checked&&d.answers[f]===n&&field.correct!==n)}
              aria-pressed={d.answers[f]===n} disabled={d.checked} onClick={()=>fire('select',{field:f,index:n})}>
              <span className="alpha">{String.fromCharCode(65+n)}</span>
              <span className="flex"><Inline>{text}</Inline>
                {d.checked&&d.answers[f]===n&&<small>Your choice</small>}</span>
              {d.checked&&field.correct===n&&<Check size={17} aria-label="Correct"/>}
            </button>)}
            {d.checked&&<Note type={d.answers[f]===field.correct?'good':'hint'}>
              <p><Inline>{field.feedback[d.answers[f]]}</Inline></p>
              {d.answers[f]!==field.correct&&<p><Inline>{field.feedback[field.correct]}</Inline></p>}
            </Note>}
          </fieldset>)}
          {!d.checked&&<Button disabled={!d.answers.every(Number.isInteger)} onClick={()=>fire('check')}>Check decisions</Button>}
        </article>
      </div>
      {d.checked&&<section className="brief-feedback stack" tabIndex={-1}>
        <Note title={done?.hits+'/2 correct'+(d.help?' · Reviewed the example':'')} type={done?.hits===2?'good':'hint'}><Inline>{x.rule}</Inline></Note>
        <RuleNote id={key}/>
        <Speech passage={{id,theme:'short-lessons',text:x.rule}} explain/>
        <div className="wrap">
          {next&&<Button variant="secondary" href={'#/brief/'+next.id}>Next in this topic <ArrowRight size={16}/></Button>}
          <button className="link" onClick={()=>fire('reset')}><RotateCcw size={15}/> Try again</button>
          <Source {...x.source}/>
        </div>
        <Next current={key}/>
      </section>}
    </>}
  </>
}
export default function Objectives(){
  const {section}=useApp()
  return section==='brief'?<Brief/>:<Explorer shortOnly={section==='briefs'}/>
}
