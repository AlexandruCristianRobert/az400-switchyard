import React,{useEffect,useRef,useState} from 'react'
import {ArrowDown,ArrowUp,BookOpen,Check,Code2,Copy,Lightbulb,RotateCcw,Undo2,Workflow} from 'lucide-react'
import {Button,Crumb,Empty,Note,Segments,Sources,Time,jump,go,useApp} from '../base/ui'
import {beginRetry} from '../core/practicals.mjs'
import {blueprint,sources} from './lessons.mjs'
import {designs,designKey} from './draft.mjs'
import {designState,storeDesign,previewRun,grade,alter,passed} from './model.mjs'
import {Capacity,JobGraph,Timeline} from './Graph'
import EditorDialog from './EditorDialog'
import Inspector from './Inspector'
import Feedback from './Feedback'
import './designer.css'

const titles=['Dependencies','Parallel tests','Capacity','Failures','Release','Free design']
const lessons=[...designs,{id:'free',title:'Free design'}]
const same=(a,b)=>a===b||JSON.stringify(a)===JSON.stringify(b)
const exists=(d,key)=>d.jobs.some(j=>j.id===key)
const screenSmall=()=>matchMedia('(max-width: 930px)').matches
function DesignNav({id}){
  const {s}=useApp()
  const done=key=>s.done[designKey(key)]&&!s.redo?.[designKey(key)]
  return <>
    <nav className="design-nav" aria-label="Pipeline designs">
      {lessons.map(({id:key},i)=><a key={key} href={'#/'+designKey(key)} aria-current={key===id?'page':undefined}>
        <span className={done(key)?'complete':''}>{done(key)?<Check size={15} aria-label="Completed"/>:
          key==='free'?<Workflow size={15}/>:i+1}</span> {titles[i]}
      </a>)}
    </nav>
    <select aria-label="Choose a design" className="design-menu" value={id} onChange={e=>go(designKey(e.target.value))}>
      {lessons.map(({id:key,title},i)=><option value={key} key={key}>
        {key!=='free'&&i+1+' · '}{title}{done(key)&&' ✓'}
      </option>)}
    </select>
  </>
}

function RunPanel({model:d,run,selected,choose,edit,canUndo,undo,reset,yaml}){
  const {s}=useApp()
  const [view,setView]=useState('graph')
  const locked=d.answer!==null
  const skipped=run.jobs.filter(x=>x.status==='skipped').length
  return <section className="designer-run panel stack" tabIndex={-1} aria-label="Pipeline preview">
    <div className="split wrap">
      <Segments label="YAML platform" options={[[ 'azure','Azure Pipelines'],['github','GitHub Actions']]}
        value={d.platform} onChange={key=>edit({type:'platform',key})}/>
      <Button variant="secondary" onClick={yaml}><Code2 size={18}/>{locked?'View YAML':'Edit YAML'}</Button>
    </div>
    <div className="run-controls">
      <label>Parallel slots
        <select value={d.slots} onChange={e=>edit({type:'slots',slots:+e.target.value})} disabled={locked}>
          {[1,2,3,4].map(n=><option key={n} value={n}>{n}</option>)}
        </select>
      </label>
      <label>Fail a job
        <select value={d.fail||''} onChange={e=>edit({type:'fail',key:e.target.value||null})}>
          <option value="">No failure</option>
          {d.jobs.map(job=><option key={job.id}>{job.id}</option>)}
        </select>
      </label>
      {!locked&&<div className="wrap">
        <button className="link" type="button" disabled={!canUndo} onClick={undo}><Undo2 size={16}/> Undo</button>
        <button className="link" type="button" onClick={reset}><RotateCcw size={15}/>Reset</button>
      </div>}
    </div>
    <div className="stack tight design-visual">
      <div className="split wrap">
        <div className="run-metrics" role="status">
          <h2>{run.total} min</h2>
          <small>{d.fail?d.fail+' failed':'Healthy run'} · {skipped?skipped+' skipped':d.jobs.length+(d.jobs.length===1?' job ran':' jobs ran')}</small>
        </div>
        <Segments label="Run view" options={[[ 'graph','Graph'],['timeline','Timeline']]} value={view} onChange={setView}/>
      </div>
      {view==='graph'?<JobGraph model={d} run={run} selected={selected} choose={choose} large={s.profile.large}/>:
        <Timeline run={run} selected={selected} choose={choose}/>}
      <small>Select a job to {locked?'inspect its outcome':'change what it waits for'}. One slot runs one job at a time.</small>
    </div>
    <Capacity model={d}/>
  </section>
}

