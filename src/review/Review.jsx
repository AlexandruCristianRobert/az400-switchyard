import React,{useState} from 'react'
import {ArrowRight,ArrowUpRight,BookOpen,CalendarCheck2,Check,ChevronRight,Clock3,History,NotebookPen,MessagesSquare,Bookmark,RotateCcw,BrainCircuit,Lightbulb,ChartNoAxesCombined,Flag,Shuffle,ArrowLeft,Target,FileCheck2,Eye,EyeOff} from 'lucide-react'
import {Button,Heading,Source,Meter,BookmarkButton,Next,Crumb,Empty,Time,Note,Segments,RuleNote,Tabs,Inline,useApp,go,jump} from '../base/ui'
import {questions,topicBy,topics,domains,pct} from '../core/questions.mjs'
import {statsFor,weak,uncertainty,dueCards} from '../core/memory.mjs'
import {duration,formatDay,localDay,plus,distance} from '../core/dates.mjs'
import {official} from '../core/route.mjs'
import {saveNote} from '../core/state.mjs'
import {plannedReviewOptions,queue,notebookEntry,activityScores} from './desk.mjs'
import {openPeer,peerURL} from './proposals.mjs'
import Peer,{PeerList} from './Peer'
import {PracticeReturns,Retry,ActivityResults} from './PracticeReturns'
import {practiceQueue} from '../core/practicals.mjs'
import {coaching,related,newSituations} from '../coach/index.mjs'
import {syntaxSummary,ended,syntaxKey} from '../dialect/model.mjs'
import {updateRound} from '../dialect/progress.mjs'
import './review.css'

const tabs=[
  ['#/review','Queue','review'],['#/review/peer','Peer review','peer'],['#/bookmarks','Bookmarks','bookmarks'],
  ['#/notes','My rules','notes'],['#/history','Results','history'],['#/progress','Progress','progress']
]
const filters=[['due','Due'],['blind','Confident misses'],['misses','Incorrect'],['unsure','Unsure'],['flagged','Flagged'],['blanks','Incomplete'],['upcoming','Later']]
const titles=Object.fromEntries(filters)
const titleFor=q=>q.skill||topicBy[q.topic].name
const tagFor=(r,day)=>!r?'No completed answer':r.day===day?'Today':formatDay(r.day)

function Questions({ids,group,limit=10,notes=false}) {
  const {s,day,start}=useApp()
  const [term,pick]=useState('')
  const [topic,choose]=useState('')
  const [visible,count]=useState(12)
  const list=ids.filter(id=>{
    const q=questions[id]
    return !!q&&(!topic||topic===q.topic)&&(!term||[q.id,q.skill,q.prompt,topicBy[q.topic].name].join(' ').toLowerCase().includes(term.trim().toLowerCase()))
  })
  const title=titles[group]||'Bookmarks'
  const first=list.slice(0,limit)
  if(!ids.length) return <Empty title={group==='saved'?'No bookmarks yet':group==='due'?'No practice questions due':'Nothing in this group'} to="#/practice" action="Choose a set">
    {group==='saved'?'Use the bookmark icon during practice or review.':
      group==='due'?'Your next reviews appear here as you practise. Correct answers return on a later day.':'This list will update as you work.'}
  </Empty>
  return <section className="stack">
    <div className="review-filters">
      <input type="search" value={term} onChange={e=>{pick(e.target.value);count(12)}} placeholder="Search questions…" aria-label="Search questions"/>
      <select value={topic} aria-label="Topic filter" onChange={e=>{choose(e.target.value);count(12)}}>
        <option value="">All topics</option>
        {topics.filter(t=>ids.some(id=>questions[id]?.topic===t.id)).map(t=>
          <option value={t.id} key={t.id}>{t.id} · {t.name}</option>)}
      </select>
      <Button variant="secondary" disabled={!first.length} onClick={()=>start({ordered:first,title})}>
        {first.length?'Practise '+first.length:'No matches'}<ArrowRight size={17}/>
      </Button>
    </div>
    <div className="panel question-list">
      <small role="status">{list.length} question{list.length===1?'':'s'} in this selection</small>
      {list.slice(0,visible).map(id=>{
        const q=questions[id],r=s.records[id]
        const next=related(id,{records:s.records,limit:1})
        return <article className="review-row" key={id}>
          <div className="flex">
            <small>{q.topic} · {tagFor(r,day)}{r?' · '+(r.right?'Correct':'Incorrect'):''}
              {group==='upcoming'&&r?' · Due '+formatDay(r.due):''}</small>
            <h3><Inline>{q.prompt}</Inline></h3>
            <div className="wrap">
              <button className="link" onClick={()=>start({ordered:[id],topic:q.topic,title:titleFor(q)})}>Try question<ArrowRight size={15}/></button>
              {next.length>0&&<button className="link" onClick={()=>start({ordered:next,title:coaching(id).concept})}>
                Try a related question
              </button>}
              <a className="link" href={'#/guide/'+q.topic}>Study topic</a>
              <a className="link" href={peerURL(openPeer(s,q.topic).id)}>Try a proposal</a>
            </div>
          </div>
          <BookmarkButton id={id}/>
        </article>
      })}
    </div>
    {visible<list.length&&<Button variant="secondary" onClick={()=>count(visible+12)}>Show more questions</Button>}
  </section>
}

