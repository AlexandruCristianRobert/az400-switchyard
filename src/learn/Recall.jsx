import React,{useEffect,useRef,useState} from 'react'
import {ArrowRight,AudioLines,Check,ChevronLeft,Clock3,CornerDownRight,Headphones,Pause,Play,Repeat2,RotateCcw,Square,Volume2} from 'lucide-react'
import {AudioClip,Button,Crumb,Empty,Heading,IconButton,Inline,Meter,Next,Note,Segments,Time,useApp,jump} from '../base/ui'
import {topicName} from '../core/catalog.mjs'
import {setDraft,mark} from '../core/state.mjs'
import {rated} from '../core/memory.mjs'
import './recall.css'

const file=(t,i,what)=>'./audio/'+t+'-'+i+'-'+what+'.mp3'
function Listen({lesson:l,exit}) {
  const {s}=useApp()
  const [idx,choose]=useState(0)
  const [gap,delay]=useState(8)
  const [mode,set]=useState('idle')
  const [left,tick]=useState(0)
  const audio=useRef(null)
  const timer=useRef(null)
  const serial=useRef(0)
  const card=l.recall[idx]
  function stop(next='idle') {
    serial.current++
    clearInterval(timer.current)
    if(audio.current) {
      audio.current.onended=null
      audio.current.onerror=null
      audio.current.pause()
    }
    set(next)
  }
  useEffect(()=>{
    const a=audio.current=new Audio()
    const halt=e=>{if(e.detail!==a) stop()}
    window.addEventListener('sy:play',halt)
    return ()=>{
      window.removeEventListener('sy:play',halt)
      serial.current++
      clearInterval(timer.current)
      a.onended=a.onerror=null
      a.pause()
      a.removeAttribute('src')
    }
  },[])
  function play(i,part='prompt') {
    if(i===l.recall.length){stop('done');return}
    const a=audio.current
    stop(part)
    const current=serial.current
    window.dispatchEvent(new CustomEvent('sy:play',{detail:a}))
    choose(i)
    a.src=file(l.theme,i,part)
    a.playbackRate=s.profile.rate||1
    a.onerror=()=>{if(serial.current===current) stop('failed')}
    a.onended=()=>{
      if(serial.current!==current) return
      if(part==='answer') {play(i+1);return}
      const end=Date.now()+gap*1000
      tick(gap)
      set('think')
      timer.current=setInterval(()=>{
        const n=Math.ceil((end-Date.now())/1000)
        if(n<=0) {play(i,'answer');return}
        tick(n)
      },250)
    }
    a.play().catch(()=>{if(serial.current===current) stop('failed')})
  }
  const on=['prompt','think','answer'].includes(mode)
  return <section className="narrow panel stack">
    <div className="split"><span className="tag"><Headphones size={15}/>Hands-free</span><small>{idx+1} of {l.recall.length}</small></div>
    <Meter label="Audio sequence" value={mode==='done'?l.recall.length:idx} total={l.recall.length}/>
    <div className="listen-prompt" aria-live="polite">
      {mode==='done'?<h2>Audio sequence finished</h2>:<>
        <h2><Inline>{card.prompt}</Inline></h2>
        {mode==='answer'&&<p><Inline>{card.answer}</Inline></p>}
      </>}
      {mode==='think'&&<div className="count-in"><span>{left}s</span>Think or answer out loud</div>}
    </div>
    <div className="wrap">
      {on?<Button onClick={()=>stop()}><Square size={15}/> Stop</Button>:
        <Button onClick={()=>play(mode==='done'?0:idx)}><Play size={16}/> {mode==='done'?'Replay all':'Play sequence'}</Button>}
      {mode==='think'&&<Button variant="secondary" onClick={()=>play(idx,'answer')}>Hear answer now</Button>}
      <IconButton label="Previous prompt" disabled={!idx} onClick={()=>{stop();choose(idx-1)}}><ChevronLeft size={19}/></IconButton>
      <IconButton label="Next prompt" disabled={idx===l.recall.length-1} onClick={()=>{stop();choose(idx+1)}}><ArrowRight size={19}/></IconButton>
    </div>
    {mode==='failed'&&<Note type="bad" role="alert">Couldn’t play the clip. Check your connection or switch to reading.</Note>}
    <label>Thinking time between question and answer
      <select value={gap} disabled={on} onChange={e=>delay(Number(e.target.value))}>
        {[4,8,12,20].map(n=><option key={n} value={n}>{n} seconds</option>)}
      </select>
    </label>
    <small>Listening is practice. Use the self-check to record which answers you could explain. No microphone is used.</small>
    <Button variant="secondary" onClick={exit}>Return to self-check</Button>
  </section>
}

