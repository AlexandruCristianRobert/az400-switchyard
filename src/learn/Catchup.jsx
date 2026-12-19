import React,{useState} from 'react'
import {ArrowRight,Target,SquareCode,ListChecks} from 'lucide-react'
import {Segments,Time,useApp} from '../base/ui'
import {pinDetail} from '../core/refresh.mjs'
import {catchup,catchupTitle,windows} from './catchup.mjs'

export default function Catchup({results}) {
  const {s,calendar,start}=useApp()
  const [minutes,set]=useState(10)
  if(s.active)return <a className="catchup-action" href="#/session">
    <ListChecks size={20}/><span>Resume your open session<small>Finish it to get a short catch-up set for these tasks.</small></span><ArrowRight size={17}/>
  </a>
  const {chosen,exercise,time}=catchup(s,calendar,results.map(x=>x.item.id),minutes)
  const n=chosen.length
  const topics=new Set(chosen.map(row=>row.topic)).size
  function begin(){
    start({ordered:chosen.map(row=>row.id),title:catchupTitle})
  }
  return <section className="catchup panel stack" aria-labelledby="catchup-title">
    <div className="split wrap">
      <div>
        <h2 className="row" id="catchup-title"><Target size={21}/>{catchupTitle}</h2>
        <small>Choose one activity from the tasks shown. Times are estimates.</small>
      </div>
      <Segments label="Time for catch-up" value={minutes} onChange={set} options={windows.map(n=>[n,n+' min'])}/>
    </div>
    <div className="catchup-options" aria-live="polite">
      {n>0&&<button className="catchup-action" onClick={begin}>
        <ListChecks size={20}/>
        <span>Try {n} unseen question{n===1?'':'s'}
          <small>{n===1?pinDetail(chosen[0].task).title:'One per task across '+topics+' topic'+(topics===1?'':'s')}</small>
        </span><Time value={time}/><ArrowRight size={17}/>
      </button>}
      {exercise&&<a className="catchup-action" href={exercise.item.url}>
        <SquareCode size={20}/>
        <span>{exercise.item.title}
          <small>{exercise.resume?'Resume · ':''}{exercise.label} · {pinDetail(exercise.task).title}</small>
        </span><Time value={exercise.item.time}/><ArrowRight size={17}/>
      </a>}
      {!n&&!exercise&&<small>These tasks need more time or have questions set aside for today. Try a longer session or open a task below.</small>}
    </div>
  </section>
}
