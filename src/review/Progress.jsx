import React,{useState} from 'react'
import {Activity,BookOpen,ChartNoAxesCombined,Check,ChevronDown,ChevronRight,Clock3,ArrowRight,FileCheck2,Target,Ticket} from 'lucide-react'
import {useApp,Button,Meter,Source,Note,Segments} from '../base/ui'
import {statsFor,uncertainty,weak} from '../core/memory.mjs'
import {syntaxSummary} from '../dialect/model.mjs'
import {domains,topics,pct,questions} from '../core/questions.mjs'
import {official} from '../core/route.mjs'
import {plus,formatDay,localDay} from '../core/dates.mjs'
import {activityScores} from './desk.mjs'
import {openPeer,peerURL} from './proposals.mjs'
import {PracticeReturns,TopicWork} from './PracticeReturns'
import {evidenceFor} from '../core/practicals.mjs'

function SevenDays() {
  const {s,day}=useApp()
  const dates=Array.from({length:7},(_,i)=>plus(day,i-6))
  const values=dates.map(k=>s.log[k]?.length||0)
  const max=Math.max(1,...values)
  return <section className="panel stack">
    <h2 className="minor-title">Last seven days</h2>
    <div className="week-plot">
      {dates.map((k,i)=><div className={'day-tick'+(i===6?' today':'')} key={k}>
        <strong>{values[i]}</strong>
        <div><i style={{height:Math.max(values[i]?5:0,100*values[i]/max)+'%'}}/></div>
        <small>{new Date(k+'T12:00:00').toLocaleDateString('en-GB',{weekday:'short'})}</small>
      </div>)}
    </div>
    <small>Distinct activities completed each day. Repeating the same lab on one day counts once.</small>
  </section>
}

function ConfidenceStats() {
  const {s}=useApp()
  const data=uncertainty(s)
  const first=Object.values(s.records).filter(r=>r.first===true).length
  const rated=Object.values(s.records).filter(r=>typeof r.first==='boolean').length
  return <section className="panel stack">
    <h2 className="minor-title">Evidence from questions</h2>
    <div className="split"><span>Correct on first try</span><b>{rated?first+' / '+rated:'—'}</b></div>
    <div className="split"><span>Confident and correct</span><b>{data.sure?data.sureRight+' / '+data.sure:'—'}</b></div>
    <div className="split"><span>Right but unsure</span><b>{data.unsureRight}</b></div>
    <div className="split"><span>Recalled on a later day</span><b>{data.later}</b></div>
    <small>The confidence row uses the latest answer for questions rated confident. A later recall needs a confident correct response when due, following an earlier correct answer.</small>
  </section>
}

