import React,{useState} from 'react'
import {ArrowRight,ArrowUpRight,RotateCcw,ArrowDown,Undo2,ArrowRightLeft,Activity,Ticket,Check,Pause,Shuffle,Gauge,Glasses,ArrowUp,ChartLine,FlaskConical} from 'lucide-react'
import {useApp,Note,Button,Segments,Snippet,Crumb,Time,LookupButton,Next,Sources,RuleNote,Meter,jump} from '../base/ui'
import {policies,decisions,newCanary,updateCanary,canaryWindows,evaluate,blend,firstPass,canarySources,targets} from './canary.mjs'
import './sim.css'
import './rollout.css'

const human=n=>n.toLocaleString('en-GB')
const pct=(n,d=2)=>Number(n.toFixed(d))+'%'
const signed=(n,suffix)=>(n>0?'+':'')+Number(n.toFixed(2))+suffix
function Allocation({percent,version=42}) {
  return <div className="traffic-box">
    <div className="split wrap"><span>Stable · v41 <b>{100-percent}%</b></span><span>Candidate · v{version} <b>{percent}%</b></span></div>
    <div className="traffic-track" aria-hidden="true">
      <div style={{width:100-percent+'%'}}/>
      <div style={{width:percent+'%'}}/>
    </div>
  </div>
}

function Instruments({w,help}) {
  const {b,c,p95,combined,errorGap}=evaluate(w)
  const rows=[
    ['Requests',human(b.total),human(c.total)],
    ['Failures',human(b.errors),human(c.errors)],
    ['Error rate',pct(b.rate,3),pct(c.rate,3)],
    ['p95 latency',b.latency+' ms',c.latency+' ms']
  ]
  return <article className="panel stack instruments">
    <div className="split"><h2>Booking API</h2><span className="tag neutral"><Activity size={15}/>10 min window</span></div>
    <Allocation percent={w.percent} version={w.version}/>
    <table className="telemetry"><caption className="sr-only">Stable and candidate performance</caption>
      <thead><tr><th scope="col">Metric</th><th scope="col">Stable</th><th scope="col">Candidate</th></tr></thead>
      <tbody>{rows.map(([name,one,two])=><tr key={name}><th scope="row">{name}</th><td>{one}</td><td>{two}</td></tr>)}</tbody>
    </table>
    <div className="combined split"><span>Combined errors</span><strong>{pct(combined,3)}</strong></div>
    <details open={help||undefined}>
      <summary>Show the calculations</summary>
      <div className="stack tight">
        <p>Compare the groups in the same window. Distinguish an absolute difference in rates from a relative change in time.</p>
        <div className="math-line">Error gap = {pct(c.rate,3)} − {pct(b.rate,3)}
          <strong>{signed(errorGap,' percentage points')}</strong></div>
        <div className="math-line">p95 change = ({c.latency} − {b.latency}) ÷ {b.latency} × 100
          <strong>{signed(p95,'%')}</strong></div>
        <small>p95 is the latency at or below which 95% of observed requests finish. It describes the slower end of this window.</small>
      </div>
    </details>
  </article>
}
function Policy(){
  return <details className="policy" open>
    <summary>Release policy for this exercise</summary>
    <small>Use the first matching rule. These thresholds are fictional.</small>
    <ol>{policies.map(x=><li key={x.key}>{x.rule}</li>)}</ol>
    <small>Traffic steps · 5% → 25% → 50% → 100%. A rollback resets the candidate share to zero. A replacement starts at 5%.</small>
  </details>
}
function Experiment(){
  const [percent,allocate]=useState(5)
  const [rate,set]=useState(4)
  const total=blend(percent,.5,rate)
  return <div className="wide-narrow">
    <section className="panel stack loose">
      <div className="stack tight"><h2>Can a bad release look healthy?</h2>
        <p>Stable errors are 0.5%. The candidate has a separate error rate. A dashboard alerts when the combined rate exceeds 1%. Move the sliders to find what the dashboard misses.</p></div>
      <Allocation percent={percent}/>
      <label>Candidate traffic · {percent}%
        <input type="range" min="0" max="100" step="1" value={percent} onChange={e=>allocate(+e.target.value)}/>
      </label>
      <label>Candidate error rate · {pct(rate)}
        <input type="range" min="0" max="10" step=".1" value={rate} onChange={e=>set(+e.target.value)}/>
      </label>
      <div className="rate-bars">
        {[['Stable',.5],['Candidate',rate],['Combined',total]].map(([name,value])=>
          <div className="rate-bar" key={name}>
            <span>{name}</span><div><i style={{width:value*10+'%'}}/></div><b>{pct(value,3)}</b>
          </div>)}
        <small>All three bars use a 0–10% scale. The vertical line marks the 1% alert threshold.</small>
      </div>
      <Button variant="secondary" onClick={()=>{allocate(5);set(4)}}>Restore the example</Button>
    </section>
    <aside className="stack">
      <section className="panel stack">
        <div><small>Combined error rate</small><h2 className="large-reading">{pct(total,3)}</h2></div>
        <p role="status">{total>1?'Combined alert firing.':'Combined alert silent.'} {percent===0?'The candidate has no exposure.':
          rate>1&&total<=1?'The dashboard hides the candidate regression.':rate>1?'The candidate exceeds the regression limit.':'The error gap is within the exercise limit.'}</p>
        <div className="math-line">({100-percent}% × 0.5%) + ({percent}% × {pct(rate)})</div>
      </section>
      <Note title="Keep a separate signal">Always compare a canary with a relevant control. At a small traffic share, serious problems can disappear into the overall rate.</Note>
    </aside>
  </div>
}

