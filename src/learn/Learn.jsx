import React,{useEffect,useMemo,useRef,useState,lazy,Suspense} from 'react'
import {ArrowRight,ArrowUpRight,AudioLines,BookOpen,CalendarCheck,Check,ChevronRight,Clock3,CornerDownRight,ExternalLink,FileSearch2,Files,Filter,Film,FlaskConical,Headphones,Lightbulb,MessageSquare,Mic,Pause,Play,Search,Square,SquareCode,Volume2,X} from 'lucide-react'
import {LookupButton} from '../base/ui'
import {Crumb,Time,Heading,Tabs,IconButton,Button,Note,Next,Snippet,Sources,Source,Inline,useApp,AudioClip,jump,RuleNote,Empty} from '../base/ui'
import {topicName,catalog,incidents,challenges} from '../core/catalog.mjs'
import {topicOrder} from '../core/route.mjs'
import {domains,topics,lessonBy} from '../core/questions.mjs'
import {mark,setDraft} from '../core/state.mjs'
import {formatDay,clockText} from '../core/dates.mjs'
import Incident from './Incident'
import Recall from './Recall'
import CardReview from './CardReview'
import {links} from './links.mjs'
import './learn.css'

const Glossary=lazy(()=>import('./Glossary'))
const Objectives=lazy(()=>import('./Objectives.jsx'))
export function useMedia(){
  const [media,set]=useState(null)
  useEffect(()=>{
    let current=true
    fetch('./media/clips.json').then(r=>{
      if(!r.ok) throw Error()
      return r.json()
    }).then(data=>{if(current)set(data)}).catch(()=>{if(current)set([])})
    return ()=>{current=false}
  },[])
  return media
}
export function TopicFilter({domain,choose,query,search,label='Search topics'}) {
  return <div className="learning-filters">
    <div className="filter-field"><Search size={18}/><input aria-label={label} type="search" placeholder={label} value={query} onChange={e=>search(e.target.value)}/></div>
    <select value={domain} onChange={e=>choose(e.target.value)} aria-label="Exam domain">
      <option value="">All exam domains</option>
      {domains.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}
    </select>
  </div>
}
function Library() {
  const {s,id,calendar}=useApp()
  const [domain,choose]=useState('')
  const [query,search]=useState('')
  const showCases=id==='cases',recall=id==='audio'
  const matches=topicOrder.filter(t=>{
    const story=catalog.stories[t],l=lessonBy[t]
    return (!domain||t[0]===domain)&&[t,topicName(t),story?.title,story?.brief,l.title,l.intro,l.example.title,l.steps.map(x=>x.title).join(' ')]
      .join(' ').toLowerCase().includes(query.trim().toLowerCase())
  })
  const title=showCases?'Investigate a release':recall?'Recall from memory':'Learn by topic'
  const description=showCases?'Read four files, cite evidence and explain three decisions. Each case ends with a new constraint.':
    recall?'Hear or read a question. Give yourself time to think before you check the explanation.':'Start with a short guide, then apply it to a real engineering decision.'
  return <>
    <Heading title={id==='watch'?'Watch a worked example':id==='terms'?'DevOps glossary':title}
      description={['watch','terms'].includes(id)?null:description}/>
    <Tabs active={id||'#/learn'} links={links} label="Learning library"/>
    {id==='watch'?<Videos/>:id==='terms'?<Suspense fallback={<p>Loading terms…</p>}><Glossary/></Suspense>:
      <div className="library">
        <TopicFilter {...{domain,choose,query,search}} label={showCases?'Search investigations':'Search by topic or number'}/>
        {!matches.length&&<Empty title="No matching topics.">Try another name or exam domain.</Empty>}
        <div className="topic-list">
          {matches.map(t=>{
            const story=catalog.stories[t],l=lessonBy[t]
            const row=s.done['incident/'+t]
            const solving=!!s.drafts['incident/'+t]&&!row
            const read=s.done['guide/'+t]
            const n=l.recall.filter((_,i)=>s.oral[t+'-'+i]?.right).length
            const path=showCases?'investigate':recall?'recall':'guide'
            const suggested=calendar.today.topics.includes(t)
            return <article key={t} className="topic-entry">
              <a className="topic-main" href={'#/'+path+'/'+t}>
                <span className="subject-id">{t}</span>
                <span>
                  <span className="row wrap"><strong>{showCases?story?.title:recall?topicName(t):l.title}</strong>
                    {suggested&&<span className="tag">Today</span>}</span>
                  <small>{showCases?story?.brief:recall?l.recall.length+' questions · '+n+' marked recalled':topicName(t)}</small>
                </span>
              </a>
              <div className="topic-flags">
                {!showCases&&!recall?<><a className="link" href={'#/investigate/'+t}>{row?<Check size={16}/>:<FileSearch2 size={16}/>}{row?'Case complete':solving?'Resume case':'Investigate'}</a>
                  <a className="link" href={'#/recall/'+t}><AudioLines size={16}/>Recall</a></>:
                  <a className="link" href={'#/guide/'+t}><BookOpen size={16}/>Guide</a>}
                {showCases&&row?<span className="tag">{row.hits}/3 unaided</span>:read&&!recall?<span className="tag neutral">Read</span>:null}
              </div>
            </article>
          })}
        </div>
      </div>
    }
  </>
}
function Guide({lesson:l}) {
  const {s,change,start,detail}=useApp()
  const id=l.theme
  const story=catalog.stories[id]
  const key='guide/'+id
  const d=s.drafts[key]||{index:0}
  const [arrived,setArrived]=useState(/^\d+$/.test(detail)&&l.steps[Number(detail)-1]?Number(detail)-1:null)
  const index=arrived??d.index??0
  const item=l.steps[index]
  const last=index===l.steps.length-1
  const media=useMedia()
  const clip=media?.find(x=>x.theme===id)
  const related=challenges.filter(c=>c.topic===id)
  const save=patch=>{
    setArrived(null)
    change(p=>setDraft(p,key,{...d,index,...patch},{url:'#/guide/'+id,title:l.title}))
  }
  const showExample=()=>{save({example:true});jump('.worked-example h3')}
  const visited=s.done[key]
  return <article>
    <Crumb parent="Learn" href="#/learn" end={<div className="wrap"><LookupButton topic={id}/><Time value={8}/></div>}>{id} · {topicName(id)}</Crumb>
    <Heading title={l.title} description={l.intro}><AudioClip src={'./audio/'+id+'.mp3'} label="Listen to guide"/></Heading>
    <div className="wide-narrow">
      <div className="stack loose">
        <section className="guide panel stack">
          <div className="split"><h2>Work through it</h2><small>Step {index+1} of {l.steps.length}</small></div>
          <div role="group" aria-label="Guide steps" className="guide-steps">
            {l.steps.map((step,i)=><button onClick={()=>save({index:i})} key={i} aria-pressed={i===index}>
              <span>{i+1}</span>{step.title}</button>)}
          </div>
          <div className="guide-step stack tight" aria-live="polite">
            <h3>{item.title}</h3>
            <p><Inline>{item.body}</Inline></p>
          </div>
          <div className="split wrap">
            <Button disabled={!index} variant="plain" onClick={()=>save({index:index-1})}>Back</Button>
            {!last?<Button onClick={()=>save({index:index+1})}>Next step <ArrowRight size={17}/></Button>:
              <Button onClick={showExample}>Try the example <ArrowRight size={17}/></Button>}
          </div>
        </section>
        <section className="worked-example panel stack">
          <h3 tabIndex={-1}>{l.example.title}</h3>
          <Snippet text={l.example.code} lines={true}/>
          <p>What would happen here? Explain the order of events before you compare.</p>
          <Button variant="secondary" onClick={()=>save({example:!d.example})} aria-expanded={!!d.example}>
            {d.example?'Hide explanation':'Reveal explanation'}
          </Button>
          {d.example&&<div className="stack" aria-live="polite">
            <p><Inline>{l.example.explanation}</Inline></p>
            <Note type="hint" title="Watch for this"><Inline>{l.trap}</Inline></Note>
          </div>}
          <Sources list={[{label:'Product documentation',url:l.source},...(story?.sources||[])]}/>
          {visited?<span role="status" className="tag"><Check size={15}/>Marked read on {formatDay(visited.day)}</span>:
          <Button onClick={()=>change(prev=>mark(prev,key))}><Check size={18}/>Mark as read</Button>}
        </section>
        {visited&&<Next current={key}/>}
      </div>
      <aside className="stack loose">
        {story&&<div className="panel guide-story stack">
          <div className="row"><FileSearch2 size={20}/>Investigation</div>
          <h2>{story.title}</h2><p>{story.brief}</p>
          <Button href={'#/investigate/'+id}>Open case <ArrowRight size={16}/></Button>
        </div>}
        <div className="guide-more">
          <h3>Practise this</h3>
          <a className="list-item" href={'#/objectives/'+id}><Files size={18}/><span>Find a specific exam objective</span><ChevronRight size={16}/></a>
          {related.map(c=><a className="list-item" key={c.id} href={'#/lab/'+c.id}><SquareCode size={18}/><span>{c.title}<small>{c.platform||'YAML'} · {c.minutes} min</small></span><ChevronRight size={16}/></a>)}
          <a className="list-item" href={'#/recall/'+id}><Headphones size={18}/><span>Explain it from memory</span><ChevronRight size={16}/></a>
          <button className="list-item" onClick={()=>start({topic:id,limit:5,title:topicName(id)})}><Check size={18}/><span>Try five questions</span><ChevronRight size={16}/></button>
          <a className="list-item" href={'#/learn/terms/'+id}><BookOpen size={18}/><span>Look up the terms</span><ChevronRight size={16}/></a>
          {clip&&<a href={'#/video/'+clip.id} className="clip-side">
            <img src={'./media/'+clip.id+'.jpg'} alt=""/><span><Play size={16}/>{clip.title}</span></a>}
        </div>
      </aside>
    </div>
  </article>
}
function Videos({selected}){
  const media=useMedia()
  if(!media) return <p role="status">Loading video list…</p>
  if(!media.length) return <Empty title="Connect to load videos." to="#/learn" action="Read a guide"/>
  const active=media.find(c=>c.id===selected)
  if(selected&&!active) return <Empty title="Clip unavailable" to="#/learn/watch" action="See videos"/>
  if(active) return <Player active={active} media={media}/>
  return <section className="grid-3 clip-grid">
    {media.map(c=><a className="clip-side" key={c.id} href={'#/video/'+c.id}>
      <img src={'./media/'+c.id+'.jpg'} alt=""/>
      <span><Play size={15}/>{c.title}</span><small>{clockText(Math.round(c.duration))} · {topicName(c.theme)}</small>
    </a>)}
  </section>
}
function Player({active:c,media}) {
  const {s,change}=useApp()
  const [problem,set]=useState(false)
  const url='./media/'+c.id
  return <>
    <Crumb parent="Videos" href="#/learn/watch">{c.theme} · {topicName(c.theme)}</Crumb>
    <Heading title={c.title}/>
    <div className="wide-narrow">
      <div className="stack">
        <video className="film" aria-label={c.title} controls playsInline preload="metadata" poster={url+'.jpg'} onError={()=>set(true)}
          onPlay={()=>window.dispatchEvent(new CustomEvent('sy:play'))} onEnded={()=>change(prev=>mark(prev,'video/'+c.id))} src={url+'.mp4'}>
          <track kind="captions" label="English" srcLang="en" src={url+'.vtt'}/>
        </video>
        {problem&&<Note type="hint">Video unavailable. Try the audio or transcript below.</Note>}
        <div className="split wrap">
          <AudioClip src={url+'.mp3'} label="Listen to audio"/>
          <Source label="Documentation" url={c.source}/>
        </div>
        <details className="panel"><summary>Transcript</summary><p className="literal">{c.transcript}</p></details>
      </div>
      <aside className="stack">
        <div className="panel stack">
          <p>{c.description}</p>
          <Button href={'#/investigate/'+c.theme}>Apply it in a case <ArrowRight size={16}/></Button>
          <a className="link" href={'#/guide/'+c.theme}>Read the full guide</a>
        </div>
        <div><h2 className="minor-title">More videos</h2>
          {media.filter(x=>x.id!==c.id).map(x=><a className="list-item" key={x.id} href={'#/video/'+x.id}>
          <Play size={15}/><span>{x.title}</span>{s.done['video/'+x.id]&&<Check size={15}/>}</a>)}
        </div>
      </aside>
    </div>
  </>
}

export default function Learn() {
  const {id,section}=useApp()
  if(['objectives','briefs','brief'].includes(section)) return <Objectives/>
  if(section==='learn') return <Library/>
  if(section==='video') return <Videos selected={id}/>
  if(section==='recall'&&id==='due') return <CardReview/>
  const lesson=lessonBy[id]
  if(!Object.hasOwn(lessonBy,id)||!lesson) return <Empty title="Topic unavailable" to="#/learn" action="Find another topic"/>
  if(section==='investigate') return <Incident story={catalog.stories[id]}/>
  if(section==='recall') return <Recall lesson={lesson}/>
  return <Guide lesson={lesson}/>
}