function TopicDetail({t,activity={},items}) {
  const {s,start}=useApp()
  const done=s.done['incident/'+t.id]
  const guide=!!s.done['guide/'+t.id]
  const labs=activity.lab||[]
  const peer=activity.peer||[]
  const briefs=activity.brief||[]
  const other=openPeer(s,t.id)
  return <details className="topic-detail">
    <summary>
      <span className="topic-code">{t.id}</span>
      <span className="topic-name">{t.name}<small>{t.returns?t.returns+' to retry':done?'Investigation complete':t.practicals===1?'1 activity':t.practicals?t.practicals+' activities':guide?'Guide read':'Investigation open'}</small></span>
      <span className="topic-count">{t.seen?t.correct+'/'+t.seen:'—'}</span>
      <span className="topic-count">{t.retained||'—'}</span>
      <ChevronDown size={16}/>
    </summary>
    <div className="stack topic-actions">
      <div className="wrap">
        {t.seen?<><span className={'tag '+(t.missed?'warm':'neutral')}>{t.missed} missed</span>
          <span className="tag neutral">{t.unsure} unsure but right</span></>:<small>No question attempts yet.</small>}
        {labs.length>0&&<span className="tag">{labs.length} YAML lab{labs.length===1?'':'s'} passed</span>}
        {briefs.length>0&&<span className="tag sky">{briefs.length} short lessons completed</span>}
      </div>
      {done&&<p>First investigation · {done.firstHits??done.hits}/3 decisions correct without hints. Latest changed scenario {done.transfer?'correct.':'missed.'}</p>}
      {peer.length>0&&<p>Peer review · {peer.filter(x=>x.hits===2).length} of {peer.length} proposals with both verdict and reason correct.</p>}
      <PracticeReturns topic={t.id}/>
      <TopicWork items={items}/>
      <div className="wrap">
        <a className="link" href={'#/guide/'+t.id}>Read guide</a>
        <a className="link" href={'#/route/skills/'+t.id}>See study days</a>
        <a className="link" href={'#/investigate/'+t.id}>{done?'Review case':'Investigate'}</a>
        <a className="link" href={peerURL(other.id)}>Peer review</a>
        <button className="link" onClick={()=>start({topic:t.id,title:t.name,limit:5})}>Start 5 questions <ArrowRight size={16}/></button>
      </div>
    </div>
  </details>
}
export default function Progress(){
  const {s,day}=useApp()
  const syntax=syntaxSummary(s,day)
  const stats=statsFor(s)
  const used=activityScores(s)
  const completed=evidenceFor(s).reverse().sort((a,b)=>b.record.day.localeCompare(a.record.day))
  const focus=weak(s)[0]
  const [filter,select]=useState('')
  const all=Object.values(stats)
  const totals=[['Distinct questions',all.reduce((a,t)=>a+t.seen,0)],
    ['Topics attempted',all.filter(t=>t.seen||t.practicals).length+'/'+topics.length],
    ['Investigations',all.filter(t=>t.solved).length+'/'+topics.length],
    ['YAML labs passed',Object.keys(s.done).filter(k=>k.startsWith('lab/')).length]]
  return <section className="stack loose">
    <div className="progress-overview">
      {totals.map(([title,n])=><div key={title}><strong>{n}</strong><span>{title}</span></div>)}
    </div>
    <div className="grid-2 progress-stats"><ConfidenceStats/><SevenDays/></div>
    {s.history.some(h=>h.deadline)&&<div className="next split wrap">
      <div><h3>Timed rehearsals</h3><small>See your pace, compare the domains and recall difficult decisions.</small></div>
      <Button href="#/practice/rehearsals">Compare rehearsals <ArrowRight size={16}/></Button>
    </div>}
    {!!syntax.tried&&<div className="next split wrap">
      <div className="stack tight">
        <h3>YAML pairs · {syntax.right} of {syntax.total} correct without help</h3>
        <small>{syntax.tried} tried · {syntax.retained} recalled later · {syntax.due} due</small>
      </div>
      <Button href="#/labs/syntax">Practise both platforms <ArrowRight size={16}/></Button>
    </div>}
    {focus&&<div className="next split wrap">
      <div><small>Revisit {focus.id} · {focus.missed} missed · {focus.unsure} unsure but right{focus.returns?' · '+focus.returns+' to retry':''}</small><h3>{focus.name}</h3></div>
      {focus.returns?<Button href="#/review">Review activities <ArrowRight size={16}/></Button>:
        <Button href={'#/practice/'+focus.id}>Choose a practice set <ArrowRight size={16}/></Button>}
    </div>}
    <div className="split wrap">
      <h2>Topic evidence</h2>
      <Button variant="secondary" href="#/objectives">Browse exam objectives <ArrowRight size={16}/></Button>
    </div>
    <p>Correct counts the most recent attempt per question. Recalled counts confident correct answers on a later due date. Open a row to practise that skill.</p>
    <Segments value={filter} onChange={select} label="Topics to show" options={[['','All topics'],['risk','Needs attention'],['unseen','No questions tried']]}/>
    {domains.map(d=>{
      const list=all.filter(t=>t.domain===d.id)
      const show=list.filter(t=>filter==='risk'?t.risk>0:filter==='unseen'?!t.seen:true)
      if(!show.length) return null
      return <section className="panel topic-group" key={d.id}>
        <div className="split wrap"><h3>{d.name}</h3><span className="tag neutral">{d.weight} of exam</span></div>
        <div className="topic-labels" aria-hidden="true"><span/><span>Skill</span><span>Correct</span><span>Recalled</span><span/></div>
        {show.map(t=><TopicDetail t={t} activity={used[t.id]} items={completed.filter(x=>x.topic===t.id)} key={t.id}/>)}
      </section>
    })}
    {filter==='risk'&&!focus&&<p>No current misses or uncertain answers. Keep collecting evidence across domains.</p>}
    {filter==='unseen'&&all.every(t=>t.seen>0)&&<p>All nineteen topics have at least one attempted question.</p>}
    <Note>These counts describe work on this device. They don’t predict Microsoft’s scaled exam score. <Source url={official.guide}>Check current skills</Source></Note>
  </section>
}
