import React,{useState} from 'react'
import {CalendarDays,ChevronDown,Check,Sun} from 'lucide-react'
import {useApp,go,Dialog,Button,Source} from '../base/ui'
import {budget,choices,duration,formatDay,lastGoal} from '../core/dates.mjs'
import {changeDateBudget,replan} from '../core/state.mjs'
import {official} from '../core/route.mjs'
import {forecast} from '../core/forecast.mjs'
import './plan-editor.css'

function Preview({model}){
  const {calendar,available,rests,study,combined,papers,final}=model
  if(!model.days.length)return <p className="calendar-summary">The exam date is reserved for checking appointment details.</p>
  return <section className="calendar-summary stack tight" aria-live="polite" aria-label="Schedule preview">
    <strong><CalendarDays size={16}/> Schedule preview</strong>
    <div>{study.length} study {study.length===1?'day':'days'} · {rests} {rests===1?'day':'days'} off</div>
    {!!study.length&&<small>Up to {duration(available)} including breaks</small>}
    {study.length===0?<p>There are no study days left in this plan. Select a day again to make it available.</p>:<>
      {papers.map(p=><div key={p.date} className="split wrap">
        <span>{p.full?p.name:'Short practice'}</span><b>{formatDay(p.date)}</b>
      </div>)}
      {!!final&&<div className="split wrap"><span>Light review</span><b>{formatDay(final)}</b></div>}
      {papers.some(p=>!p.full)&&<small>A full rehearsal needs 80 minutes. Use Adjust time on that day to allow more.</small>}
      {papers.some(p=>p.full&&p.minutes<120)&&<small>Allow about 2 hours for the 80-minute paper and a review. You can finish reviewing later.</small>}
      {combined>0&&<small>{combined===1?'One session combines':combined+' sessions combine'} topics to fit the time left. Extra activities remain optional.</small>}
      {calendar.today.id==='rest'&&<small>Next study day · {formatDay(study[0].date,true)}</small>}
    </>}
  </section>
}

function RestPicker({model,toggle}){
  return <details className="day-off-picker">
    <summary><Sun size={16}/> Days off ({model.rests}) <ChevronDown size={16}/></summary>
    <div className="stack tight">
      <small>Select a date to keep it free. Select it again to study that day.</small>
      <div className="day-off-grid" role="group" aria-label="Choose days off">
        {model.days.map(d=>{
          const off=d.id==='rest'
          return <button type="button" aria-pressed={off}
            key={d.date} onClick={()=>toggle(d.date)}>
            <small>{formatDay(d.date,true).slice(0,3)}</small>
            <b>{formatDay(d.date)}</b><i className="sr-only"> {d.date.slice(0,4)}</i>
            <span>{off?<><Check size={12}/> Off</>:''}</span>
          </button>
        })}
      </div>
    </div>
  </details>
}
export default function PlanEditor({close,date}) {
  const {s,change,day,calendar}=useApp()
  const original=s.profile
  const light=!!date&&calendar.days.some(d=>d.date===date&&d.id==='final')
  const options=light?choices.filter(n=>n<=45||n===original.minutes||n===budget(original,date)):choices
  const [goal,choose]=useState(original.goal)
  const [minutes,time]=useState(date?budget(original,date)||original.minutes:original.minutes)
  const [priority,focus]=useState(original.priority)
  const [off,apply]=useState({})
  const [error,warn]=useState('')
  function updates(p){
    if(date)return {overrides:changeDateBudget(p,date,minutes)}
    const overrides={...p.overrides}
    for(const [d,rest] of Object.entries(off)){
      if(d<day||goal&&d>=goal)continue
      if(rest)overrides[d]=0
      else if(overrides[d]===0)delete overrides[d]
    }
    return {minutes,priority,goal,overrides}
  }
  let model,message=''
  try {model=forecast(s,updates(original),day)}
  catch(e){message=e.message}
  const option=<label>{date?'Time on '+formatDay(date,true):'Usual study time per day'}
    <select value={minutes} onChange={e=>time(Number(e.target.value))}>
      {date&&<option value={0}>Day off</option>}
      {options.map(n=><option key={n} value={n}>{duration(n)}{n===original.minutes&&date?' (usual)':''}</option>)}
    </select></label>
  function save(e) {
    e.preventDefault()
    if(!model)return
    try {
      change(prev=>replan(prev,updates(prev.profile),day))
      close()
      if(!date&&goal!==original.goal&&location.hash.startsWith('#/day/')) go('route')
    } catch (e) {warn(e.message)}
  }
  return <Dialog title={date?'Change one day':'Your study plan'} close={close} wide={!date}>
    <form className="stack plan-editor" onSubmit={save}>
      {date?<>{option}
        {minutes===0?<p>No study will be scheduled on {formatDay(date)}. Your progress stays saved.</p>:light?
          <p>Light review takes up to 45 minutes, even when your usual study time is longer.</p>:
          <p>Extra activities stay in the optional list. Your usual study time is {duration(original.minutes)}.</p>}
        {model&&<Preview model={model}/>}
      </>:<>
        <div className="plan-fields">
          <div className="stack">
            <label>Target exam date
              <input type="date" min={day} max={lastGoal} value={goal} onChange={e=>choose(e.target.value)}/>
            </label>
            {goal&&<button type="button" className="link" onClick={()=>choose('')}>Study without a date</button>}
            {option}
            <label>Topic order<select value={priority} onChange={e=>focus(e.target.value)}>
              <option value="pipelines">Pipelines, YAML and deployments first</option>
              <option value="balanced">Alternate exam domains</option>
            </select></label>
          </div>
          <div className="stack tight">
            {model&&<Preview model={model}/>}
            <small>{goal?'A new date or topic order keeps earlier days and today’s session if you’ve started it.':'Without a date, the 12-day route repeats.'} Your results and saved work stay here.</small>
          </div>
        </div>
        {model?.days.length>0&&<RestPicker model={model} toggle={d=>apply({...off,[d]:budget(model.profile,d)!==0})}/>}
        <small>AZ-400 retires on 1 February 2027. This sets a study target only. <Source url={official.exam}>Exam details</Source></small>
      </>}
      {(error||message)&&<p role="alert">{error||message}</p>}
      <div className="row wrap"><Button type="submit" disabled={!model}>{date?'Update day':'Save plan'}</Button><Button type="button" variant="plain" onClick={close}>Cancel</Button></div>
    </form>
  </Dialog>
}
