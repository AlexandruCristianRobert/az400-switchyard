import React,{useEffect,useRef,useState} from 'react'
import {Check,X,Pause,Play,SkipForward,Timer,GitBranch,ShieldCheck,FileCode2,ChevronRight,ChevronDown,ArrowUpRight,SkipBack,Clock3,CornerDownRight} from 'lucide-react'
import {useApp,IconButton,Note,Button,Inline} from '../base/ui'
import {durationOf,frame,position,gateOf} from './exercise.mjs'

const label={succeeded:'Succeeded',failed:'Failed',skipped:'Skipped',canceled:'Canceled',running:'Running',waiting:'Waiting',warning:'Succeeded with issues',approval:'In review'}
function Checks({checks=[]}) {
  if(!checks.length) return null
  return <div className="lab-checks">{checks.map(({expression,value},i)=><div className="split" key={i}>
    <code>{expression}</code><span className={'test-value '+(value?'yes':'no')}>{String(value)}</span>
  </div>)}</div>
}
function Line({n,goto}) {
  if(!n||!goto) return null
  return <button className="link" onClick={()=>goto(n)} aria-label={'Jump to YAML line '+n}><FileCode2 size={14}/>Line {n}</button>
}
export function ExplainJob({job,goto}) {
  if(!job) return null
  const outputs=Object.entries(job.outputs||{})
  return <section className="job-info stack tight">
    <div className="split wrap"><h4>{job.name}</h4>
      <span className="wrap"><span className={'result-text '+job.status}>{job.result}</span><Line n={job.line} goto={goto}/></span></div>
    {job.stage&&<small>Stage · {job.stage}</small>}
    {job.needs?.length>0&&<div className="wrap">
      <small>Waits for</small>{job.needs.map(x=><span className="tag neutral" key={x}>{x}</span>)}
    </div>}
    {job.gate&&<p><ShieldCheck size={16}/> {job.wait?'Review requested at minute '+(job.start-job.wait)+' · '+job.gate+' at minute '+job.start+'.':'An environment check was requested.'}</p>}
    <p>{job.detail}</p>
    <Checks checks={job.checks}/>
    {outputs.length>0&&<div><strong>Outputs</strong>{outputs.map(([name,value])=>
      <p key={name}><code>{name} = {String(value)}</code></p>)}</div>}
    {!!job.steps?.length&&<div>
      {job.steps.map((step,i)=><details className="trace-step" key={i}>
        <summary><span className="flex">{i+1}. {step.name}</span>
          <span className={'result-text '+step.status}>{step.result}</span><ChevronDown size={16}/></summary>
        <div className="stack tight">
          <p>{step.detail}</p>
          <Checks checks={step.checks}/>
          <Line n={step.line} goto={goto}/>
        </div>
      </details>)}
    </div>}
  </section>
}

function TimeAxis({jobs,at,max,select,index,stages}) {
  return <div className="lab-axis">
    <div className="axis-label" aria-hidden="true"><span>Job</span>
      <div className="split"><span>0</span>{max>3&&<span>{max/2}</span>}<span>{max}</span></div><span>Minutes</span>
    </div>
    {jobs.map((j,i)=>{
      const state=frame(j,at,stages)
      const gate=gateOf(j,stages)
      const timed=Number.isFinite(j.start)&&Number.isFinite(j.end)&&j.status!=='skipped'&&j.end>j.start
      const start=position(j.start,max)
      const width=position(j.end-j.start,max)
      const elapsed=timed?position(at-j.start,j.end-j.start):'0%'
      return <button key={i} className={'time-row '+state} aria-pressed={i===index} onClick={()=>select(i)}
        aria-description={timed?'Minutes '+j.start+' to '+j.end:undefined}>
        <span className="job-name">{j.name}</span>
        <span className="rail">
          {gate&&<span className="time-gate" style={{left:position(gate.from,max),width:position(gate.to-gate.from,max)}}/>}
          {timed&&<span className="time-bar" style={{left:start,width}}><i style={{width:elapsed}}/></span>}
          <span className="time-needle" style={{left:position(at,max)}}/>
        </span>
        <span className={'time-meta '+state}>{timed?j.start+'–'+j.end:label[state]}<small>{timed&&label[state]}</small></span>
      </button>
    })}
  </div>
}

