import React from 'react'
import {ArrowRight,Check,Clock3,GitBranch,Package,ShieldCheck,ArrowUpRight,TimerReset} from 'lucide-react'
import {useApp,LookupButton,Button,Crumb,Time,Snippet,Empty,Source,Note} from '../base/ui'
import {simulate,stages} from './index.mjs'
import {missionFor,releaseDraft,updateRelease} from './progress.mjs'
import Debrief from './Debrief'
import './release.css'

const stops=['Policy','YAML','Package','Access','Approval','Query','Traffic']

function ReleaseBoard({run,review}){
  const b=run.board
  const i=run.history.length
  return <section className="release-board" aria-label="Release status">
    <div className="r-board-main">
      <div className="r-tick">
        <small><Clock3 size={15}/> Simulated UTC</small>
        <span>{b.clock}</span>
      </div>
      <dl>
        <div><dt><GitBranch size={16}/>Source</dt><dd>{b.branch} · {b.commit}</dd></div>
        <div><dt><Package size={16}/>Run &amp; package</dt><dd>{b.run}{b.run!=='Pending'?' · '+b.artifact:''}</dd></div>
        <div><dt><TimerReset size={16}/>Review work</dt><dd>{b.delay} min</dd></div>
      </dl>
      <div className="r-split">
        <div className="split"><span>Live · {b.live}</span><b>{100-b.traffic}%</b></div>
        <div className="r-track" aria-hidden="true"><span style={{width:b.traffic+'%'}}></span></div>
        <div className="split"><span>{b.traffic?'Canary · '+b.candidate:b.health}</span><b>{b.traffic?b.traffic+'%':''}</b></div>
      </div>
    </div>
    <ol className="r-rail" aria-label="Release steps">
      {stages.map((step,n)=>{
        const h=run.history[n]
        const current=n===i-(review?1:0)
        return <li key={step.id} className={h?h.right?'passed':'corrected':''}
          aria-current={current?'step':undefined}>
          <span className="r-stop" aria-hidden="true">{h?h.right?<Check size={14}/>:<ArrowUpRight size={14}/>:n+1}</span>
          <span className="r-short" aria-hidden="true">{stops[n]}</span>
          <span className="sr-only">{step.title}{h?h.right?', approved':', corrected':''}</span>
        </li>
      })}
    </ol>
  </section>
}

