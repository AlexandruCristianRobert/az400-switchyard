import React,{useState} from 'react'
import {Activity,ArrowRight,ArrowLeftRight,Check,ChevronRight,ClipboardCheck,Database,ExternalLink,FlaskConical,Globe2,LockKeyhole,Pin,PinOff,Repeat2,RotateCcw,ShieldCheck,Signal,Ticket,UsersRound} from 'lucide-react'
import {Crumb,Time,Button,Note,Meter,Segments,Sources,Snippet,Next,RuleNote,useApp,jump,Inline} from '../base/ui'
import {slotBrief,slotNotes,slotSources,slotSteps,slotDraft,slotView,firstPass,newSandbox,stepSandbox,sandboxView} from './model.mjs'
import {updateSlot} from './progress.mjs'
import './slot.css'

const settings=[['db','TICKET_DB'],['flag','FARE_MODE'],['identity','Identity']]
function SettingsTable({board:b,was}) {
  return <table className="slot-settings">
    <caption className="slot-caption">Effective values in each slot</caption>
    <thead><tr><th scope="col">Setting</th><th scope="col">Production</th><th scope="col">Staging</th></tr></thead>
    <tbody>{settings.map(([key,title])=>{
      const sticky=key==='identity'||b.sticky[key]
      const change=!!was&&b.sticky[key]!==was.sticky[key]
      return <tr key={key}>
        <th scope="row"><span className="setting-name">{title}</span>
          <small className={change?'slot-changed':''}>{sticky?<Pin size={12}/>:<ArrowLeftRight size={13}/>}{key==='identity'?'Assigned':sticky?'Sticky':'Travels'}</small>
        </th>
        {['production','staging'].map(kind=>{
          const changed=was&&was[kind][key]!==b[kind][key]
          return <td key={kind}>
            <span className={changed?'slot-changed':''}>{b[kind][key]}</span>
            {changed&&<small>was {was[kind][key]}</small>}
          </td>
        })}
      </tr>
    })}</tbody>
  </table>
}
function Topology({board:b,was}) {
  return <div className="slot-topology">
    <div className="slot-traffic">
      <div className="row"><UsersRound size={17}/>Passengers</div>
      <div className="row"><LockKeyhole size={15}/>Testers</div>
    </div>
    <svg viewBox="0 0 400 48" preserveAspectRatio="none" className="slot-routes" aria-hidden="true">
      <path d="M98 0V10Q98 18 105 18H130Q138 18 138 26V43"/>
      <path className="flow" d="M98 0V10Q98 18 105 18H130Q138 18 138 26V43"/>
      <path d="M302 0V10Q302 18 295 18H270Q262 18 262 26V43"/>
      <path className="probe" d="M302 0V10Q302 18 295 18H270Q262 18 262 26V43"/>
      <path className="end" d="M132 38L138 45L144 38 M256 38L262 45L268 38"/>
    </svg>
    <div className="slot-hosts">
      {['production','staging'].map((which,i)=>{
        const slot=b[which],old=was?.[which]
        return <div className={'slot-server '+which} key={which}>
          <div className="split"><span>{i?'Staging':'Production'}</span>{i?<FlaskConical size={18}/>:<Globe2 size={18}/>}</div>
          <div className="row"><strong key={slot.build}>{slot.build}</strong>
            {old&&old.build!==slot.build?<small>was {old.build}</small>:null}</div>
          <small>{slot.traffic} live traffic</small>
        </div>
      })}
    </div>
    {b.preview&&<div className="slot-pause">Preview paused · Check staging before you switch traffic</div>}
  </div>
}
function Board({board:b,was}) {
  return <section className="slot-board">
    <div className="slot-console">
      <div className="split wrap"><strong className="row"><Activity size={19}/>Booking service</strong><span>{b.phase}</span></div>
      <Topology board={b} was={was}/>
    </div>
    <div className="slot-sheet stack">
      <p className="slot-event" role="status">{b.event}</p>
      <SettingsTable board={b} was={was}/>
      <div className={'slot-reading '+b.signal.status}>
        <h2 className="minor-title">{b.signal.title}</h2>
        <dl>{b.signal.rows.map(([label,value])=><div key={label} className="split"><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      </div>
      {b.command&&<details><summary>Inspect the Azure CLI command</summary>
        <Snippet text={b.command} label="Illustration only"/></details>}
    </div>
  </section>
}

function Decision({step,d,send}) {
  const {right,feedback,after,board}=slotView(d)
  const [before,compare]=useState(false)
  const check=()=>{
    send('check')
    jump('.slot-feedback')
  }
  function move() {
    send(right?'next':'retry')
    requestAnimationFrame(()=>{
      const title=document.querySelector('.slot-workspace')
      title?.focus({preventScroll:true})
      title?.scrollIntoView({block:'start'})
    })
  }
  return <div className="slot-grid">
    <div className="stack slot-monitor">
      <Board board={after&&!before?after:board} was={after&&!before?board:null}/>
      {after&&<Segments label="Inspect the change" value={before?'before':'after'} onChange={x=>compare(x==='before')}
        options={[['before','Before the decision'],['after','After the decision']]}/>}
    </div>
    <div className="panel stack slot-prompts">
      <div className="split wrap"><small>Decision {d.index+1} of {slotSteps.length}</small><small>{firstPass(d)} right on first try</small></div>
      <Meter label="Release decisions" total={slotSteps.length} value={d.index+Number(right)}/>
      <div className="stack tight">
        <h2>{step.title}</h2>
        <p><Inline>{step.note}</Inline></p>
      </div>
      {step.fields.map(({prompt,choices,correct},field)=><fieldset key={field} disabled={d.checked}>
        <legend>{prompt}</legend>
        {choices.map((choice,j)=>{
          const picked=d.answers[field]===j
          return <label key={j} className={'slot-choice'+(picked?' picked':'')+(picked&&d.checked?(correct===j?' valid':' missed'):'')}>
            <input name={'prediction-'+field} type="radio" checked={picked} onChange={()=>send('select',{field,value:j})}/>
            <span><Inline>{choice}</Inline></span>
            {picked&&d.checked&&(correct===j?<Check size={18} aria-label="Correct"/>:<Repeat2 size={18} aria-label="Try again"/>)}
          </label>
        })}
      </fieldset>)}
      {!d.checked?<Button onClick={check} disabled={d.answers.includes(null)}>Check both decisions <ArrowRight size={18}/></Button>:
        <div className="stack slot-feedback" tabIndex={-1}>
          <Note title={right?'Both decisions are right':'Check the highlighted prediction'} type={right?'good':'hint'}><Inline>{feedback}</Inline></Note>
          {after&&<div className="slot-summary">
            <strong>{after.phase}</strong><p>{after.event}</p>
            <button type="button" className="link" onClick={()=>jump('.slot-workspace')}>Compare before and after <ArrowLeftRight size={17}/></button>
          </div>}
          <Button onClick={move}>{right?step.advance:'Try this pair again'} <ArrowRight size={18}/></Button>
        </div>}
    </div>
  </div>
}

function Experiment({box,set}) {
  const {board,controls,log,warning,goals=[]}=sandboxView(box)
  const act=key=>set(prev=>stepSandbox(prev,key))
  const goal=goals.find(x=>!x.done)
  return <div className="slot-grid">
    <div className="slot-monitor"><Board board={board}/></div>
    <section className="panel stack slot-controls">
      <div className="stack tight"><h2>Try a different release</h2>
        <p>Change which settings stay with each slot. Predict the production values before you swap.</p>
      </div>
      {goal?<div className="slot-goal" key={goal.id}>
        <small>Experiment {goals.filter(x=>x.done).length+1} of {goals.length}</small>
        <h3>{goal.title}</h3><p>{goal.task}</p>
        <details><summary>Get a hint</summary><p>{goal.hint}</p></details>
      </div>:goals.length>0&&<Note type="good" title="All experiments complete">You can keep exploring or reset the sandbox.</Note>}
      <fieldset className="stack tight">
        <legend>Deployment slot settings</legend>
        {controls.slice(0,2).map(c=><label key={c.key} className="slot-switch">
          <input type="checkbox" checked={c.pressed} disabled={c.disabled} onChange={()=>act(c.key)}/>{c.title}
        </label>)}
        {board.preview&&<small>Finish or cancel the preview to edit these settings.</small>}
      </fieldset>
      <div className="slot-actions">
        {controls.slice(2).map(c=><Button variant={c.key==='swap'?'primary':'secondary'} key={c.key} disabled={c.disabled} onClick={()=>act(c.key)}>
          {c.key==='restart'&&<RotateCcw size={16}/>}{c.title}</Button>)}
      </div>
      <div className="slot-receipts">
        <Ticket size={21}/><span>Live receipts <strong>{board.receipts.live}</strong></span><span>Test receipts <strong>{board.receipts.test}</strong></span>
      </div>
      <div role="status" className="stack tight">
        <p>{log[0]}</p>{warning&&<Note type="hint">{warning}</Note>}
      </div>
      {log.length>1&&<details><summary>Recent actions</summary><ol reversed>{log.map((x,i)=><li key={i}>{x}</li>)}</ol></details>}
      <small>This sandbox resets when you leave. It never changes your guided result.</small>
    </section>
  </div>
}

export default function Slot() {
  const {s,change,id}=useApp()
  const [mode,choose]=useState(id==='experiment'?'experiment':'guided')
  const [box,set]=useState(newSandbox)
  const d=slotDraft(s.drafts.slot)
  const step=slotSteps[d.index]
  const send=(type,props={})=>change(prev=>updateSlot(prev,{type,...props,index:d.index}))
  return <div className="stack slot-page">
    <Crumb parent="Simulations" href="#/labs/interactive" end={<Time value={15}/>}>3.5 · Deployment strategies</Crumb>
    <div className="split wrap">
      <h1>Swap the booking service</h1>
      <Segments label="Slot studio" value={mode} onChange={choose} options={[[ 'guided','Guided release'],['experiment','Sandbox']]}/>
    </div>
    <div className="slot-brief">
      <p>{slotBrief}</p>
      <details><summary>Assumptions and limits</summary>{slotNotes.map(text=><p key={text}>{text}</p>)}</details>
    </div>
    <div className="slot-workspace" tabIndex={-1}>
      {mode==='experiment'?<Experiment box={box} set={set}/>:step?
        <Decision key={step.id} step={step} d={d} send={send}/>:
        <div className="stack loose">
          <div className="slot-grid">
            <Board board={slotView(d).board}/>
            <section className="panel stack">
              <small>Guided release complete</small>
              <h2>{firstPass(d)} of {slotSteps.length} right on the first try</h2>
              <p>You stopped an unsafe release, checked a repaired build and chose a recovery strategy. A slot swap can restore working code. Database effects can remain.</p>
              <details><summary>Review the eight decisions</summary>
                {slotSteps.map((x,i)=><div className="slot-recap" key={x.id}>
                  <strong>{i+1}. {x.title}</strong><small>{d.log[i].correct?'First try':'After a retry'}</small>
                  <p>{x.explain}</p>
                </div>)}
              </details>
              <RuleNote id="slot" prompt="When would a swap back be unsafe?"/>
              <div className="wrap">
                <Button variant="secondary" onClick={()=>choose('experiment')}>Try the sandbox</Button>
                <button className="link" onClick={()=>send('reset')}><Repeat2 size={16}/>Run it again</button>
              </div>
            </section>
          </div>
          <Next current="slot"/>
        </div>}
    </div>
    <Sources list={slotSources}/>
  </div>
}
