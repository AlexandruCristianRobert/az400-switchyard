import React,{useState} from 'react'
import {Check,Plus,Trash2,TriangleAlert} from 'lucide-react'
import {Button,Segments,Snippet} from '../base/ui'
import {generate} from './model.mjs'

const phase={succeeded:'Succeeded',failed:'Failed',skipped:'Skipped'}
function AddJob({lesson,model,edit}){
  const [name,change]=useState('')
  if(model.jobs.length>=8)return <small>Eight jobs is the limit for this graph.</small>
  const remaining=Object.keys(lesson.add||{}).filter(k=>!model.jobs.some(j=>j.id===k))
  if(lesson.id==='create')return remaining.length?<div className="stack tight">
    <strong>Add a missing job</strong><div className="wrap">
      {remaining.map(key=><button type="button" key={key} className="dependency" onClick={()=>edit({type:'add',key})}>
        <Plus size={14}/>{key}
      </button>)}
    </div>
  </div>:null
  function save(e){
    e.preventDefault()
    if(edit({type:'add',key:name.trim()}))change('')
  }
  return <form className="new-job" onSubmit={save}>
    <label htmlFor="next-job-name">Add a job</label>
    <div className="row">
      <input id="next-job-name" value={name} onChange={e=>change(e.target.value)} maxLength={18} placeholder="Job name"/>
      <Button type="submit" variant="secondary" disabled={!name.trim()}><Plus size={16}/>Add</Button>
    </div>
    <small>Start with a letter. Use letters, digits or underscores.</small>
  </form>
}

function DependencyForm({model,job,edit}){
  const others=model.jobs.filter(j=>j!==job)
  return <>
    {others.length>0&&<fieldset className="design-deps stack tight">
      <legend>Wait for</legend>
      <div className="wrap">
        {others.map(dep=>{
          const active=job.needs.includes(dep.id)
          return <button type="button" key={dep.id} className="dependency" aria-pressed={active}
            onClick={()=>edit({type:'edge',key:job.id,dependency:dep.id})}>
            {active?<Check size={15}/>:<Plus size={15}/>}{dep.id}
          </button>
        })}
      </div>
      <small>{job.needs.length?'Select a checked job to remove its link.':'No dependencies. This job is ready immediately.'}</small>
    </fieldset>}
    <div className="stack tight">
      <strong>Run condition</strong>
      <Segments label="Run condition" options={[[false,'All passed'],[true,'Always']]} value={job.always}
        onChange={always=>edit({type:'condition',key:job.id,always})}/>
      <small>{job.always?'Wait for prerequisites to finish, even if they fail.':'Require successful prerequisites before starting.'}</small>
    </div>
  </>
}

export default function Inspector({lesson,model,run,selected,choose,edit,remove,message}){
  const job=model.jobs.find(j=>j.id===selected)
  const current=run.jobs.find(j=>j.id===selected)
  const custom=lesson.id==='free'
  const available=custom||!!lesson.add
  const locked=model.answer!==null
  const code=generate(model).split('\n')
  const azure=model.platform==='azure'
  const marker=azure?'- job: '+job.id:'  '+job.id+':'
  const position=code.findIndex(line=>line.trim()===marker.trim())
  const block=code.slice(position)
  const stop=block.findIndex((line,i)=>i>0&&(azure?line.trim().startsWith('- job:'):line.match(/^  \S+:/)))
  const snippet=block.slice(0,stop<0?undefined:stop).join('\n').trimEnd()
  return <aside className="designer-inspector panel stack" tabIndex={-1} aria-label="Job settings">
    <div>
      <label htmlFor="selected-job">Selected job</label>
      <select value={selected} id="selected-job" onChange={e=>choose(e.target.value)}>
        {model.jobs.map(j=><option value={j.id} key={j.id}>{j.id} · {model.minutes[j.id]} min</option>)}
      </select>
    </div>
    <div className={'design-outcome '+current.status} aria-live="polite">
      <div className="split wrap"><strong>{phase[current.status]}</strong>
        <b>{current.status==='skipped'?'Minute '+current.ready:current.start+'–'+current.end+' min'}</b>
      </div>
      <p>{current.reason}</p>
      {current.start>current.ready&&<small>Ready at minute {current.ready} · Started at minute {current.start}</small>}
    </div>
    {!locked&&<DependencyForm model={model} job={job} edit={edit}/>}
    {message&&<p className="graph-warning" role="alert"><TriangleAlert size={16}/> {message}</p>}
    {custom&&<label>Run time in minutes
      <select value={model.minutes[job.id]} onChange={e=>edit({type:'duration',minutes:+e.target.value,key:job.id})}>
        {Array.from({length:20},(_,i)=><option value={i+1} key={i}>{i+1}</option>)}
      </select>
    </label>}
    {available&&!locked&&<AddJob model={model} lesson={lesson} edit={edit}/>}
    {available&&!locked&&model.jobs.length>1&&(custom||Object.hasOwn(lesson.add,job.id))&&
      <button className="link remove-job" onClick={()=>remove(job.id)}><Trash2 size={15}/>Remove {job.id}</button>}
    {position>=0&&<Snippet className="current-job-yaml" text={snippet} label={azure?'Azure Pipelines · Job':'GitHub Actions · Job'}/>}
  </aside>
}
