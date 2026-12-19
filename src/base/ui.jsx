import React,{createContext,useContext,useEffect,useRef,useState} from 'react'
import {ArrowLeft,ArrowUpRight,ArrowRight,ChevronRight,Check,Clock3,Bookmark,X,Pause,Play,Square,Volume2,Info,Lightbulb,ChevronDown,TriangleAlert,Coffee} from 'lucide-react'
import {duration,formatDay} from '../core/dates.mjs'
import {activityUrl} from '../core/route.mjs'
import {saveNote,toggleSaved} from '../core/state.mjs'

export const Context=createContext(null)
export const useApp=()=>useContext(Context)
export const go=path=>{location.hash=path.startsWith('#')?path:'#/'+path}
export function jump(selector) {
  requestAnimationFrame(()=>{
    const node=typeof selector==='string'?document.querySelector(selector):selector?.current
    node?.focus({preventScroll:true})
    node?.scrollIntoView({block:'nearest'})
  })
}
export const spacing=n=>n===1?'':'s'
export function LookupButton({topic,query}) {
  const {modal}=useApp()
  return <button className="link" onClick={()=>modal({kind:'lookup',topic,query})}>Look up a term</button>
}
export function Button({className='',variant='primary',href,children,...rest}) {
  const Type=href?'a':'button'
  return <Type className={'button '+variant+' '+className} href={href} {...rest}>{children}</Type>
}
export function IconButton({label,children,className='',...rest}) {
  return <button aria-label={label} title={label} className={'icon '+className} {...rest}>{children}</button>
}
export function Back({href='#/',children='Today'}) {
  return <a className="back" href={href}><ArrowLeft size={17}/>{children}</a>
}
export function Crumb({parent,href,children,end}) {
  return <div className="crumb split"><div className="row"><Back href={href}>{parent}</Back>
    {children&&<><ChevronRight size={15}/><span>{children}</span></>}
    </div>{end}</div>
}
export function Meter({value,total,label}) {
  return <progress aria-label={label} max={Math.max(total,1)} value={value}/>
}
export function Source({url,label,children}) {
  if(!url) return null
  return <a className="source" href={url} target="_blank" rel="noopener noreferrer">{label||children||'Read the reference'} <ArrowUpRight size={15}/></a>
}
export function Sources({list}) {
  if(!list?.length) return null
  return <details className="references"><summary>Technical references</summary>
    <div>{list.map((l,i)=><Source key={i} {...l}/>)}</div></details>
}
export function Dialog({title,close,children,wide=false}) {
  const ref=useRef(null)
  useEffect(()=>{
    const dialog=ref.current
    const restore=document.activeElement
    const overflow=document.body.style.overflow
    document.body.style.overflow='hidden'
    dialog.showModal()
    const first=dialog.querySelector('[data-start]')
    first?.focus()
    return ()=>{
      dialog.close()
      document.body.style.overflow=overflow
      if(restore?.isConnected) restore.focus({preventScroll:true})
    }
  },[])
  return <dialog ref={ref} className={wide?'wide':''} onCancel={e=>{e.preventDefault();close()}}
    onClick={e=>{if(e.target===ref.current) close()}} aria-labelledby="modal-title">
    <div className="modal-body stack">
      <div className="split"><h2 id="modal-title">{title}</h2><IconButton label="Close" onClick={close}><X size={21}/></IconButton></div>
      {children}
    </div>
  </dialog>
}
export function Note({type='info',title,children,className='',...props}) {
  const Icon={info:Info,good:Check,bad:TriangleAlert,hint:Lightbulb}[type]
  return <div className={'note '+type+' '+className} {...props}>
    <Icon size={19}/><div>{title&&<strong>{title}</strong>}{children}</div>
  </div>
}
export function Inline({children}) {
  if(typeof children!=='string') return children
  return children.split(String.fromCharCode(96)).map((s,i)=>i%2?<code key={i}>{s}</code>:s)
}
export function Snippet({text,label,lines=false,highlight=[],className='',...props}) {
  return <div className={'snippet '+className} {...props}>
    {label&&<div className="snippet-title">{label}</div>}
    <pre tabIndex={0} aria-label={label||'Code sample'}><code>{lines?text.trimEnd().split('\n').map((line,i)=>
      <span className={'code-line'+(highlight.includes(i+1)?' highlighted':'')} key={i}>
      <span aria-hidden="true">{i+1}</span>{line||' '}{'\n'}</span>):text}</code></pre>
  </div>
}
export function Time({value}) {
  return <span className="time"><Clock3 size={15}/>{duration(value)}</span>
}
export function BookmarkButton({id}) {
  const {s,change}=useApp()
  const on=s.saved.includes(id)
  return <IconButton label={on?'Remove bookmark':'Bookmark question'} aria-pressed={on}
    onClick={()=>change(prev=>toggleSaved(prev,id))}><Bookmark size={20} fill={on?'currentColor':'none'}/></IconButton>
}
export function RuleNote({id,prompt='Write a rule for next time',open=false}) {
  const {s,change}=useApp()
  const [draft,set]=useState(null)
  const [status,display]=useState(null)
  const saved=s.notes[id]||''
  const writing=draft?.id===id?draft:null
  const text=writing?.text??saved
  const conflict=writing&&writing.base!==saved
  function save() {
    let updated=false
    change(prev=>{
      if((prev.notes[id]||'')!==saved)return prev
      updated=true
      return saveNote(prev,id,text)
    })
    if(updated){
      set(null)
      display({id,value:text.trim()})
    }
  }
  return <details className="rule" open={open||undefined}>
    <summary>{saved?'Your saved rule':prompt}</summary>
    <label>What clue changes the answer?
      <textarea rows={3} maxLength={1500} placeholder="When I see … I should check …" value={text} onChange={e=>{
        const value=e.target.value
        set(value===saved?null:{id,text:value,base:writing?.base??saved})
        display(null)
      }}/>
    </label>
    {conflict&&<Note type="hint" role="alert" title="This rule changed in another tab">
      <p>{saved||'The other tab removed the rule.'}</p>
      <button className="link" onClick={()=>set(null)}>Use the other tab’s version</button>
    </Note>}
    <div className="row wrap"><Button variant="secondary" disabled={!text.trim()&&!saved} onClick={save}>
      {conflict?(text.trim()?'Replace the other version':'Remove the other version'):saved&&!text.trim()?'Remove rule':'Save rule'}
    </Button><small role="status">{status?.id===id&&status.value===saved&&(saved?'Saved in Review':'Rule removed')}</small></div>
  </details>
}
export function AudioClip({src,label='Listen',className=''}) {
  const {s}=useApp()
  const ref=useRef(null)
  const [state,set]=useState('off')
  useEffect(()=>{
    const audio=new Audio()
    audio.preload='none'
    audio.src=src
    ref.current=audio
    const stop=()=>{audio.pause();audio.currentTime=0;set('off')}
    const other=e=>{if(e.detail!==audio) stop()}
    window.addEventListener('sy:play',other)
    audio.onplaying=()=>set('playing')
    audio.onended=()=>set('off')
    audio.onerror=()=>set('failed')
    return ()=>{
      window.removeEventListener('sy:play',other)
      audio.onended=audio.onplaying=audio.onerror=null
      audio.pause()
      audio.removeAttribute('src')
    }
  },[src])
  function toggle() {
    const audio=ref.current
    if(!audio.paused) {audio.pause();set('paused');return}
    window.dispatchEvent(new CustomEvent('sy:play',{detail:audio}))
    audio.playbackRate=s.profile.rate||1
    set('loading')
    audio.play().catch(e=>{if(e.name!=='AbortError') set('failed')})
  }
  return <div className={'row wrap audio '+className}>
    <button className="link" onClick={toggle}>{state==='playing'?<Pause size={17}/>:state==='paused'?<Play size={17}/>:<Volume2 size={17}/>}
      {state==='playing'?'Pause':state==='paused'?'Resume':state==='loading'?'Loading audio…':label}</button>
    {['playing','paused'].includes(state)&&<IconButton label="Stop audio" onClick={()=>window.dispatchEvent(new CustomEvent('sy:play'))}><Square size={15}/></IconButton>}
    {state==='failed'&&<small role="status">Audio unavailable. The text is still here.</small>}
  </div>
}
export function TaskLink({task,children,className='',onBegin,...props}) {
  const {s,start,followDate,pace}=useApp()
  const commitDate=()=>{
    if(task.date&&task.kind!=='outside')followDate(task.date)
    if(pace.clock?.mode==='break'||pace.complete)pace.stop()
    onBegin?.()
  }
  const follow=e=>{
    if(!e.metaKey&&!e.ctrlKey&&!e.shiftKey)commitDate()
  }
  const old=task.completed?.id&&s.history.find(x=>x.id===task.completed.id)
  if(old) return <a className={className} href={'#/report/'+old.id} onClick={follow} {...props}>{children}</a>
  if(task.options&&task.completed)return <a className={className} href="#/history" onClick={follow} {...props}>{children}</a>
  if(task.options) return <button className={className} onClick={()=>{
    if(s.active?.key===task.key) {
      commitDate()
      go('session')
    }else start({plannedFor:task.date,...task.options,key:task.key,title:task.title},commitDate)
  }} {...props}>{children}</button>
  const outside=task.kind==='outside'
  return <a className={className} href={activityUrl(task)} onClick={follow} target={outside?'_blank':undefined}
    rel={outside?'noopener noreferrer':undefined} {...props}>{children}</a>
}
export function Next({current,heading}) {
  const {follow:plan,s,day,pace}=useApp()
  const here=day===plan.date
  const timed=here&&pace.clock?.mode==='work'
  const task=(timed&&pace.next)||plan.next
  const block=plan.groups.findIndex(g=>g.items[0]?.key===task?.key)
  const rest=here&&!s.active&&!pace.next&&pace.clock?.mode!=='break'&&(block>0||pace.complete)
  const title=heading||(s.active?'In progress':task?timed&&pace.next?'Next in your focus session':rest?'Take a five-minute break before the next block':here?'Next today':'Next on '+formatDay(plan.date,true):'All planned activities complete')
  const group=plan.groups.find(g=>g.items.includes(task))
  return <section className="next split wrap">
    <div><small>{title}</small><h2 className="minor-title">{s.active?.title||task?.title||'Choose another activity or stop here.'}</h2>
      {!s.active&&group&&<small>{duration(task.time)} · {duration(timed&&pace.next?pace.tasks.reduce((t,x)=>t+(x.completed?0:x.time),0):group.remaining)} left in this {timed&&pace.next?'session':'block'}</small>}
    </div>
    <div className="wrap">
    {rest&&<button className="link" onClick={()=>{pace.rest();window.scrollTo(0,0)}}><Coffee size={16}/>5 min break</button>}
    {s.active?<Button href="#/session">Resume session <Play size={17}/></Button>:task&&task.key!==current?
      <TaskLink className="button primary" task={task}>Continue <ArrowRight size={18}/></TaskLink>:
      <Button href={here?'#/':'#/day/'+plan.date}>{here?'Back to today':'Back to this day'}</Button>}
    </div>
  </section>
}
export function Empty({title,children,to,action}) {
  return <div className="empty stack"><h2 className="minor-title">{title}</h2><div>{children}</div>{to&&<Button href={to}>{action}</Button>}</div>
}
export function Heading({title,description,children}) {
  return <div className="page-title split wrap">
    <div><h1>{title}</h1>{description&&<p>{description}</p>}</div>{children}
  </div>
}
export function Segments({label,options,value,onChange}) {
  return <div className="segments" role="group" aria-label={label}>
    {options.map(([id,text])=><button key={id} aria-pressed={id===value} onClick={()=>onChange(id)}>{text}</button>)}
  </div>
}
export function Tabs({links,active,label}) {
  return <nav className="tabs" aria-label={label}>{links.map(([href,title,id])=>
    <a key={href} href={href} aria-current={active===(id||href)?'page':undefined}>{title}</a>)}</nav>
}
export function markChoice(ok,chosen) {
  return ok?'pick correct':chosen?'pick mistaken':'pick'
}
export function StepDots({steps,current}) {
  return <div className="step-dots" aria-label={'Step '+(current+1)+' of '+steps.length}>
    {steps.map((x,i)=><span key={i} className={current>i?'finished':current===i?'current':''}>{x}</span>)}
  </div>
}
