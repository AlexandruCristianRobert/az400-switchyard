import React from 'react'
import {ArrowRight,BookOpen,Check,ChevronRight,Flag,Timer} from 'lucide-react'
import {Button,Meter,Source,useApp} from '../base/ui'
import {drills,experience,lookupResult,lookupURL,referenceSummary,elapsedLabel} from './library.mjs'
import './drills.css'

function Intro({stats}){
  const first=stats.resume
  const {s}=useApp()
  const resume=first&&lookupResult(s,first).draft
  const name=first?resume?'Resume drill':stats.tried?'Next drill':'Start first drill':''
  return <section className="lookup-banner">
    <div className="stack">
      <div className="stack tight">
        <small><Timer size={17}/> Reference drills · Optional</small>
        <h2>Know when to look it up</h2>
        <p>Answer from memory or check one detail. Try to decide in 90 seconds, then see which words would have led you to the right section.</p>
      </div>
      {first?<div className="wrap">
        <Button href={lookupURL(first.id)}>{name} <ArrowRight size={17}/></Button><small>{first.title}</small>
      </div>:<strong>You’ve finished all four rounds. Revisit a decision below to try it from memory.</strong>}
    </div>
    <div className="reference-progress stack tight">
      <div className="split"><strong>Your latest decisions</strong><b>{stats.tried} / {stats.total}</b></div>
      <Meter value={stats.tried} total={stats.total} label="Reference drills attempted"/>
      <div className="split"><span>Correct from memory</span><b>{stats.tried>stats.used?stats.recalled+' / '+(stats.tried-stats.used):'—'}</b></div>
      <div className="split"><span>Correct with a reference</span><b>{stats.used?stats.found+' / '+stats.used:'—'}</b></div>
      <div className="split"><span>Set aside</span><b>{stats.held}</b></div>
    </div>
  </section>
}

function Round({items,number}){
  const {s}=useApp()
  const complete=items.filter(x=>lookupResult(s,x).complete).length
  return <section className="panel stack tight lookup-round">
    <div className="split wrap">
      <h2 className="minor-title">Round {number}</h2>
      <span className={'tag '+(complete===3?'':'neutral')}>{complete===3?<Check size={15}/>:null}{complete} of 3</span>
    </div>
    <div>
      {items.map((item,i)=>{
        const {key,record,label,draft,active}=lookupResult(s,item)
        const latest=record&&!active
        const Icon=latest?record.hits?Check:BookOpen:draft?.phase==='held'?Flag:ChevronRight
        return <a className="list-item" key={key} href={lookupURL(item.id)}>
          <span className="lookup-order">{(number-1)*3+i+1}</span>
          <span>{item.title}<small>{item.topic} · {label}{latest?' · '+elapsedLabel(record.elapsed):''}</small></span>
          <Icon size={18}/>
        </a>
      })}
    </div>
  </section>
}

export default function Menu(){
  const {s}=useApp()
  return <div className="stack loose">
    <Intro stats={referenceSummary(s)}/>
    <details className="panel reference-rules">
      <summary>What can I use during the exam?</summary>
      <div className="stack tight">
        <p>Microsoft provides access to Microsoft Learn inside eligible role-based exams, including expert exams. The timer continues. Q&amp;A, your profile and practice assessments are excluded. Outside sites and this study app are unavailable during the exam.</p>
        <p>Search for the product and one distinctive term. Once on a Learn page, use Ctrl + F or ⌘ + F to find the setting or behavior. Check the surrounding sentence before deciding.</p>
        <p>Here you can practise with 12 short, original reference notes offline. Opening the reference panel moves an attempt to “with a reference”. A separate link opens the real Learn site while studying. The 90-second target is an optional training aid. You can hide it, pause it or keep working past it.</p>
        <Source url={experience}>Microsoft’s exam experience guide</Source>
      </div>
    </details>
    <div className="grid-2 reference-rounds">
      {drills.map((items,i)=><Round items={items} key={i} number={i+1}/>)}
    </div>
    <small>Each round includes three independent decisions. Set one aside to try another in the same round. The clock stops when you submit, pause or set it aside.</small>
  </div>
}
