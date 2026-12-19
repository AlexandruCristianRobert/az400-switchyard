import React,{useEffect,useLayoutEffect,useRef,useState} from 'react'
import {Check,SkipForward,ArrowLeftRight,X} from 'lucide-react'
import {network} from './layout.mjs'
import {simulate} from './engine.mjs'

const status={succeeded:'Succeeded',failed:'Failed',skipped:'Skipped'}
const icon={succeeded:Check,failed:X,skipped:SkipForward}
const find=(jobs,id)=>jobs.find(j=>j.id===id)

function Connections({layout,selected,run}){
  const paths=layout.edges.map(e=>{
    const active=e.from===selected||e.to===selected
    const blocked=find(run.jobs,e.from).status!=='succeeded'
    return {...e,key:e.from+'-'+e.to,active,
      style:blocked?'blocked':active?'chosen':'normal'}
  }).sort((a,b)=>Number(a.active)-Number(b.active))
  return <svg width={layout.width} height={layout.height} className="network-wire" aria-hidden="true">
    <defs>
      {['normal','chosen','blocked'].map(style=><marker key={style} id={'wire-'+style} markerWidth="7" markerHeight="7"
        refX="5" refY="3.5" orient="auto" markerUnits="userSpaceOnUse">
        <path className={'wire-head '+style} d="M0 0 L6 3.5 L0 7Z"/>
      </marker>)}
    </defs>
    {paths.map(e=><path key={e.key} className={'wire-path '+e.style} d={e.path} markerEnd={'url(#wire-'+e.style+')'}/>)}
  </svg>
}

export function JobGraph({model,selected,run,choose,large}){
  const box=useRef(null)
  const [width,measure]=useState(720)
  useLayoutEffect(()=>{
    const node=box.current
    const size=()=>measure(Math.max(100,Math.floor(node.clientWidth)))
    size()
    if(!('ResizeObserver' in window))return
    const observer=new ResizeObserver(size)
    observer.observe(node)
    return ()=>observer.disconnect()
  },[])
  const layout=network(model.jobs,width,large)
  useEffect(()=>{
    if(!layout.scroll||!box.current)return
    const node=box.current
    const here=layout.boxes.find(b=>b.job.id===selected)
    if(!here)return
    if(here.x<node.scrollLeft+8||here.x+here.width>node.scrollLeft+node.clientWidth-8)
      node.scrollLeft=here.x+(here.width-node.clientWidth)/2
  },[selected,width,model.jobs])
  return <div>
    <div ref={box} className="network-window" role="group" aria-label="Job dependency diagram">
      <div className="network-plane" style={{width:layout.width,height:layout.height}}>
        <Connections layout={layout} selected={selected} run={run}/>
        {layout.boxes.map(({job,x,y,width,height})=>{
          const r=find(run.jobs,job.id)
          const Icon=icon[r.status]
          const waits=job.needs.length?'Wait for '+job.needs.join(' and '):'No dependencies'
          return <button key={job.id} aria-pressed={selected===job.id} type="button" className={'job-node '+r.status}
            style={{left:x,top:y,width,height}} aria-description={status[r.status]+'. '+waits+'. '+(job.always?'Runs on any result.':'Requires success.')}
            title={job.id+' · '+waits} onClick={()=>choose(job.id)}>
            <span className="node-top"><i><Icon size={13} aria-hidden="true"/></i>{job.always?'Always':model.minutes[job.id]+' min'}</span>
            <b>{job.id}</b>
            <span className="job-runtime">{r.status==='skipped'?'Skipped':r.start+'–'+r.end+' min'+(r.status==='failed'?' · Failed':'')}</span>
          </button>
        })}
      </div>
    </div>
    {layout.scroll&&<small className="pan-hint"><ArrowLeftRight size={15}/> Scroll sideways or select a job below.</small>}
  </div>
}

export function Timeline({run,selected,choose}){
  const percent=n=>100*n/Math.max(run.total,1)+'%'
  return <div className="job-gantt" role="group" aria-label="Simulated job timeline">
    <div aria-hidden="true" className="job-axis">
      <span>Job</span>
      <span className="split"><span>0</span><span>{run.total} min</span></span>
      <span>Run</span>
    </div>
    {run.jobs.map(j=><button type="button" key={j.id} className={'gantt-job '+j.status}
      aria-pressed={selected===j.id} onClick={()=>choose(j.id)}
      aria-description={status[j.status]+'. Ready at minute '+j.ready+'. Queued for '+(j.start-j.ready)+' minutes.'}>
      <strong>{j.id}</strong>
      <span className="gantt-span" aria-hidden="true">
        {j.start>j.ready&&<i className="queue" style={{left:percent(j.ready),width:percent(j.start-j.ready)}}/>}
        <i className="busy" style={{left:percent(j.start),width:percent(j.end-j.start)}}/>
      </span>
      <span>{j.status==='skipped'?'Skip':j.start+'–'+j.end}<small>{j.status==='failed'?'Failed':j.start>j.ready?'+'+(j.start-j.ready)+' wait':''}</small></span>
    </button>)}
    <small>Striped time means waiting for a slot. Solid time means running. A skipped job uses no slot.</small>
  </div>
}

export function Capacity({model}){
  const series=[1,2,3,4].map(slots=>simulate(model.jobs,{minutes:model.minutes,slots,fail:null}))
  const best=Math.min(...series.map(s=>s.total))
  const first=series.findIndex(s=>s.total===best)+1
  const peak=Math.max(...series.map(s=>s.total))
  return <details className="capacity-preview">
    <summary>Compare parallel capacity</summary>
    <div className="stack tight">
      <small>Healthy runs with the same jobs and durations. Runner startup and billing units are excluded.</small>
      {series.map((run,i)=><div className="capacity-time" key={i}>
        <span>{i+1} {i?'slots':'slot'}</span>
        <span><i style={{width:100*run.total/peak+'%'}}/></span>
        <b>{run.total} min</b>
      </div>)}
      <p>The fastest of these runs takes {best} minutes. It needs at least {first} {first===1?'slot':'slots'} in this model.</p>
    </div>
  </details>
}