function HowItWorks({free}){
  return <div className="stack tight">
    {free&&<details>
      <summary>Experiment · Can a green run hide a missing check?</summary>
      <ol>
        <li>Start with the original free design. Use Reset to restore it if needed.</li>
        <li>Remove Scan from the jobs Package waits for. Does the healthy run take less time?</li>
        <li>Fail Scan. Inspect Package, then add Scan back as a prerequisite. Which jobs still run?</li>
      </ol>
      <details>
        <summary>Explain the difference</summary>
        <p>Unit still finishes at minute 8, so both healthy runs take 11 minutes. A failed Scan blocks Package only in the original design. Summary can still run because it uses <code>always()</code>.</p>
      </details>
    </details>}
    <details>
      <summary>How the simulation works</summary>
      <p>All jobs share one pool of ready workers. Earlier ready times go first. If two jobs become ready together, the first one in the YAML gets the next slot. A job that skips uses no time.</p>
      <p>The default condition requires success through the dependency chain. <code>always()</code> waits for prerequisites to finish and can run after failure or a skip. The platform switch rewrites the sample syntax for the same graph.</p>
      <p>This exercise omits startup delays, cancellations, billing and real queue policies. No pipeline is submitted. The file editor accepts only the job syntax shown and simple example echo steps.</p>
    </details>
    <Sources list={Object.values(sources)}/>
  </div>
}

