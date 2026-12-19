import React,{lazy,useState} from 'react'
import {ArrowRight,ArrowUpRight,Check,ChevronRight,Clock3,Columns2,GitFork,Gauge,Search,Code,SquareTerminal,BookOpen,SquareCode,PanelTop,Route,Timer,GitPullRequest,Workflow,Diff,Play,Filter,Shuffle,Blocks} from 'lucide-react'
import {Button,Heading,IconButton,Note,Time,Segments,Meter,Tabs,Empty,Source,useApp} from '../base/ui'
import {challenges,topicName} from '../core/catalog.mjs'
import {labKey} from './exercise.mjs'
import {Collection,Puzzle} from './Puzzles'
import {missions} from '../release/material.mjs'
import './labs.css'

const Lab=lazy(()=>import('./Lab'))
const Timing=lazy(()=>import('../timing/Timing'))
const Trace=lazy(()=>import('./Trace'))
const Rollout=lazy(()=>import('./Rollout'))
const Slot=lazy(()=>import('../slots/Slot'))
const Release=lazy(()=>import('../release/Release'))
const Writing=lazy(()=>import('../author/Writing'))
const Designer=lazy(()=>import('../designer/Designer'))
const WritingList=lazy(()=>import('../author/WritingList'))
const Syntax=lazy(()=>import('../dialect/Syntax'))
const SyntaxMenu=lazy(()=>import('../dialect/Syntax').then(m=>({default:m.SyntaxMenu})))
const sections=[['#/labs','YAML labs','list'],['#/labs/write','Write YAML','write'],['#/labs/syntax','YAML pairs','syntax'],['#/labs/interactive','Simulations','interactive'],['#/labs/build','Rebuild','build'],['#/labs/compare','Compare','compare']]
const features=[
  {id:'trace',key:'paired',title:'Trace two pipeline runs',description:'Give Azure Pipelines and GitHub Actions the same inputs. Spot where the workflows disagree.',time:12,icon:GitFork},
  {id:'timing',key:'timing',title:'Variable timing',description:'Predict what the script prints as a variable changes between template expansion and execution.',time:12,icon:Timer},
  {id:'rollout',key:'rollout',title:'Control a canary release',description:'Take charge of a release. Read the error rates, protect live traffic and decide when to roll back.',time:12,icon:Gauge},
  {id:'slot',key:'slot',title:'Swap the booking service',description:'Preview an App Service slot swap, inspect the settings and recover after live sales start failing.',time:15,icon:Columns2}
]
function Feature({data}) {
  const {s}=useApp()
  const {key,id,title,time,description,icon:Icon}=data
  return <a className="lab-feature" href={'#/'+id}>
    <div className="split"><span className="lab-icon"><Icon size={22}/></span>
      {s.done[key]?<span className="tag"><Check size={14}/>Complete</span>:<Time value={time}/>}</div>
    <h2 className="minor-title">{title}</h2>
    <p>{description}</p>
    <span className="link">{s.done[key]?'Revisit':s.drafts[key]?'Continue':'Start simulation'}<ArrowRight size={17}/></span>
  </a>
}
function ControlRoom() {
  const {s}=useApp()
  return <section className="stack">
    <div className="split wrap"><h2>Run a release</h2><small>2 simulations · 7 decisions each</small></div>
    <div className="grid-2 room-list">
      {missions.map(m=>{
        const key='release/'+m.id,r=s.done[key]
        const resumed=!!s.redo?.[key]||(!r&&s.drafts[key])
        return <a key={m.id} href={'#/'+key} className="room-card">
          <div className="room-cover">
            <img src={'./images/'+(m.id==='refunds'?'snow':'lake')+'.webp'} alt=""/>
            <span className="tag neutral">{resumed?'In progress':r?r.hits+' of 7 first choices correct':<Time value={m.time}/>}</span>
          </div>
          <div className="stack tight">
            <h3>{m.title}</h3>
            <p>{m.brief}</p>
            <span className="link">{resumed?'Resume release':r?'Review release':'Lead the release'} <ArrowRight size={17}/></span>
          </div>
        </a>
      })}
    </div>
    <h2>Practise one decision at a time</h2>
    <div className="grid-2">{features.map(c=><Feature key={c.id} data={c}/>)}</div>
  </section>
}
function Workbench(){
  const {s}=useApp()
  const [filter,set]=useState('')
  const [level,setLevel]=useState('')
  const [query,search]=useState('')
  const [open,onlyOpen]=useState(false)
  const list=challenges.filter(c=>(!filter||c.platform===filter)&&(!level||level===c.level)&&(!open||!s.done[labKey(c)])&&
    [c.title,c.brief,c.objective,c.topic,topicName(c.topic),c.platform,c.starter,c.rule].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  const done=challenges.filter(c=>s.done[labKey(c)]).length
  const next=challenges.find(c=>s.drafts[labKey(c)]&&!s.done[labKey(c)])||challenges.find(c=>!s.done[labKey(c)])
  return <div className="stack loose">
    <div className="workbench-lead">
      <div className="stack">
        <div><small>{next?'Suggested YAML lab · '+next.platform:'Try a simulation'}</small>
          <h2>{next?.title||features[0].title}</h2></div>
        <p>{next?.brief||features[0].description}</p>
        <div className="wrap">
          <Button href={next?'#/lab/'+next.id:'#/trace'}><Play size={16} fill="currentColor"/>{next?(s.drafts[labKey(next)]?'Continue lab':'Start lab'):'Compare runs'}</Button>
          <Time value={next?.minutes||12}/>
        </div>
        <a className="room-link" href="#/labs/interactive">Run a release from pull request to production <ArrowRight size={17}/></a>
      </div>
      <div className="mini-terminal" aria-hidden="true">
        <div className="split"><span>{next?.platform==='GitHub Actions'?'workflow.yml':'azure-pipelines.yml'}</span><SquareTerminal size={19}/></div>
        <pre><code>{(next||challenges[0]).starter.trimEnd().split('\n').slice(0,7).map((text,i)=>{
          const k=text.indexOf(':')
          return <span key={i}><i>{i+1}</i>{k<0?text:<><b>{text.slice(0,k+1)}</b>{text.slice(k+1)}</>}<br/></span>
        })}</code></pre>
      </div>
    </div>
    <div className="split wrap">
      <h2>YAML editor</h2>
      <div className="lab-count row"><small>{done} of {challenges.length} solved</small>
        <Meter value={done} total={challenges.length} label="YAML labs solved"/></div>
    </div>
    <div className="stack lab-filters">
      <div className="split wrap">
        <Segments label="YAML platform" value={filter} onChange={set}
          options={['','Azure Pipelines','GitHub Actions'].map(p=>[p,p||'All'])}/>
        <div className="wrap">
          <input type="search" placeholder="Search labs…" aria-label="Search labs" value={query} onChange={e=>search(e.target.value)}/>
          <select aria-label="Difficulty" value={level} onChange={e=>setLevel(e.target.value)}>
            <option value="">All levels</option>{['Foundation','Applied','Advanced'].map(x=><option key={x}>{x}</option>)}
          </select>
        </div>
      </div>
      <div className="split wrap">
        <small role="status">{list.length} lab{list.length===1?'':'s'} shown</small>
        <label><input type="checkbox" checked={open} onChange={e=>onlyOpen(e.target.checked)}/>Unfinished only</label>
      </div>
    </div>
    <div className="lab-list">
      {list.map(c=>{
        const key=labKey(c),record=s.done[key]
        return <a className="lab-item" href={'#/lab/'+c.id} key={c.id}>
          <div className="row start">
            <span className={'lab-icon'+(record?' finished':'')}>{record?<Check size={20}/>:<SquareCode size={21}/>}</span>
            <div className="stack tight">
              <small>{c.platform} · {c.level}</small>
              <h3>{c.title}</h3>
            </div>
          </div>
          <p>{c.objective}</p>
          <div className="split">
            {record?<span className="tag">{record.revealed?'Worked example':record.assisted?'With hints':'Solved'}</span>:
              s.drafts[key]?<span className="tag sky">Resume</span>:<Time value={c.minutes}/>}
            <ChevronRight size={18}/>
          </div>
        </a>
      })}
    </div>
    {!list.length&&<Empty title="No labs match these filters">
      <Button variant="secondary" onClick={()=>{set('');setLevel('');onlyOpen(false);search('')}}>Reset filters</Button>
    </Empty>}
    <Note>All YAML runs are simulations in your browser. Work with the provided examples. The labs don’t execute scripts or require an Azure or GitHub account.</Note>
  </div>
}
export default function Labs(){
  const {section,id}=useApp()
  if(section==='lab') return <Lab/>
  if(section==='write') return <Writing/>
  if(section==='designer') return <Designer/>
  if(section==='syntax') return <Syntax/>
  if(section==='release') return <Release/>
  if(section==='timing') return <Timing/>
  if(section==='slot') return <Slot/>
  if(section==='trace') return <Trace/>
  if(section==='rollout') return <Rollout/>
  if(section==='build'||section==='compare') return <Puzzle/>
  return <>
    <Heading title="Labs" description="Edit YAML, trace a run and test the fix against several conditions.">
      <Button href="#/designer/join" variant="secondary"><Workflow size={19}/> Pipeline designer</Button>
    </Heading>
    <Tabs active={id||'list'} links={sections} label="Lab formats"/>
    {id==='write'?<WritingList/>:id==='syntax'?<SyntaxMenu/>:id==='interactive'?<ControlRoom/>:
      ['build','compare'].includes(id)?<Collection build={id==='build'}/>:<Workbench/>}
  </>
}