export function Evidence({step}){
  return <div className="release-evidence stack tight">
    {step.exhibits.map(({kind,body,title},i)=>kind==='text'?
      <div className="r-exhibit" key={i}><strong>{title}</strong><p>{body}</p></div>:
      <Snippet key={i} label={title} text={body} className={'exhibit-'+kind}/>)}
  </div>
}
function Option({item}){
  return <span className="r-option">{item.label}{item.code&&<code>{item.code}</code>}</span>
}
function Decision({step,d,send,n}){
  return <div className="release-grid">
    <article className="stack">
      <div className="stack tight">
        <small>Decision {n+1} of 7 · AZ-400 {step.topic}</small>
        <h2 tabIndex={-1} className="release-focus">{step.title}</h2>
        <p>{step.brief}</p>
      </div>
      <Evidence step={step}/>
    </article>
    <section className="release-choices stack panel">
      <h3 id="recommendation">{step.question}</h3>
      <div className="stack tight" role="group" aria-labelledby="recommendation">
        {step.options.map((x,i)=><button key={x.id} className="pick" aria-pressed={x.id===d.pending}
          onClick={()=>send('pick',{id:x.id})}>
          <span className="alpha">{'ABC'[i]}</span>
          <Option item={x}/>
        </button>)}
      </div>
      <div className="stack tight">
        <Button disabled={!d.pending} onClick={()=>send('commit',{id:d.pending})}>Send for review <ArrowRight size={18}/></Button>
        <small>Each decision is final for this run. A second reviewer corrects unsafe choices before anything changes.</small>
      </div>
    </section>
  </div>
}
export function Explanation({entry,detail=false}){
  const {step,right,pick,feedback,source,rule}=entry
  const find=id=>step.options.find(x=>x.id===id)
  return <div className="stack">
    <Note type={right?'good':'hint'} title={right?'Your recommendation was approved':'The reviewer corrected this decision'}>
      {feedback}
    </Note>
    <div className="stack tight">
      <small>{right?'Your recommendation':'You recommended'}</small>
      <Option item={find(pick)}/>
      {!right&&<><small>Applied after review</small><Option item={find(step.correct)}/></>}
    </div>
    <div className="stack tight">
      <strong className="row"><ShieldCheck size={18}/> Remember the rule</strong>
      <p>{rule}</p>
      <div><Source {...source}/></div>
    </div>
    {detail&&<details><summary>Inspect the evidence again</summary><Evidence step={step}/></details>}
  </div>
}
function Review({run,send}){
  const {history,board,complete}=run
  const entry=history.at(-1),n=history.length
  const prior=n>1?history.at(-2).board:simulate(run.mission.id).board
  const cost=board.delay-prior.delay
  return <div className="release-grid release-response">
    <article className="stack panel">
      <small>Decision {n} of 7 · Review</small>
      <h2 className="release-focus" tabIndex={-1}>{entry.step.title}</h2>
      <Explanation entry={entry}/>
      <div className="wrap">
        <Button className="release-continue" onClick={()=>send('continue')}>
          {complete?'See release outcome':'Next · '+run.step.title} <ArrowRight size={18}/>
        </Button>
        {cost>0&&<strong className="tag warm">+{cost} min of review</strong>}
      </div>
    </article>
    <aside className="stack">
      <h3>{entry.step.question}</h3>
      <p>{entry.step.brief}</p>
      <Evidence step={entry.step}/>
    </aside>
  </div>
}
function Trail({history}) {
  if(!history.length)return null
  return <details className="release-past panel">
    <summary>Review earlier decisions ({history.length})</summary>
    {history.map((entry,i)=><details key={entry.step.id}>
      <summary>{i+1}. {entry.step.title} · {entry.right?'Approved':'Corrected'} · {entry.board.clock} UTC</summary>
      <Explanation entry={entry} detail/>
    </details>)}
  </details>
}
export default function Release(){
  const {id,s,day,change}=useApp()
  const m=missionFor(id)
  if(!m)return <Empty title="We couldn’t find this release" to="#/labs/interactive" action="Choose a simulation"/>
  const d=releaseDraft(s,id)
  const run=simulate(id,d.picks)
  const summary=run.complete&&!d.feedback
  const first=!d.picks.length
  const step=run.history.length
  function send(type,props={}){
    const value=change(prev=>updateRelease(prev,id,{...props,seen:step,type},day))
    if(value===s||!['commit','continue','reset'].includes(type))return
    requestAnimationFrame(()=>{
      document.querySelector('.release-focus')?.focus({preventScroll:true})
      document.querySelector('.release-board')?.scrollIntoView({block:'start'})
    })
  }
  return <>
    <Crumb href="#/labs/interactive" parent="Simulations" end={<div className="wrap">
      <LookupButton topic={run.step?.topic||m.topic}/><Time value={m.time}/></div>}>Release exercise</Crumb>
    <div className="stack loose release-workspace" key={id}>
      <div className="stack tight">
        <h1>{m.title}</h1>
        {first?<p>{m.brief}</p>:<details><summary>Release brief</summary><p>{m.brief}</p><p>{m.goal}</p></details>}
      </div>
      <ReleaseBoard run={run} review={d.feedback}/>
      {summary?<Debrief d={d} run={run} send={send} Explanation={Explanation}/>:
        d.feedback?<Review run={run} send={send}/>:<Decision step={run.step} d={d} send={send} n={step}/>}
      {!summary&&<Trail history={d.feedback?run.history.slice(0,-1):run.history}/>}
      <small>Fictional booking service. The clock moves with the decisions, so you can pause at any point. Review work can happen during a scheduled wait.</small>
    </div>
  </>
}
