import React,{useState} from 'react'
import {ArrowRight,ChevronRight,Repeat2,RotateCcw} from 'lucide-react'
import {useApp,Button,Crumb,Empty,Time,Note,go,RuleNote} from '../base/ui'
import {beginRetry,evidenceFor,practiceQueue} from '../core/practicals.mjs'
import {modeNames} from '../core/route.mjs'
import {formatDay} from '../core/dates.mjs'

const label=x=>modeNames[x.kind]+' · '+x.topic
function last(x) {
  const d=x.record
  if(x.kind==='designer')return (d.hits?'Correct prediction':'Prediction missed')+(d.assisted?' · With help':'')
  if(x.kind==='lookup')return (d.hits?'Correct':'Missed')+(d.used?' · With reference':' · From memory')
  return d.revealed?'Worked solution':d.transfer===false?'Changed scenario missed':d.assisted?'With help':
    d.hits!=null?d.hits+' of '+d.count+' correct':'Completed'
}

function CompletedList({items}) {
  return <div className="completed-list">
    {items.map(x=><a href={x.url} key={x.key} className="list-item">
      <span>{x.title}<small>{label(x)} · {formatDay(x.record.day,true)} · {last(x)}{x.active?' · Retry in progress':''}</small></span>
      <ChevronRight size={17}/>
    </a>)}
  </div>
}

export function TopicWork({items}) {
  if(!items.length)return null
  return <details>
    <summary>Reopen completed work ({items.length})</summary>
    <CompletedList items={items}/>
  </details>
}

export function ActivityResults() {
  const {s}=useApp()
  const [query,search]=useState('')
  const [day,pick]=useState('')
  const [limit,extend]=useState(12)
  const entries=evidenceFor(s).reverse().sort((a,b)=>b.record.day.localeCompare(a.record.day))
  const dates=[...new Set(entries.map(x=>x.record.day))]
  const current=dates.includes(day)?day:''
  const list=entries.filter(x=>(!current||x.record.day===current)&&
    [x.title,label(x),last(x)].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  if(!entries.length)return <Empty title="Your completed activities will appear here" to="#/labs" action="Choose a lab">
    Finish a short lesson, investigation, lab, peer review or simulation to save the outcome.
  </Empty>
  return <section className="panel stack">
    <div className="split wrap"><h2>Completed activities</h2>
      <small role="status">{list.length} of {entries.length} {entries.length===1?'activity':'activities'}</small>
    </div>
    <small>Reopen your latest work for each activity. A retry in progress opens the new attempt while the saved score stays here.</small>
    <div className="grid-2">
      <input type="search" aria-label="Search completed activities" placeholder="Search title, skill or outcome…" value={query} onChange={e=>{search(e.target.value);extend(12)}}/>
      <select aria-label="Latest completion date" value={current} onChange={e=>{pick(e.target.value);extend(12)}}>
        <option value="">All dates</option>
        {dates.map(d=><option key={d} value={d}>{formatDay(d)}</option>)}
      </select>
    </div>
    {!list.length?<div className="stack tight">
      <p>No matching activities.</p>
      <button className="link" onClick={()=>{search('');pick('');extend(12)}}>Clear filters</button>
    </div>:<CompletedList items={list.slice(0,limit)}/>}
    {limit<list.length&&<Button variant="secondary" onClick={()=>extend(limit+12)}>Show {Math.min(12,list.length-limit)} more</Button>}
  </section>
}

export function PracticeReturns({topic}) {
  const {s}=useApp()
  const [all,show]=useState(false)
  const list=practiceQueue(s).filter(x=>!topic||x.topic===topic)
  if(!list.length) return null
  return <section className={topic?'stack tight':'stack panel practical-queue'}>
    {topic?<h4>Practise again</h4>:<>
      <div className="split wrap"><h2>Try again without help</h2><span className="tag warm">{list.length} {list.length===1?'activity':'activities'}</span></div>
      <p>These attempts included a miss, hint or worked answer. Keep your first result and try a fresh round. An independent, accurate attempt clears the item.</p>
    </>}
    <div>{list.slice(0,all?list.length:4).map(x=>
      <a className="list-item" href={x.active&&!(x.kind==='lab'&&(s.drafts[x.key]?.hints||s.drafts[x.key]?.revealed))?x.url:x.retry} key={x.key}>
        <Repeat2 size={18}/>
        <span className="flex"><small>{label(x)} · {last(x)}</small>{x.title}{x.active?' · Resume':''}</span>
        <Time value={x.time}/><ChevronRight size={17}/>
      </a>)}
    </div>
    {!all&&list.length>4&&<button className="link" onClick={()=>show(true)}>Show {list.length-4} more</button>}
  </section>
}

export function Retry() {
  const {id,detail,s,change,day,modal}=useApp()
  const key=id+(detail?'/'+detail:'')
  const x=evidenceFor(s).find(t=>t.key===key)
  if(!x) return <Empty title="No completed attempt to retry" to="#/review" action="Choose another activity"/>
  function launch(discard=false) {
    change(prev=>beginRetry(prev,key,day,{discard}))
    go(x.url)
  }
  function start() {
    if((x.active&&id!=='lab')||!s.drafts[key]) launch()
    else modal({title:'Start with a clean copy?',message:'Your previous answers or code in this activity will be replaced. The first result, latest score and any saved rule stay in your record.',
      action:'Start fresh',ok:()=>launch(true)})
  }
  return <>
    <Crumb parent="Review" href="#/review" end={<Time value={x.time}/>}>{label(x)}</Crumb>
    <div className="narrow stack loose">
      <h1>{x.title}</h1>
      <section className="panel stack">
        <small>Latest round · {formatDay(x.record.day,true)} · {last(x)}</small>
        <h2>{x.active?'Continue your retry':'Try again from memory'}</h2>
        <p>{x.issue||'Explain the deciding factor before checking your answer.'}</p>
        <div className="wrap">
          <Button onClick={x.active?()=>launch():start}>{x.active?'Resume':'Start a fresh attempt'}<ArrowRight size={17}/></Button>
          {x.active&&id==='lab'&&s.drafts[key]&&<Button variant="secondary" onClick={start}>Start an unaided attempt</Button>}
          {!x.active&&<Button variant="secondary" href={x.url}>View my last attempt</Button>}
        </div>
        <Note>In your study plan, a check means you finished an activity. This review list tracks where a little more practice can help.</Note>
        {s.notes[key]&&<details><summary>Read my saved rule</summary><p>{s.notes[key]}</p></details>}
      </section>
    </div>
  </>
}
