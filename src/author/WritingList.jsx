import React from 'react'
import {ArrowRight,Check,ChevronRight,FileCode2,SquarePen} from 'lucide-react'
import {Button,Meter,Note,Time,useApp} from '../base/ui'
import {writingKey,writingDraft} from './draft.mjs'
import {workshops} from './menu.mjs'
import './writing.css'

const detail={
  pool:'Match a private agent’s operating system and capabilities.',
  'gh-join':'Wait for two jobs and pick a runner by its labels.',
  template:'Send a flag and a string into an Azure steps template.',
  'gh-call':'Use a workflow in another file as a job.',
  groups:'Mix a variable group with a local override.',
  upstream:'Link a source pipeline to its consumer.',
  download:'Select the artifact and filter its files.',
  environment:'Point a deployment job at a protected environment.',
  rolling:'Update virtual machines in small batches.',
  'gh-token':'Grant a job only the permissions it needs.'
}

function Launch({next}){
  const {s}=useApp()
  const key=writingKey(next.id),resume=s.drafts[key]&&(!s.done[key]||s.redo?.[key])
  return <section className="workbench-lead write-lead">
    <div className="stack">
      <h2>Write it from memory</h2>
      <p>Read a working example line by line. Complete a second file, then start with a blank editor and a new requirement.</p>
      <div className="wrap">
        <Button href={'#/'+key}>{resume?'Resume writing':s.done[key]?'Revisit a workshop':'Start writing'} <ArrowRight size={17}/></Button>
        <Time value={next.minutes}/>
      </div>
      <small>{resume?'Open file':'Suggested workshop'} · {next.title}</small>
    </div>
    <div className="write-illustration" aria-hidden="true">
      {['Read','Complete','Write'].map((name,i)=><div className="write-file" key={name}>
        <small><FileCode2 size={16}/> {name}</small>
        <div className="write-lines">
          {[0,1,1,2,2,2].map((level,line)=>
            <i key={line} className={line%3===0?'short':''}
              style={{marginLeft:(level*14)+'%',visibility:i===2||i===1&&line>2?'hidden':'visible'}}/>
          )}
          {i>0&&<b className={i===2?'new':''}/>}
        </div>
      </div>)}
    </div>
  </section>
}

export default function WritingList(){
  const {s}=useApp()
  const done=workshops.filter(x=>s.done[writingKey(x.id)])
  const next=workshops.find(x=>s.drafts[writingKey(x.id)]&&(!s.done[writingKey(x.id)]||s.redo?.[writingKey(x.id)]))||
    workshops.find(x=>!s.done[writingKey(x.id)])||workshops.find(x=>s.done[writingKey(x.id)]?.assisted)||workshops[0]
  return <div className="stack loose">
    <Launch next={next}/>
    <div className="split wrap">
      <h2>Writing workshops</h2>
      <div className="lab-count row">
        <small>{done.length} of {workshops.length} completed</small>
        <Meter value={done.length} total={workshops.length} label="Writing workshops completed"/>
      </div>
    </div>
    <div className="lab-list">
      {workshops.map(x=>{
        const key=writingKey(x.id)
        const record=s.done[key]
        const d=writingDraft(s,x.id)
        const finished=record&&!s.redo?.[key]
        return <a className="lab-item" href={'#/'+key} key={key}>
          <div className="row start">
            <span className={'lab-icon'+(finished?' finished':'')}>{finished?<Check size={19}/>:<SquarePen size={19}/>}</span>
            <div className="stack tight">
              <small>{x.platform} · {x.topic}</small>
              <h3>{x.title}</h3>
            </div>
          </div>
          <p>{detail[x.id]}</p>
          <div className="split">
            {finished?<span className={'tag'+(record.assisted?' warm':'')}>{record.assisted?'With help':'From memory'}</span>:
              s.drafts[key]?<span className="tag sky">{d.step==='independent'?'Blank file':d.step==='guided'?'Guided file':'Continue'}</span>:
              <Time value={x.minutes}/>}
            <ChevronRight size={17}/>
          </div>
        </a>
      })}
    </div>
    <Note>Write only the requested section. The checker reads the YAML structure and flags a specific issue to fix. It never runs your pipeline.</Note>
  </div>
}