function Windows({d,fire}) {
  const w=canaryWindows[d.index]
  const observed=evaluate(w)
  const right=d.reason===observed.reason&&d.action===observed.action
  const forward=targets[targets.indexOf(w.percent)+1]
  const reason=policies.find(x=>x.key===observed.reason)
  const action=decisions.find(x=>x.key===observed.action)
  const icons=[Pause,ArrowUpRight,Undo2]
  return <>
    <div className="rollout-now stack tight" tabIndex={-1}>
      <div className="trace-count row"><small>Window {d.index+1} of {canaryWindows.length}</small>
        <Meter label="Release decisions" value={d.index} total={canaryWindows.length}/></div>
      <h2>Version {w.version} at {w.percent}%</h2>
      <p>{w.note}</p>
      <div className="canary-brief">
        <strong>For this release, check in order</strong>
        <ol>
          <li><b>Hold</b> if either group has fewer than 500 requests or baseline errors exceed 1%.</li>
          <li><b>Roll back</b> if candidate errors exceed baseline by more than 0.5 percentage points, or p95 is more than 20% higher.</li>
          <li><b>Advance</b> when every check passes.</li>
        </ol>
      </div>
    </div>
    <div className="grid-2 canary-grid">
      <div className="stack">
        <Instruments w={w} help={d.tried}/>
        <Policy/>
      </div>
      <div className="panel stack decision-panel">
        <fieldset className="stack tight"><legend>What should happen next?</legend>
          {decisions.map(({key,title,help},i)=>{
            const Icon=icons[i]
            return <button key={key} className="pick" aria-pressed={d.action===key} disabled={d.tried} onClick={()=>fire('action',key)}>
              <Icon size={20}/><span><b>{key==='advance'?'Advance to '+forward+'%':title}</b><small>{help}</small></span>
            </button>
          })}
        </fieldset>
        <label>Which rule decides it?
          <select value={d.reason||''} disabled={d.tried} onChange={e=>fire('reason',e.target.value)}>
            <option value="" disabled>Choose a reason</option>
            {policies.map(x=><option key={x.key} value={x.key}>{x.title}</option>)}
          </select>
        </label>
        {!d.tried?<Button disabled={!d.action||!d.reason} onClick={()=>fire('check')}>Check decision</Button>:
          <div className="stack canary-feedback" tabIndex={-1}>
            <Note type={right?'good':'hint'} title={right?'Decision accepted':action.title+' · '+reason.title}>{w.explain}</Note>
            {right?<Button onClick={()=>fire('next')}>
              {d.index+1===canaryWindows.length?'Promote and review':observed.next===0?'Roll back and continue':'Next window'} <ArrowRight size={17}/></Button>:
              <Button variant="secondary" onClick={()=>fire('retry')}>Reconsider both choices <RotateCcw size={16}/></Button>}
          </div>}
      </div>
    </div>
  </>
}
function Debrief({d,fire}) {
  return <section className="stack rollout-now" tabIndex={-1}>
    <div className="wide-narrow">
      <div className="panel stack">
        <h2>Version 44 is live</h2>
        <Allocation percent={100} version={44}/>
        <p>{firstPass(d)} of {d.log.length} decisions and reasons were correct on the first attempt. Two earlier candidates were withdrawn. Look for regressions in the promoted version after rollout.</p>
        <div className="rollout-record">
          {d.log.map((rec,i)=>{
            const w=canaryWindows[i]
            const result=evaluate(w)
            return <details key={i}>
              <summary>v{w.version} · {w.percent}% → {result.next}% · {rec.correct?'First attempt':'Revisited'}</summary>
              <p>{w.explain}</p>
              {!rec.correct&&<p>Your first choice was {decisions.find(x=>x.key===rec.action).title.toLowerCase()} for “{policies.find(x=>x.key===rec.reason).title}”.</p>}
            </details>
          })}
        </div>
      </div>
      <aside className="panel stack">
        <h3>Why separate the cohorts?</h3>
        <p>When only 5% of traffic hits a candidate, even an eightfold increase in its error rate can leave a service-wide alert silent.</p>
        <RuleNote id="rollout"/>
        <Button variant="secondary" href="#/lab/ring">Try a YAML rollout <ArrowRight size={16}/></Button>
        <button className="link" onClick={()=>fire('reset')}><RotateCcw size={16}/>Replay the release</button>
      </aside>
    </div>
    <Next current="rollout"/>
  </section>
}

export default function Rollout() {
  const {s,change}=useApp()
  const [mode,pick]=useState('live')
  const d=s.drafts.rollout||newCanary()
  const fire=(type,value)=>{
    change(prev=>updateCanary(prev,{type,value}))
    if(type==='check') jump('.canary-feedback')
    if(['reset','retry','next'].includes(type)) jump('.rollout-now')
  }
  return <>
    <Crumb href="#/labs/interactive" parent="Simulations" end={<div className="wrap">
      <LookupButton topic="3.5"/><Time value={12}/></div>}>Deployment strategies</Crumb>
    <div className="simulation stack loose">
      <div className="split wrap">
        <h1>Control a canary release</h1>
        <Segments value={mode} label="Release mode" options={[['live','Release desk'],['try','Experiment']]} onChange={pick}/>
      </div>
      {mode==='try'?<Experiment/>:canaryWindows[d.index]?<Windows d={d} fire={fire}/>:<Debrief d={d} fire={fire}/>}
      <details>
        <summary>Where these numbers come from</summary>
        <p>This exercise uses simulated requests, exact weighted traffic and independent 10-minute windows. Real traffic depends on the routing layer. A percentage of instances does not guarantee a percentage of requests.</p>
        <p>The team has chosen these thresholds for the scenario. A production rollout also needs representative traffic, service objectives, rollback safety and monitoring over an appropriate observation period.</p>
      </details>
      <Sources list={canarySources}/>
    </div>
  </>
}
