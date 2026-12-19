import React,{useState} from 'react'
import {CalendarPlus,Download} from 'lucide-react'
import {Button,Dialog,Note} from '../base/ui'
import {duration,formatDay} from '../core/dates.mjs'
import {calendarEvents,asCalendar} from '../core/ical.mjs'

export default function ExportPlan({rows}) {
  const [open,show]=useState(false)
  const [time,start]=useState('18:30')
  const [alert,notify]=useState(false)
  const [error,warn]=useState('')
  const [downloaded,saved]=useState(false)
  const events=calendarEvents(rows,{time})
  function download() {
    try {
      const file=asCalendar(calendarEvents(rows,{time}),{href:location.href,alert})
      const link=document.createElement('a')
      link.href=URL.createObjectURL(new Blob([file],{type:'text/calendar;charset=utf-8'}))
      link.download='Switchyard-study-plan.ics'
      document.body.appendChild(link)
      link.click()
      link.remove()
      setTimeout(()=>URL.revokeObjectURL(link.href),3000)
      saved(true)
      warn('')
    } catch(e){warn(e.message)}
  }
  return <>
    <Button variant="secondary" onClick={()=>{show(true);saved(false);warn('')}}><CalendarPlus size={17}/>Export calendar</Button>
    {open&&<Dialog title="Add study time to a calendar" close={()=>show(false)}>
      <p>Download an .ics file and open it in your calendar. Each session links to that day’s plan. Your exam appointment is separate.</p>
      <label>Start time, local to you<input data-start="" type="time" required value={time} onChange={e=>{start(e.target.value);saved(false)}}/></label>
      <label className="calendar-alarm"><input type="checkbox" checked={alert} onChange={e=>{notify(e.target.checked);saved(false)}}/>Include a 10-minute reminder where supported</label>
      {events.length?<details className="calendar-preview">
        <summary>{events.length} {events.length===1?'session':'sessions'} · {duration(events.reduce((n,x)=>n+x.length,0))} reserved</summary>
        {events.map(e=><div className="list-item" key={e.date}><span><small>{formatDay(e.date,true)} · {time}</small>{e.title.slice(9)}</span><b>{duration(e.length)}</b></div>)}
      </details>:<Note type="hint">No unfinished sessions start in the future at this time. Try a later start or check your dates.</Note>}
      <small>Future sessions reserve your study time so new reviews fit. Today and partly finished days use the estimated time left. Later changes won’t move imported events.</small>
      {error&&<p role="alert">{error}</p>}
      {downloaded&&<Note type="good" role="status">Calendar file prepared. Open it in your calendar and check the dates before importing.</Note>}
      <div className="wrap">
        <Button onClick={download} disabled={!events.length}><Download size={17}/>Download .ics</Button>
        <Button variant="plain" onClick={()=>show(false)}>{downloaded?'Done':'Cancel'}</Button>
      </div>
    </Dialog>}
  </>
}