function Inbox(){
  const {s,day,plan,start,change}=useApp()
  const [group,pick]=useState('due')
  const rows=queue(s,day)
  const n=rows.due.length
  const next=rows.upcoming[0]&&s.records[rows.upcoming[0]].due
  const missed=weak(s)[0]
  const options=plannedReviewOptions(plan,rows.due)
  const quota=plan.tasks.find(t=>t.kind==='review')
  const amount=options.ordered.length
  const queueTitle=quota?.completed?'Today’s review is complete':
    amount+' question'+(amount===1?'':'s')+(options.key?' in today’s review':' ready to review')
  const nextPeer=openPeer(s,missed?.id||'3.4')
  const cards=dueCards(s.oral,day).length
  const syntax=syntaxSummary(s,day)
  const waiting=syntax.due
  const spellingLabel=waiting+' YAML '+(waiting===1?'entry':'entries')+' due'
  function toYAML(){
    const round=s.drafts[syntaxKey('mix')]
    if(round&&ended(round))change(prev=>updateRound(prev,'mix',{type:'again'},day))
    go('syntax/mix')
  }
  const repeat=practiceQueue(s)
  const again=repeat[0]
  const changes=newSituations(s)
  const oralLabel=cards+' recall card'+(cards===1?'':'s')+' due'
  const recent=s.history.find(h=>h.deadline&&!s.done['reflect/'+h.id]&&h.rows.some(r=>r.flag||!r.right||[0,1].includes(r.confidence)))
  return <section className="stack loose">
    <div className="review-lead">
      <div className="stack">
        <div className="stack tight">
          <small>Spaced practice</small>
          <h2>{n?queueTitle:cards?oralLabel:again?again.title:waiting?spellingLabel:next?'Next review · '+formatDay(next,true):'Your queue is clear'}</h2>
          <p>{n?quota?.completed?'Your scheduled review is complete. The questions below can wait for another day.':
            options.key&&n>amount?'These are the decisions selected for your study plan. The rest can wait until your next review.':
            'Earlier sessions come first. Revisit confident mistakes before less urgent answers.':cards?'Explain what you remember, then compare your reasoning with the answer.':again?again.issue:
            waiting?'Recall the matching key on the other platform. A mixed round checks six decisions, with missed and due items first.':next?'Work on a different skill while these answers settle.':
            'Practise a set and mark your confidence. A wrong answer returns today, a guess tomorrow.'}</p>
        </div>
        {s.active?<Button href="#/session">Resume {s.active.title}<ArrowRight size={16}/></Button>:
          n?<Button onClick={()=>start(options)}>{quota?.completed?'Extra practice · '+amount:'Review '+amount+' now'} <ArrowRight size={16}/></Button>:
            cards?<Button href="#/recall/due">Review due cards <ArrowRight size={16}/></Button>:
            again?<Button href={again.active?again.url:again.retry}>{again.active?'Resume':'Retry activity'} <ArrowRight size={16}/></Button>:
            waiting?<Button onClick={toYAML}>Practise YAML <ArrowRight size={16}/></Button>:
            <Button href="#/practice">Choose practice <ArrowRight size={16}/></Button>}
      </div>
      <div className="stack tight">
        {recent&&<a className="list-item" href={'#/report/'+recent.id+'/review'}><FileCheck2 size={20}/><span>Finish reviewing {recent.title}</span><ChevronRight size={16}/></a>}
        {cards>0&&n>0&&<a className="list-item" href="#/recall/due"><BookOpen size={20}/><span>{oralLabel}</span><ChevronRight size={16}/></a>}
        {waiting>0&&!!(n||cards||again||s.active)&&<button className="list-item" onClick={toYAML}><Shuffle size={20}/><span>{spellingLabel}<small>Azure Pipelines · GitHub Actions</small></span><ChevronRight size={16}/></button>}
        <a className="list-item" href={peerURL(nextPeer.id)}><MessagesSquare size={20}/><span>{nextPeer.subject}
          <small>{missed?'Revisit '+missed.id+' in a new setting':'Peer review · 4 min'}</small></span><ChevronRight size={16}/></a>
        <a className="list-item" href="#/notes"><NotebookPen size={20}/><span>Read my rules<small>{Object.keys(s.notes).length} written</small></span><ChevronRight size={16}/></a>
        <a className="list-item" href="#/recap"><BrainCircuit size={20}/><span>Personal recap<small>Explain your decisions or print a study sheet</small></span><ChevronRight size={16}/></a>
      </div>
    </div>
    {!s.active&&changes.length>0&&<section className="panel change-set split wrap">
      <div className="stack tight">
        <h2 className="row minor-title"><Shuffle size={20}/>Change the scenario</h2>
        <p>Try a new question for each missed or uncertain decision. Your original answers keep their review dates.</p>
        <details>
          <summary>What will I practise?</summary>
          <ul>{changes.map(q=><li key={q.id}>{coaching(q.from).concept}</li>)}</ul>
        </details>
      </div>
      <Button variant="secondary" onClick={()=>start({ordered:changes.map(q=>q.id),title:'Changed scenarios'})}>
        Try {changes.length} new question{changes.length===1?'':'s'} <ArrowRight size={17}/>
      </Button>
    </section>}
    <PracticeReturns/>
    <details className="review-explain">
      <summary>How the review queue works</summary>
      <p>Due means a question is available for spaced practice. The daily plan chooses a small set. You can finish today’s work with questions still available. These groups can overlap.</p>
      <p>A missed answer is due immediately. A correct retry during a debrief moves it to tomorrow and keeps the original result. A guess or an unsure correct answer also returns tomorrow. A confident answer can move from 1 to 3, 6, 12 and 24 days after successful reviews on different days.</p>
      <p>Confidence is optional on a timed paper. A correct answer without a rating returns the next day. Skipped questions stay in Incomplete until you try them. Flags represent your latest completed session for each question.</p>
    </details>
    <Segments label="Question groups" options={filters.map(([id,text])=>[id,text+' ('+rows[id].length+')'])} value={group} onChange={pick}/>
    <Questions key={group} ids={rows[group]} group={group}/>
  </section>
}
function Results() {
  const {s,id}=useApp()
  const group=['sets','papers','activities'].includes(id)?id:'all'
  const pick=group=>go('history'+(group==='all'?'':'/'+group))
  const filtered=s.history.filter(r=>group==='all'||(group==='papers'?!!r.deadline:!r.deadline))
  return <section className="stack">
    <div className="split wrap">
      <Segments label="Session type" value={group} onChange={pick} options={[['all','All sessions'],['sets','Practice'],['papers','Rehearsals'],['activities','Activities']]}/>
      <div className="wrap">
        {s.history.some(h=>h.deadline)&&<a className="link" href="#/practice/rehearsals">Compare rehearsals <ArrowRight size={16}/></a>}
        <a className="link" href="#/recap">Personal recap <ArrowRight size={16}/></a>
      </div>
    </div>
    {group==='activities'?<ActivityResults/>:<>
    <small>Up to 80 sessions, including your first and latest rehearsals. Find labs and simulations in <a className="link" href="#/history/activities">Activities</a>.</small>
    {filtered.length>0?<div className="panel session-list">
      {filtered.map(r=>{
        const missed=r.rows.filter(x=>!x.right).length
        const elapsed=Math.max(1,Math.ceil((r.finished-r.started)/60000))
        return <a className="list-item" href={'#/report/'+r.id} key={r.id}>
          <span className="history-score">{r.hits}/{r.rows.length}</span>
          <span>{r.title}<small>{formatDay(localDay(r.finished),true)} · {r.deadline?duration(elapsed)+' · ':''}
            {missed?missed+' missed':'All correct'}{r.automatic?' · Time expired':''}</small></span>
          <ChevronRight size={18}/>
        </a>
      })}
    </div>:<Empty title="No completed sets in this group" to="#/practice" action="Practise now"/>}
    </>}
  </section>
}

