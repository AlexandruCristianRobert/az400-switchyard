import React,{useEffect} from 'react'
import {ArrowRight,Check,Repeat2} from 'lucide-react'
import {AudioClip,Button,Crumb,Empty,Inline,Meter,Next,Note,useApp,jump,go} from '../base/ui'
import {topicName} from '../core/catalog.mjs'
import {formatDay} from '../core/dates.mjs'
import {dueCards} from '../core/memory.mjs'
import {batch,promptFor,updateCards,anotherBatch} from './cardset.mjs'
import './recall.css'

export default function CardReview() {
  const {s,change,day,detail}=useApp()
  const {key,order,draft:d,scheduled,url}=batch(s,day,detail)
  // Keep the planned round's address on the final card. Otherwise an
  // unqualified route switches to a new optional set as soon as it is done.
  useEffect(()=>{
    if(scheduled&&detail!==scheduled)window.location.replace(url)
  },[scheduled,detail,url])
  const remaining=dueCards(s.oral,day)
  const id=order[d.index]
  const c=id&&promptFor(id)
  const send=(type,props={})=>change(prev=>updateCards(prev,day,detail,{type,card:id,index:d.index,...props}))
  const show=()=>{send('show');jump('.recall-target')}
  const rate=right=>{
    send('rate',{right})
    requestAnimationFrame(()=>{window.scrollTo(0,0);document.querySelector('.recall-title')?.focus({preventScroll:true})})
  }
  const startAgain=()=>{
    change(prev=>anotherBatch(prev,day))
    go('recall/due')
    window.scrollTo(0,0)
  }
  return <>
    <Crumb parent="Review" href="#/review">Recall cards</Crumb>
    <div className="narrow stack loose">
      <h1 className="recall-title" tabIndex={-1}>{!order.length?'No recall cards due':id?'Recall earlier cards':'Recall complete'}</h1>
      {!order.length?<Empty title="You’re up to date" to="#/learn/audio" action="Choose a new topic">
        After you rate your recall, cards you missed come back first.
      </Empty>:!c?<div className="stack">
        <section className="panel stack">
          <h2>You recalled {d.result.filter(Boolean).length} of {order.length} cards</h2>
          <p>These are your own ratings. Missed cards are available to retry. Recalling a card on a later day can extend its interval.</p>
          <div className="stack tight">
            {order.map((code,i)=>{
              const x=promptFor(code)
              const row=s.oral[code]
              return <details key={code} className="recall-row">
                <summary>{d.result[i]?'Recalled':'Revisit'} · <Inline>{x.prompt}</Inline></summary>
                <p><Inline>{x.answer}</Inline></p>
                <div className="split wrap"><small>{row?.due>day?'Due '+formatDay(row.due,true):'Available to retry'}</small>
                  <a className="link" href={'#/guide/'+x.topic}>See the worked example <ArrowRight size={16}/></a>
                </div>
              </details>
            })}
          </div>
          {remaining.length>0&&<Button variant="secondary" onClick={startAgain}><Repeat2 size={16}/>Review {Math.min(remaining.length,6)} more</Button>}
        </section>
        <Next current={key}/>
      </div>:<section className="panel stack recall-pane" key={id}>
        <div className="split wrap">
          <small>{scheduled?'Planned recall':'Due cards'} · {d.index+1} of {order.length}</small>
          <AudioClip src={'./audio/'+id+'-prompt.mp3'} label="Listen to prompt"/>
        </div>
        <Meter label="Cards reviewed" value={d.index} total={order.length}/>
        <h2><Inline>{c.prompt}</Inline></h2>
        {!d.revealed?<><label>Explain your answer aloud or write it down
          <textarea rows={4} maxLength={1500} placeholder="What evidence would change your answer?" value={d.text} onChange={e=>send('text',{value:e.target.value})}/>
        </label>
        <Button onClick={show}>Reveal answer</Button></>:<>
          {d.text&&<blockquote className="quoted">{d.text}</blockquote>}
          <div className="recall-target" tabIndex={-1}>
            <Note type="good" title={topicName(c.topic)}><Inline>{c.answer}</Inline></Note>
            <AudioClip src={'./audio/'+id+'-answer.mp3'} label="Listen to answer"/>
          </div>
          <p>Did you remember the key distinction?</p>
          <div className="wrap">
            <Button variant="secondary" onClick={()=>rate(false)}>Revisit later</Button>
            <Button onClick={()=>rate(true)}><Check size={17}/>I recalled it</Button>
          </div>
        </>}
        <small>Only your rating is kept after you move on. No voice recording is made.</small>
      </section>}
    </div>
  </>
}
