import React,{Suspense,lazy,useEffect,useLayoutEffect,useMemo,useRef,useState,useSyncExternalStore} from 'react'
import {createRoot} from 'react-dom/client'
import {Search,Settings2,CalendarDays,ArrowUpRight,ArrowRight,Clock3,Home as HomeIcon,Route as RouteIcon,BookOpen,FlaskConical,ClipboardCheck,History,Menu,X,Compass} from 'lucide-react'
import {Context,useApp,go,Button,Dialog,Note,IconButton,Source,Empty} from './base/ui'
import {createStore,storage} from './core/store.mjs'
import {ready,begin,storageKey} from './core/state.mjs'
import {route,plan,official} from './core/route.mjs'
import {choices,duration,formatDay,localDay,budget,lastGoal,clockText} from './core/dates.mjs'
import {catalog} from './core/planner.mjs'
import Today from './route/Today'
import PlanEditor from './route/PlanEditor'
import Calendar from './route/Calendar'
import {prepareOffline} from './base/offline.js'
import {downloadProgress} from './base/download'
import {OfflineNotice} from './base/Offline.jsx'
import {usePace,PaceStrip,PaceDialog} from './base/Pace'
import './base/system.css'
import './base/layout.css'

const SearchPanel=lazy(()=>import('./base/SearchPanel'))
const Learn=lazy(()=>import('./learn/Learn'))
const Lookup=lazy(()=>import('./learn/Glossary').then(m=>({default:m.Lookup})))
const Labs=lazy(()=>import('./labs/Labs'))
const Practice=lazy(()=>import('./practice/Practice'))
const Review=lazy(()=>import('./review/Review'))
const Settings=lazy(()=>import('./base/Settings'))
const store=createStore(storage)
const intentKey=storageKey+'.follow'
function routeIntent(today) {
  try {
    const data=JSON.parse(sessionStorage.getItem(intentKey))
    if(data?.today===today) return data.date
  } catch {}
  return ''
}

function PaperNotice({active}) {
  const left=()=>Math.max(0,Math.ceil((active.deadline-Date.now())/1000))
  const [seconds,set]=useState(left)
  useEffect(()=>{
    const tick=()=>set(left())
    const handle=setInterval(tick,1000)
    document.addEventListener('visibilitychange',tick)
    return ()=>{clearInterval(handle);document.removeEventListener('visibilitychange',tick)}
  },[active.deadline])
  return <div className={'running-clock split wrap'+(seconds<300?' ending':'')}>
    <span className="row"><Clock3 size={18}/><span><b>{active.title}</b> · Timer still running</span></span>
    <span className="row"><strong className="clock-digits" role="timer" aria-label="Time remaining">{clockText(seconds)}</strong>
      <a className="link" href="#/session">Return to paper <ArrowRight size={16}/></a>
    </span>
  </div>
}

const pages=[
  ['', 'Today', HomeIcon,Today,[]],
  ['route','Study plan',RouteIcon,Calendar,['day']],
  ['learn','Learn',BookOpen,Learn,['guide','investigate','recall','video','objectives','briefs','brief']],
  ['labs','Labs',FlaskConical,Labs,['lab','build','compare','rollout','trace','timing','slot','release','write','syntax','designer']],
  ['practice','Practice',ClipboardCheck,Practice,['paper','session','report']],
  ['review','Review',History,Review,['notes','bookmarks','history','progress','retry','recap']],
  ['settings','Settings',Settings2,Settings,[]]
]
function Header({current}) {
  const {calendar,modal,s}=useApp()
  const date=s.profile.goal
  const days=calendar.left
  const buttonTitle=!date?'Set a target':days===0?'Exam day':days<0?'Set a new date':days+(days===1?' day left':' days left')
  return <header className="top">
    <div className="shell top-inside">
      <a href="#/" className="brand" aria-label="Switchyard home"><img src="./mark.svg" width="38" height="38" alt=""/>Switchyard</a>
      <nav className="links" aria-label="Main">
        {pages.slice(0,6).map(([id,label,Icon])=><a href={'#/'+id} key={id}
          aria-current={current===id?'page':undefined}><Icon aria-hidden="true"/><span>{label}</span></a>)}
      </nav>
      <div className="tools row">
        <button className="exam-goal" onClick={()=>modal({kind:'date'})} title="Edit study plan" aria-label={'Edit study plan, '+buttonTitle}>
          <CalendarDays size={17}/><span>{buttonTitle}</span>
        </button>
        <IconButton label="Search Switchyard" onClick={()=>modal({kind:'search'})}><Search size={20}/></IconButton>
        <a className="icon" title="Settings" aria-current={current==='settings'?'page':undefined} aria-label="Settings" href="#/settings"><Settings2 size={20}/></a>
      </div>
    </div>
  </header>
}
function Overlay({data,close}) {
  if(data.kind==='pace')return <PaceDialog close={close}/>
  if(data.kind==='lookup') return <Suspense fallback={<Dialog title="Glossary" close={close}><p>Opening definitions…</p></Dialog>}>
    <Lookup topic={data.topic} query={data.query} close={close}/>
  </Suspense>
  if(data.kind==='search') return <Suspense fallback={<Dialog title="Find an activity" close={close}><p>Opening search…</p></Dialog>}>
    <SearchPanel close={close}/></Suspense>
  if(data.kind==='date') return <PlanEditor date={data.date} close={close}/>
  return <Dialog title={data.title} close={close}>
    <p>{data.message}</p>
    <div className="row wrap">
      {data.resume&&<Button href="#/session" onClick={close}>Resume session</Button>}
      <Button variant={data.resume?'secondary':'primary'} onClick={()=>{close();data.ok()}}>{data.action||'Continue'}</Button>
      <Button variant="plain" onClick={close}>Cancel</Button>
    </div>
  </Dialog>
}