function Notebook(){
  const {s,start}=useApp()
  const [query,search]=useState('')
  const [hidden,conceal]=useState(false)
  const [revealed,reveal]=useState([])
  const all=Object.entries(s.notes).reverse()
  const list=all.map(([id,note])=>({id,note,...notebookEntry(id)}))
    .filter(x=>[x.title,x.note,x.topic].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  if(!all.length) return <Empty title="Write down a rule you can use again" to="#/practice" action="Practise a set">
    After an answer or a lab, open the rule box. Save a clue and the action it suggests. You can hide the rules here to practise recalling them.
  </Empty>
  return <section className="stack">
    <div className="split wrap">
      <input className="rule-search" type="search" placeholder="Search your rules…" aria-label="Search your rules" value={query} onChange={e=>search(e.target.value)}/>
      <Button variant="secondary" onClick={()=>{conceal(!hidden);reveal([])}}>
        {hidden?<><Eye size={16}/>Show all rules</>:<><EyeOff size={16}/>Test from memory</>}</Button>
    </div>
    <div className="puzzle-list">
      {list.map(x=><article className="panel stack saved-rule" key={x.id}>
        <small>{x.topic} · {topicBy[x.topic]?.name}</small>
        <h3><Inline>{x.title}</Inline></h3>
        {!hidden||revealed.includes(x.id)?<>
          <p className="literal-note">{x.note}</p>
          <RuleNote id={x.id}/>
        </>:<Button variant="secondary" onClick={()=>reveal([...revealed,x.id])}>Reveal rule</Button>}
        {x.question?<button className="link" onClick={()=>start({ordered:[x.question],title:'Recall my rule'})}>Try the question <ArrowRight size={15}/></button>:
          x.url&&<a className="link" href={x.url}>Return to activity <ArrowRight size={15}/></a>}
      </article>)}
    </div>
    {!list.length&&<p>No rules match this search.</p>}
  </section>
}

function Bookmarks(){
  const {s}=useApp()
  return <section className="stack">
    <div className="split wrap"><h2>Saved questions</h2><a className="link" href="#/learn/terms/saved">Saved glossary terms ({s.terms?.length||0}) <ArrowRight size={16}/></a></div>
    <Questions ids={s.saved.slice().reverse()} group="saved"/>
  </section>
}

const Progress=React.lazy(()=>import('./Progress'))
const Recap=React.lazy(()=>import('./Recap.jsx'))
export default function Review() {
  const {section,id,s,detail}=useApp()
  const active=section==='review'&&id==='peer'?'peer':section
  if(active==='peer'&&detail) return <Peer/>
  if(active==='retry') return <Retry/>
  if(active==='recap') return <Recap/>
  const View={review:Inbox,bookmarks:Bookmarks,notes:Notebook,history:Results,peer:PeerList,progress:Progress}[active]||Inbox
  return <>
    <Heading title="Review" description="Return to an earlier decision and see what you can explain from memory."/>
    <Tabs active={active} links={tabs} label="Review sections"/>
    <View/>
  </>
}