export function TraceGraph({run,goto,compact=false}) {
  const max=durationOf(run.jobs)
  const [at,step]=useState(max)
  const [play,auto]=useState(false)
  const preferred=run.jobs.findIndex(j=>run.reason?.startsWith(j.name+' '))
  const [index,select]=useState(preferred<0?Math.max(0,run.jobs.length-1):preferred)
  const job=run.jobs[index]
  useEffect(()=>{
    if(!play||max===0) return
    const handle=setInterval(()=>{
      step(t=>Math.min(max,t+1))
    },Math.min(1100,Math.max(280,9000/max)))
    return ()=>clearInterval(handle)
  },[play,max])
  useEffect(()=>{if(at===max) auto(false)},[at,max])
  const scrub=t=>{auto(false);step(t)}
  if(!run.queued) return <Note title="No run queued">The event did not pass the trigger filters. There is no job graph to run.</Note>
  if(!run.jobs.length) return <Note>No jobs in this run.</Note>
  const now=run.jobs.filter(x=>frame(x,at,run.stages)==='running')
  const waiting=run.jobs.filter(x=>frame(x,at,run.stages)==='waiting')
  const gates=run.jobs.map(x=>gateOf(x,run.stages)).filter(Boolean)
  return <div className={'trace-graph stack tight'+(compact?' compact':'')}>
    {run.stages?.length>0&&<div className="stage-flow">
      {run.stages.map((s,i)=><details key={i}>
        <summary><span>{s.name}</span> <span className={'result-text '+(s.result==='SucceededWithIssues'?'warning':s.status)}>{s.result}</span>
          {s.gate&&<small>Approval requested at minute {s.start-s.wait} · {s.gate} at minute {s.start}</small>}</summary>
        <p>{s.detail}</p>{s.gate&&<small>Environment check requested</small>}
        <Checks checks={s.checks}/>
        <Line n={s.line} goto={goto}/>
      </details>)}
    </div>}
    {max>0&&<div className="clock-controls">
      <div className="row">
        <IconButton label="Start of run" disabled={!at} onClick={()=>scrub(0)}><SkipBack size={16}/></IconButton>
        <IconButton label={play?'Pause run':'Play run'} className="time-play" onClick={()=>{if(at>=max)step(0);auto(!play)}}>
          {play?<Pause size={17}/>:<Play size={16} fill="currentColor"/>}
        </IconButton>
        <IconButton label="End of run" disabled={at===max} onClick={()=>scrub(max)}><SkipForward size={16}/></IconButton>
        <input aria-label="Run minute" type="range" min="0" max={max} value={at} onChange={e=>scrub(+e.target.value)}/>
        <b>{at}/{max}m</b>
      </div>
      <small>{at===max?'Run finished':now.length?'Running · '+now.map(j=>j.name).join(', '):'No active jobs'}{waiting.length?' · Waiting for '+waiting.length+' job'+(waiting.length===1?'':'s'):''}</small>
    </div>}
    <TimeAxis jobs={run.jobs} max={max} at={at} select={select} index={index} stages={run.stages}/>
    {!!gates.length&&<small className="approval-key">Hatched areas show time waiting for environment review.</small>}
    <small>Choose a job for its final result and conditions.</small>
    <ExplainJob key={index} job={job} goto={goto}/>
  </div>
}
export default function Result({result,active,choose,stale,goto}) {
  const {runs,errors}=result
  const index=Math.min(active,runs.length-1)
  const run=runs[index]
  const passed=runs.filter(r=>r.passed).length
  return <section className="lab-result stack" tabIndex={-1} aria-label="Test results">
    <div className="split wrap">
      <h2>{errors.length?'Check the YAML':'Test runs'}</h2>
      {!errors.length&&<span className={'tag '+(result.passed?'':'warm')}>{passed}/{runs.length} passed</span>}
    </div>
    {stale&&<Note type="hint">These results are for the previous YAML. Run the tests to see your changes.</Note>}
    {!!errors.length&&<div className="stack">
      {errors.map((e,i)=><Note key={i} title={e.line?'Line '+e.line:'YAML error'} type="bad">
        <p>{e.message}</p><Line n={e.line} goto={stale?null:goto}/>
      </Note>)}
    </div>}
    {run&&<>
      <div className="lab-cases" role="group" aria-label="Test scenarios">
        {runs.map((r,i)=><button key={i} aria-pressed={index===i} onClick={()=>choose(i)} title={r.label}
          className={r.passed?'passing':'failing'} aria-label={'Scenario '+(i+1)+', '+r.label+(r.passed?', passed':', failed')}>
          {r.passed?<Check size={15}/>:<X size={15}/>}{i+1}
        </button>)}
      </div>
      <div className="stack tight">
        <h3>{run.label}</h3>
        <p className="lab-inputs">{run.inputs}</p>
        <Note type={run.passed?'good':'bad'} title={run.passed?'Behaviour matches':'Check this behaviour'}>{run.reason}</Note>
      </div>
      <TraceGraph key={index} run={run} goto={stale?null:goto}/>
    </>}
  </section>
}