function Workspace({lesson:l}){
  const {s,change,day,modal}=useApp()
  const id=l.id
  const key=designKey(id)
  const d=designState(s,id)
  const [focus,select]=useState(l.selected)
  const [message,warn]=useState('')
  const [editing,showEditor]=useState(false)
  const [past,history]=useState([])
  const last=useRef(d)
  const selected=exists(d,focus)?focus:d.jobs[0].id
  const free=id==='free'
  const locked=d.answer!==null
  const run=previewRun(d)
  const checks=d.checked?grade(id,d):[]
  const solved=passed(checks)
  function choose(key){
    warn('')
    select(key)
  }
  useEffect(()=>{
    // A replacement in another tab cannot be undone by this tab's local history.
    if(!same(last.current,d)){history([]);warn('');last.current=d}
  },[d])
  function apply(next,record=true){
    if(same(d,next)){warn('');return true}
    let saved=false
    change(prev=>{
      if(!same(designState(prev,id),d))return prev
      const updated=storeDesign(prev,id,next,day)
      saved=updated!==prev
      return updated
    })
    if(!saved){
      warn('The design changed in another tab. Check the latest jobs and try again.')
      return false
    }
    last.current=next
    if(record&&!locked)history(list=>[...list.slice(-11),d])
    choose(exists(next,selected)?selected:next.jobs[0].id)
    return true
  }
  function edit(action){
    const changed=alter(id,d,action)
    if(!changed.ok){warn(changed.error);return false}
    if(!apply(changed.value))return false
    if(action.type==='add')choose(action.key)
    return true
  }
  function undo(){
    if(!past.length||locked)return
    const next={...past.at(-1),help:d.help,attempts:d.attempts}
    if(apply(next,false))history(list=>list.slice(0,-1))
  }
  function reset(){
    modal({title:'Restore the original design?',message:free?
      'Replace your free design with the sample jobs. You can undo this until you leave the page.':
      'Start with the original jobs and settings. This attempt keeps its previous checks and any help used.',action:'Restore original',
      ok:()=>{if(apply({...l.initial,help:d.help,attempts:d.attempts}))choose(l.selected)}})
  }
  function restart(){
    modal({title:'Try this design again?',message:'Return to the starting jobs without hints. Your last result stays in Review until you finish the new attempt.',action:'New attempt',
      ok:()=>{
        change(prev=>same(designState(prev,id),d)?beginRetry(prev,key,day,{discard:true}):prev)
        choose(l.selected)
        history([])
        jump('.design-lead')
      }})
  }
  function remove(job){
    modal({title:'Remove '+job+'?',message:'The job and every link to it will be removed. Check for jobs that could now start too early.',
      action:'Remove job',ok:()=>edit({type:'remove',key:job})})
  }
  function example(){
    modal({title:'Load a worked example?',message:'This places one working design on the graph. The attempt will be saved as guided practice. You can undo the edit.',
      action:'Load example',ok:()=>{
        if(apply({...l.solution,platform:d.platform,help:2,attempts:d.attempts})){
          choose(l.selected)
          jump('.designer-run')
        }
      }})
  }
  function copy(){
    const destination=designKey('free')
    const save=()=>{
      let copied=false
      change(prev=>{
        if(!same(prev.drafts[destination],s.drafts[destination])||!same(designState(prev,id),d))return prev
        const update=storeDesign(prev,'free',{...d,answer:null,checked:false,attempts:0,help:0},day)
        copied=prev!==update
        return update
      })
      if(copied)go(destination)
      else warn('The design changed in another tab. Check it before making a copy.')
    }
    if(!s.drafts[destination])return save()
    modal({title:'Replace your free design?',message:'This replaces the current jobs in Free design with a copy of this exercise. Your exercise stays here.',
      action:'Replace free design',ok:save})
  }
  function check(){
    if(locked||d.checked||apply({...d,checked:true,attempts:d.attempts+1},false))jump('.design-checks')
  }
  function inspect({focus:job,fail}){
    if(fail!==undefined)edit({type:'fail',key:fail})
    if(job&&exists(d,job))choose(job)
    jump(job&&screenSmall()?'.designer-inspector':'.designer-run')
  }
  const action=<Button onClick={check} variant={d.checked?'secondary':'primary'}>
    {locked?'See result':d.checked?solved?'Finish prediction':'See checks':'Check design'} <ArrowDown size={16}/>
  </Button>
  return <div className="designer stack">
    <Crumb href="#/labs" parent="Labs" end={l.minutes?<Time value={l.minutes}/>:null}>Pipeline designer</Crumb>
    <DesignNav id={id}/>
    <div className="design-lead stack tight" tabIndex={-1}>
      <div className="split wrap">
        <h1>{l.title}</h1>
        {!free&&<div className={'wrap'+(locked?' saved-design-actions':'')}>
          {!locked&&d.help===0&&<button className="link" onClick={()=>apply({...d,help:1},false)}><Lightbulb size={17}/>Get a hint</button>}
          {!locked&&<button className="link" onClick={example}><BookOpen size={16}/>Worked example</button>}
          {locked&&<button className="link" onClick={restart}><RotateCcw size={16}/>New attempt</button>}
          {action}
        </div>}
      </div>
      {locked?<div className="stack tight">
        <div className="wrap">
          <span className="tag"><Check size={15}/>Design complete</span>
          <span className={'tag '+(d.answer===l.correct?'neutral':'warm')}>{d.answer===l.correct?'Correct prediction':'Prediction missed'}</span>
          <span className="fine">{d.attempts} {d.attempts===1?'check':'checks'} · {d.help?'With help':'Independent'}</span>
        </div>
        <p>{l.lesson}</p>
      </div>:<p>{l.intro}</p>}
      {d.help>0&&!locked&&<Note type="hint" role="status" title={d.help===2?'Worked example used':'Hint used'}>
        {d.help===2?l.lesson:l.tip} Finish the prediction to save this as guided practice.
      </Note>}
    </div>
    <div className="design-grid">
      <RunPanel model={d} run={run} selected={selected} choose={key=>{
        choose(key)
        if(screenSmall())jump('.designer-inspector')
      }} edit={edit} canUndo={!!past.length} undo={undo} reset={reset} yaml={()=>showEditor(true)}/>
      <Inspector lesson={l} model={d} run={run} selected={selected} choose={choose} edit={edit} remove={remove} message={message}/>
    </div>
    <div className={'design-goal split wrap'+(locked?' saved-goal':'')}>
      <div>
        <button className="link design-top" onClick={()=>jump('.designer-run')}><ArrowUp size={16}/>Back to run</button>
        <strong>{locked?'This is your saved design. You can try different failure scenarios without changing your result.':l.aim}</strong>
      </div>
      {!free&&action}
    </div>
    {d.checked&&<Feedback lesson={l} model={d} checks={checks} inspect={inspect} restart={restart}/>}
    {!free&&<button type="button" className="link" onClick={copy}><Copy size={16}/>Copy to Free design</button>}
    <HowItWorks free={free}/>
    {editing&&<EditorDialog lesson={l} model={d} apply={apply} close={()=>showEditor(false)} selected={selected}/>}
  </div>
}

export default function Designer(){
  const {id}=useApp()
  const lesson=blueprint(id||'join')
  return lesson?<Workspace lesson={lesson}/>:<Empty title="Design unavailable" to="#/designer/join" action="Choose a design"/>
}