function App(){
  const {state:s,error,day,recovery}=useSyncExternalStore(store.subscribe,store.get)
  const [hash,setHash]=useState(location.hash)
  const [overlay,modal]=useState(null)
  const [warning,warn]=useState('')
  const [section='',id='',detail='']=hash.replace(/^#\/?/,'').split('/')
  const page=pages.find(([slug,,,,related])=>slug===section||related.includes(section))
  const [current,label,,Page]=page||[]
  const View=section==='day'?Today:Page
  const main=useRef(null)
  const first=useRef(true)
  const change=store.change
  const calendar=useMemo(()=>route(s.profile,day),[s.profile,day])
  const today=useMemo(()=>plan(s,calendar,catalog),[s,calendar])
  const pace=usePace(today,s)
  const [intent,remember]=useState(()=>routeIntent(day))
  const recallDate=section==='recall'&&detail&&calendar.days.find(d=>d.date===detail)?.date
  const sessionDate=section==='session'&&s.active?.plannedFor&&calendar.days.find(d=>d.date===s.active.plannedFor)?.date
  const followed=recallDate||sessionDate||intent
  const away=followed&&followed!==day&&calendar.days.find(d=>d.date===followed)
  const follow=useMemo(()=>away?plan(s,calendar,catalog,away):today,[s,calendar,away,today])
  function followDate(date='') {
    remember(date)
    try {
      if(date&&date!==day) sessionStorage.setItem(intentKey,JSON.stringify({date,today:day}))
      else sessionStorage.removeItem(intentKey)
    } catch {}
  }
  useEffect(()=>{
    if(recallDate||sessionDate)followDate(recallDate||sessionDate)
    else if(!section||(['learn','labs','review','route','practice','settings'].includes(section)&&!id)||!away) followDate()
  },[section,id,recallDate,sessionDate,day,s.profile.goal,s.profile.priority])
  const previousDay=useRef(day)
  useEffect(()=>{
    if(previousDay.current!==day) followDate()
    previousDay.current=day
  },[day])
  function start(options,onStarted) {
    function attempt(replace) {
      try {
        const updated=change(prev=>{
          if(replace&&prev.active?.id===s.active?.id) prev={...prev,active:null}
          return begin(prev,options)
        })
        if(updated.active) {
          onStarted?.()
          go('session')
        }
      }catch(e){warn(e.message)}
    }
    if(!s.active) attempt(false)
    else modal({kind:'confirm',title:'You have an open session',message:s.active.title+' is saved. Starting over removes this session’s unfinished answers.'+
      (s.active.deadline?' The timer is still running.':''),resume:true,action:'Start a new session',ok:()=>attempt(true)})
  }
  useLayoutEffect(()=>{
    // A link may be followed as soon as the first frame appears. Reconcile
    // the hash after subscribing and when the browser restores the page.
    const update=()=>change()
    const restore=()=>{setHash(location.hash);update()}
    const sync=e=>{if(e.key===storageKey||e.key===null) update()}
    const visit=()=>{setHash(location.hash);modal(null);warn('');update()}
    const shortcuts=e=>{
      if(store.get().state.profile.shortcuts!==false&&e.key==='/'&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!document.querySelector('dialog[open]')&&
        !/^(?:input|textarea|select)$/i.test(e.target.tagName)&&!e.target.isContentEditable){
        e.preventDefault()
        modal({kind:'search'})
      }
    }
    window.addEventListener('hashchange',visit)
    setHash(location.hash)
    window.addEventListener('storage',sync)
    window.addEventListener('pageshow',restore)
    window.addEventListener('keydown',shortcuts)
    document.addEventListener('visibilitychange',restore)
    const timer=setInterval(update,30000)
    return ()=>{
      clearInterval(timer)
      window.removeEventListener('hashchange',visit)
      window.removeEventListener('storage',sync)
      window.removeEventListener('pageshow',restore)
      window.removeEventListener('keydown',shortcuts)
      document.removeEventListener('visibilitychange',restore)
    }
  },[])
  const deadline=s.active?.deadline
  useLayoutEffect(()=>{
    const root=document.documentElement
    root.classList.toggle('larger',s.profile.large===true)
  },[s.profile.large])
  useEffect(()=>{
    if(!deadline) return
    const handle=setTimeout(()=>change(),Math.max(0,deadline-Date.now()+10))
    return ()=>clearTimeout(handle)
  },[deadline])
  useLayoutEffect(()=>{
    document.title=(label||'Study')+' · Switchyard AZ-400'
    if(!first.current) {
      window.scrollTo(0,0)
      main.current?.focus({preventScroll:true})
    }
    first.current=false
  },[hash])
  useEffect(()=>{
    if(!s.expired) return
    if(section==='session') {modal(null);go('report/'+s.expired)}
    if(section==='report'&&id===s.expired) change(prev=>({...prev,expired:null}))
  },[section,id,s.expired])
  return <Context.Provider value={{s,day,calendar,plan:today,pace,follow,followDate,change,modal,start,section,id,detail,recovery,storageError:error}}>
    <a className="skip" href="#main" onClick={e=>{e.preventDefault();main.current?.focus()}}>Skip to content</a>
    <Header current={current}/>
    <main ref={main} id="main" className={'shell main page-'+(current||'home')} tabIndex={-1}>
      {error&&<Note type="bad" role="alert">{error} {section!=='settings'&&<a href="#/settings" className="link">Open Settings</a>}</Note>}
      {warning&&<Note type="bad" role="alert">{warning}</Note>}
      <OfflineNotice/>
      {pace.clock&&<PaceStrip/>}
      {s.active?.deadline&&section!=='session'?<PaperNotice key={s.active.id} active={s.active}/>:null}
      {away&&section!=='day'&&section!=='session'&&<div className="following split wrap">
        <a className="link" href={'#/day/'+followed}><CalendarDays size={17}/> Following {formatDay(followed,true)} · {away.title}</a>
        <a className="link" href="#/">Return to today <ArrowRight size={16}/></a>
      </div>}
      {s.expired&&<Note role="status">Time expired. <a href={'#/report/'+s.expired}>Review your submitted rehearsal</a></Note>}
      <Suspense fallback={<p role="status">Opening your activity…</p>}>
        {View?<View key={hash}/>:<Empty title="We couldn’t find this activity." to="#/" action="Go to today"/>}
      </Suspense>
    </main>
    {overlay&&<Overlay data={overlay} close={()=>modal(null)}/>}
  </Context.Provider>
}

function Recovery(){
  const [notice,set]=useState('')
  const {state,day,error,recovery}=store.get()
  const save=(original=null)=>{
    try {downloadProgress(state,day,original);set('Download prepared. Keep your file private.')}
    catch(e){set(e.message)}
  }
  return <main className="shell section-pad stack">
    <h1>We couldn’t open this page</h1>
    <p>Reconnect and reopen Switchyard to load this page. You can download your progress first.</p>
    {error&&<Note role="alert" type="bad">{error}</Note>}
    <div className="wrap">
      <Button variant={error?'primary':'secondary'} onClick={()=>save()}>Download backup</Button>
      {recovery!==null&&<Button variant="secondary" onClick={()=>save(recovery)}>Download original file</Button>}
      <Button variant={error?'secondary':'primary'} onClick={()=>{location.hash='#/';location.reload()}}>Reopen Switchyard</Button>
    </div>
    {notice&&<p role="status">{notice}</p>}
  </main>
}
class Boundary extends React.Component {
  state={failed:false}
  static getDerivedStateFromError(){return {failed:true}}
  render() {
    if(this.state.failed) return <Recovery/>
    return this.props.children
  }
}
createRoot(document.getElementById('root')).render(<Boundary><App/></Boundary>)
if(document.readyState==='complete') prepareOffline()
else window.addEventListener('load',prepareOffline,{once:true})
