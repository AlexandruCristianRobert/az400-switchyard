import React,{useState} from 'react'
import {ArrowRight,Check,ChevronRight,RotateCcw,BookOpen,MessageSquare,MessageSquareQuote,Lightbulb,CornerDownRight,Pencil,ThumbsUp,X,MessagesSquare,ClipboardCheck} from 'lucide-react'
import {Button,Heading,Source,Meter,Crumb,Empty,Time,Note,Segments,RuleNote,Next,Snippet,Inline,LookupButton,useApp,go,jump,markChoice} from '../base/ui'
import {peer,proposals,peerKey,newPeer,peerScore,updatePeer,peerURL} from './proposals.mjs'
import {topics,domains,topicBy} from '../core/questions.mjs'
import {weak} from '../core/memory.mjs'
import Speech from '../audio/Speech'

export function PeerList(){
  const {s}=useApp()
  const [query,search]=useState('')
  const [topic,pick]=useState('')
  const [done,show]=useState('')
  const display=peer.filter(x=>!query||[x.subject,x.person,x.topic,topicBy[x.topic].name,x.evidence].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
    .filter(x=>!topic||x.topic===topic).filter(x=>!done||(done==='unseen'?!s.done[peerKey(x)]:s.done[peerKey(x)]?.hits<2))
  const focus=weak(s)[0]?.id||'3.4'
  const first=display.find(x=>x.topic===focus&&!s.done[peerKey(x)])||display.find(x=>!s.done[peerKey(x)])
  const complete=peer.filter(x=>s.done[peerKey(x)])
  return <section className="stack loose">
    <div className="split wrap">
      <div className="stack tight">
        <h2>Review a teammate’s proposal</h2>
        <p>Read their evidence, decide whether the advice holds, then explain why. These are fictional exchanges. Your reply stays on this device.</p>
      </div>
      <div className="stack tight"><small>{complete.length} of {peer.length} reviewed</small>
        <Meter label="Proposals reviewed" value={complete.length} total={peer.length}/></div>
    </div>
    <div className="review-filters">
      <input type="search" aria-label="Search proposals" placeholder="Search a proposal…" value={query} onChange={e=>search(e.target.value)}/>
      <select aria-label="Select a topic" value={topic} onChange={e=>pick(e.target.value)}>
        <option value="">All topics</option>
        {topics.map(t=><option key={t.id} value={t.id}>{t.id} · {t.name}</option>)}
      </select>
      <select aria-label="Review status" value={done} onChange={e=>show(e.target.value)}>
        <option value="">All proposals</option><option value="unseen">Not reviewed</option><option value="miss">Missed a point</option>
      </select>
    </div>
    {first&&<div className="next split wrap">
      <div><small>{first.topic===focus?'Suggested follow-up':'Next unread proposal'}</small><h3>{first.subject}</h3></div>
      <Button href={peerURL(first.id)}>Review now <ArrowRight size={17}/></Button>
    </div>}
    <div className="proposal-list">
      {display.map(p=>{
        const result=s.done[peerKey(p)]
        return <a className="list-item" key={p.id} href={peerURL(p.id)}>
          <span className="person" aria-hidden="true">{p.person.slice(0,1)}</span>
          <div className="flex">
            <small>{p.person} · {p.topic}</small>
            <strong>{p.subject}</strong>
          </div>
          {result?<span className={'tag '+(result.hits===2?'':'warm')}>{result.hits}/2</span>:s.drafts[peerKey(p)]?<span className="tag sky">Resume</span>:null}
          <ChevronRight size={17}/>
        </a>
      })}
    </div>
    {!display.length&&<Empty title="No proposals in this selection"><button className="link" onClick={()=>{pick('');show('');search('')}}>Reset filters</button></Empty>}
  </section>
}

export default function Peer() {
  const {s,change,detail}=useApp()
  const x=proposals[detail]
  if(!x) return <Empty title="Proposal unavailable" to="#/review/peer" action="Choose a proposal"/>
  const key=peerKey(x)
  const d=s.drafts[key]||newPeer()
  const {verdict,reason,hits}=peerScore(x,d)
  const other=peer.find(y=>y.id!==x.id&&y.topic===x.topic)
  const fire=(type,value)=>{
    change(prev=>updatePeer(prev,x,{type,value}))
    if(type==='check') jump('.proposal-result')
    if(type==='reset') window.scrollTo(0,0)
    if(type==='verdict'&&d.verdict===null) jump('.why-agree')
  }
  return <>
    <Crumb href="#/review/peer" parent="Peer review" end={<div className="row"><LookupButton topic={x.topic}/><Time value={4}/></div>}>{x.topic}</Crumb>
    <Heading title={x.subject}/>
    <div className="grid-2 peer-task">
      <article className="stack peer-brief">
        <div className="peer-comment stack">
          <div className="row"><span className="person" aria-hidden="true">{x.person[0]}</span><b>{x.person}</b><small>Proposed change</small></div>
          <blockquote><Inline>{x.comment}</Inline></blockquote>
          <Speech passage={{id:x.id,theme:'proposals',label:'Listen to proposal',text:x.person+' says, '+x.comment}}/>
        </div>
        <Snippet text={x.evidence} label="Attached evidence"/>
        {!d.checked&&<label>Draft a response <span className="dim">(optional)</span>
          <textarea maxLength={1200} rows={3} value={d.note} onChange={e=>fire('note',e.target.value)}
            placeholder="I’d check … because …"/>
          <small>Private practice. Nothing is sent.</small>
        </label>}
        {d.checked&&d.note&&<div className="panel stack tight"><h2 className="minor-title">Your response</h2><p className="literal-note">{d.note}</p></div>}
      </article>
      <div className="panel stack peer-response">
        <fieldset>
          <legend>Do you agree with {x.person}?</legend>
          <div className="wrap">
            {[[true,'Agree'],[false,'Disagree']].map(([value,label])=>
              <button key={label} aria-pressed={d.verdict===value} disabled={d.checked}
                className={markChoice(d.checked&&value===x.agreed,d.checked&&d.verdict===value&&!verdict)}
                onClick={()=>fire('verdict',value)}>
                {label}{d.checked&&value===x.agreed&&<Check size={17} aria-label="Correct"/>}
              </button>)}
          </div>
        </fieldset>
        {d.verdict===null?<small>Make a prediction first. Then choose the most convincing explanation.</small>:
          <>
            <fieldset className="stack tight why-agree" tabIndex={-1}>
              <legend>Which explanation fits the evidence?</legend>
              {x.choices.map(({label},i)=><button key={i} className={markChoice(d.checked&&x.correct===i,d.checked&&d.pick===i&&!reason)}
                aria-pressed={d.pick===i} disabled={d.checked} onClick={()=>fire('reason',i)}>
                <span className="alpha">{String.fromCharCode(65+i)}</span>
                <span className="flex"><Inline>{label}</Inline>
                  {d.checked&&d.pick===i&&<small>You chose this</small>}</span>
                {d.checked&&x.correct===i&&<Check size={17} aria-label="Correct"/>}
              </button>)}
            </fieldset>
            {!d.checked?<Button disabled={d.pick===null} onClick={()=>fire('check')}>Check my reasoning <ArrowRight size={16}/></Button>:
              <div className="stack proposal-result" tabIndex={-1}>
                <Note type={hits===2?'good':'hint'} title={hits+'/2 · '+(verdict?'Verdict correct':'Revisit the verdict')+(reason?' · Reason correct':' · Revisit the reason')}>
                  <Inline>{x.choices[d.pick].feedback}</Inline>
                </Note>
                {!reason&&<p><b>What to look for </b><Inline>{x.choices[x.correct].feedback}</Inline></p>}
                <div className="stack tight"><h2 className="minor-title">The rule</h2><p><Inline>{x.rule}</Inline></p><Source {...x.source}/></div>
                <RuleNote id={key}/>
                <Speech passage={{id:x.id,theme:'proposals',text:x.rule}} explain/>
                <div className="wrap">
                  <Button variant="secondary" href={peerURL(other.id)}>Another proposal <ArrowRight size={16}/></Button>
                  <button className="link" onClick={()=>fire('reset')}><RotateCcw size={16}/>Try again</button>
                </div>
              </div>}
          </>}
      </div>
    </div>
    {d.checked&&<Next current={key}/>}
  </>
}
