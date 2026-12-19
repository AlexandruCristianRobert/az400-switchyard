import React from 'react'
import {ArrowRight,ArrowDown,Check,HelpCircle,Code2,GitBranch,Play,SquareTerminal,RotateCcw,FlaskConical,Shuffle,Workflow,X,Minus} from 'lucide-react'
import {useApp,Note,Button,Segments,Snippet,Crumb,Time,LookupButton,Next,Sources,RuleNote,Meter,jump} from '../base/ui'
import {platforms,scenarios,events,guards,outputNames,newTrace,updateTrace,traceScore,simulate,traceSources} from './paired.mjs'
import './sim.css'

function Controls({config,fire}) {
  const update=patch=>fire('config',{patch})
  return <section className="lab-switches panel">
    <label>Event
      <select value={config.event} onChange={e=>update({event:e.target.value})}>
        {events.map(([id,text])=><option key={id} value={id}>{text}</option>)}
      </select>
    </label>
    <label>Test outcome if queued
      <select value={config.pass?'pass':'fail'} onChange={e=>update({pass:e.target.value==='pass'})}>
        <option value="pass">Pass</option><option value="fail">Fail</option>
      </select>
    </label>
    <label>Ship condition
      <select value={config.guard} onChange={e=>update({guard:e.target.value})}>
        {guards.map(([id,text])=><option key={id} value={id}>{text}</option>)}
      </select>
    </label>
    <label><input type="checkbox" checked={config.policy} onChange={e=>update({policy:e.target.checked})}/>
      Azure Repos PR validation policy on main
    </label>
  </section>
}

function Platform({config,index,seen,d,fire,free}) {
  const model=simulate(config,index)
  const {azure,rows,yaml,condition,output}=model
  const {predictions}=d
  const right=predictions[index]===output
  const Icon=azure?Workflow:GitBranch
  return <article className={'system-panel panel stack '+(azure?'azure':'github')}>
    <div className="split wrap">
      <h3 className="row"><Icon size={21}/>{platforms[index]}</h3>
      {seen&&!free&&<span className={'tag '+(right?'':'warm')}>{right?'Correct':'Review'}</span>}
    </div>
    <div className="stack tight">
      <div className="run-facts">
        <p><b>Events</b> {azure?'Push to main, manual run':'Push to main, manual dispatch'}</p>
        <p><b>PRs to main</b> {azure?config.policy?'Build validation enabled':'No validation policy':'pull_request enabled'}</p>
        <p><b>Wait for tests</b> <code>{azure?'dependsOn: Test':'needs: Test'}</code></p>
      </div>
      <Snippet text={(azure?'condition: ':'if: ')+condition}/>
    </div>
    {!free&&<fieldset>
      <legend>{seen?'Your prediction':'What will happen?'}</legend>
      <div className="trace-picks">
        {outputNames.map((name,i)=><button key={i} aria-pressed={i===predictions[index]}
          disabled={seen} onClick={()=>fire('pick',{platform:index,index:i})}>{name}</button>)}
      </div>
    </fieldset>}
    {seen&&<div className="engine-trace">
      {rows.map(([name,value,ok])=><div key={name}>
        <span className={'trace-dot '+(ok==null?'idle':ok?'yes':'no')}>{ok==null?<Minus size={13}/>:ok?<Check size={13}/>:<X size={13}/>}</span>
        <b>{name}</b><span>{value}</span>
      </div>)}
      <div className={'system-end outcome-'+output}>
        <span>{outputNames[output]}</span>
        {output===2&&!config.pass&&<strong>Tests failed</strong>}
      </div>
    </div>}
    <details><summary>Read the YAML</summary><Snippet text={yaml} lines/></details>
  </article>
}

const fixes=[['gh-filters','Filter pushes and PR targets'],['guard','Guard the preview feed'],['gh-status','Report a failed test step'],
  ['strict','Require a clean CI run'],['dispatch','Release the winter timetable'],['trigger','Queue only booking changes']]
function Recap({d}) {
  const missed=d.submitted.map((predictions,i)=>{
    const item=scenarios[i]
    const results=predictions.map((n,j)=>simulate(item,j).output)
    if(predictions.every((n,j)=>n===results[j])) return null
    return <details className="trace-recap" key={i}>
      <summary>Run {i+1} · {item.title}</summary>
      <div className="stack tight">
        {predictions.map((n,j)=><p key={j}><b>{platforms[j]}</b> · {n===results[j]?outputNames[n]+' was correct':
          'You chose “'+outputNames[n]+'”. The result was “'+outputNames[results[j]]+'”.'}</p>)}
        <p>{item.rule}</p>
        <a className="link" href={'#/lab/'+fixes[i][0]}>Try the YAML lab · {fixes[i][1]} <ArrowRight size={16}/></a>
      </div>
    </details>
  }).filter(Boolean)
  return missed.length?<div className="stack tight">
    <h3>Revisit the missed runs</h3>
    {missed}
  </div>:<p>You distinguished every missing run from a skipped job or a release. Change one event in Experiment and predict the result before you look.</p>
}