export default function Recall({lesson:l}) {
  const {s,change,day,detail,follow}=useApp()
  const id=l.theme
  const saved='recall/'+id+'/'+detail
  const date=s.drafts[saved]?detail:follow.date
  const key='recall/'+id+'/'+date
  const [hands,listen]=useState(detail==='listen')
  const order=l.recall.map((_,i)=>i).sort((a,b)=>{
    const rank=i=>{const r=s.oral[id+'-'+i];return !r?2:!r.right?0:r.due<=day?1:3}
    return rank(a)-rank(b)
  })
  const d=s.drafts[key]||{order,index:0,rights:0,result:[]}
  const i=d.order[d.index], card=l.recall[i]
  const done=d.index>=d.order.length
  const meta={title:l.title,url:'#/recall/'+id+'/'+date}
  const save=patch=>change(prev=>setDraft(prev,key,{...d,...patch},meta))
  const show=()=>{save({revealed:true});jump('.recall-target')}
  const rate=right=>{
    const n=d.index+1
    const rights=d.rights+Number(right)
    change(prev=>{
      const updated=rated(prev,id+'-'+i,right,day)
      const result=d.result?[...d.result,right]:undefined
      const next=setDraft(updated,key,{...d,index:n,rights,result,revealed:false,text:''},meta)
      return n===d.order.length?mark(next,key,{hits:rights,count:n}):next
    })
    requestAnimationFrame(()=>{window.scrollTo(0,0);document.querySelector('.recall-title')?.focus({preventScroll:true})})
  }
  return <>
    <Crumb parent="Recall" href="#/learn/audio" end={<Time value={8}/>}>{id} · {topicName(id)}</Crumb>
    <div className="narrow stack loose">
      <div className="split wrap"><h1 className="recall-title" tabIndex={-1}>Recall from memory</h1>
        <Segments label="Recall mode" value={hands?'listen':'self'} onChange={x=>listen(x==='listen')} options={[['self','Self-check'],['listen','Hands-free']]}/>
      </div>
      {hands?<Listen lesson={l} exit={()=>listen(false)}/>:done?
      <>
        <section className="panel stack">
          <h2>You recalled {d.rights} of {l.recall.length}</h2><p>These are your own ratings for this round. A correct answer on a later day can extend the interval.</p>
          {!d.result&&<small>The list below shows the most recent rating for each card, including later rounds.</small>}
          <div className="stack tight">
            {l.recall.map((row,j)=><details key={j} className="recall-row">
              <summary>{(d.result?d.result[d.order.indexOf(j)]:s.oral[id+'-'+j]?.right)?'Recalled':'Revisit'} · <Inline>{row.prompt}</Inline></summary>
              <p><Inline>{row.answer}</Inline></p></details>)}
          </div>
          <div className="row wrap">
            <Button variant="secondary" onClick={()=>save({index:0,rights:0,result:[],order,revealed:false,text:''})}><Repeat2 size={17}/> Try again</Button>
            <a className="link" href={'#/guide/'+id}>Review the guide</a>
          </div>
        </section><Next current={key}/>
      </>:<section className="panel stack recall-pane" key={d.index}>
        <div className="split wrap"><small>Prompt {d.index+1} of {l.recall.length}</small>
          <AudioClip src={file(id,i,'prompt')} label="Listen to prompt"/></div>
        <Meter label="Prompts completed" value={d.index} total={l.recall.length}/>
        <h2><Inline>{card.prompt}</Inline></h2>
        {!d.revealed?<>
          <label>Say it aloud or jot down an answer
            <textarea rows={4} maxLength={1500} placeholder="What changes the decision?" value={d.text||''}
              onChange={e=>save({text:e.target.value})}/></label>
          <Button onClick={show}>Reveal answer</Button>
        </>:<>
          {d.text&&<blockquote className="quoted">{d.text}</blockquote>}
          <div tabIndex={-1} className="recall-target">
            <Note type="good" title="Compare with this answer"><Inline>{card.answer}</Inline></Note>
            <AudioClip src={file(id,i,'answer')} label="Listen to answer"/>
          </div>
          <p>Could you explain the key point before looking?</p>
          <div className="wrap">
            <Button variant="secondary" onClick={()=>rate(false)}>Revisit later</Button>
            <Button onClick={()=>rate(true)}><Check size={17}/> I recalled it</Button>
          </div>
        </>}
        <small>Only your rating is kept after you move on. No voice recording is made.</small>
      </section>}
    </div>
  </>
}