export default function Trace(){
  const {s,change}=useApp()
  const d=s.drafts.paired||newTrace()
  const free=d.mode==='free'
  const item=scenarios[d.step]
  const current=free?d.config:item
  const seen=free||d.step<d.submitted.length
  const finished=d.submitted.length===scenarios.length
  const fire=(type,props={})=>{
    change(prev=>updateTrace(prev,{type,...props}))
    if(type==='submit') jump('.trace-clue')
    if(['replay','next','experiment','mode'].includes(type)) jump('.trace-task')
  }
  const twin=[0,1].map(platform=>simulate(current,platform))
  const reason=twin[0].output!==twin[1].output?
    current.event==='pr'?scenarios[0].rule:scenarios[2].rule:
    current.event==='branch'?scenarios[5].rule:
      twin[0].ships?'Both conditions accept this run. Check whether a successful test alone is enough for the release policy.':
      'Both systems skip Ship in this case. Change just the branch or the test outcome, then trace which check matters.'
  return <>
    <Crumb href="#/labs/interactive" parent="Simulations" end={<div className="wrap"><LookupButton topic="3.4"/><Time value={12}/></div>}>Job conditions</Crumb>
    <div className="simulation stack loose">
      <div className="split wrap">
        <h1>Trace two pipeline runs</h1>
        <Segments value={d.mode} label="Trace mode" options={[['guided','Predict'],['free','Experiment']]} onChange={mode=>fire('mode',{mode})}/>
      </div>
      <div className="trace-task stack tight" tabIndex={-1}>
        {free?<><h2>Change a run</h2><p>Change one setting. Follow the same event through both workflows and look for the first place their decisions differ.</p>
            <Controls config={current} fire={fire}/></>:
          <>
            <div className="trace-count row"><small>Run {d.step+1} of {scenarios.length}</small>
              <Meter label="Predictions submitted" value={d.submitted.length} total={scenarios.length}/></div>
            <h2>{item.title}</h2><p>{item.ask}</p>
          </>}
      </div>
      <div className="paired-workflows grid-2" key={d.step}>
        {[0,1].map(index=><Platform key={index} index={index} config={current} fire={fire} seen={seen} free={free} d={d}/>)}
      </div>
      {seen?<div className="trace-clue stack" tabIndex={-1}>
        <Note title={free?'Compare the outcomes':'What changed?'}>{free?reason:item.rule}</Note>
        {!free&&<div className="wrap">
          {!finished&&<Button onClick={()=>fire('next')}>Next event <ArrowRight size={17}/></Button>}
          <Button variant="secondary" onClick={()=>fire('experiment')}><FlaskConical size={17}/> Change this run</Button>
        </div>}
        {free&&<button className="link" onClick={()=>fire('mode',{mode:'guided'})}>Return to predictions <ArrowRight size={16}/></button>}
        {finished&&!free&&<>
          <h2>{traceScore(d)} of {scenarios.length} pairs correct</h2>
          <p>Only predictions that matched both systems count. Inspect a run again with different inputs to test your reasoning.</p>
          <Recap d={d}/>
          <RuleNote id="paired"/>
          <button className="link" onClick={()=>fire('replay')}><RotateCcw size={16}/>Try all six again</button>
          <Next current="paired"/>
        </>}
      </div>:<div className="wrap">
        <Button onClick={()=>fire('submit')} disabled={!d.predictions.every(Number.isInteger)}><Play size={16}/>Run both</Button>
        <small>Predict one outcome on each side.</small>
      </div>}
      <details>
        <summary>What is modelled?</summary>
        <div className="stack tight">
          <p>The push, ordinary open pull request and manual events here use two simplified test repositories. The Azure Repos policy is automatic when enabled. The GitHub workflow is present on the default branch. Each repository has the test command ready to run.</p>
          <p>Ship has one direct dependency. There are no canceled jobs, missing secrets or approvals. The final job only prints a message. The simulation runs locally and never deploys anything.</p>
        </div>
      </details>
      <Sources list={traceSources}/>
    </div>
  </>
}
