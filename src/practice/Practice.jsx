import React,{lazy,useState} from 'react'
import {ArrowRight,ChevronRight,Clock3,History,Shuffle,Timer,SlidersHorizontal,Users,Check,ArrowUpRight,Bookmark,RotateCcw} from 'lucide-react'
import {Button,Heading,Source,Time,Tabs,Empty,Note,go,useApp,Inline,Crumb,BookmarkButton} from '../base/ui'
import {questions as catalogQuestions} from '../core/planner.mjs'
import {related} from '../coach/index.mjs'
import {Exhibit} from './Question'
import {topics,topicBy,domains,formNames,selectQuestions,questions,cases} from '../core/questions.mjs'
import {weak} from '../core/memory.mjs'
import {formatDay,duration} from '../core/dates.mjs'
import {official} from '../core/route.mjs'
import Session,{Paper} from './Session'
import Report from './Report'
import Rehearsals from './Rehearsals.jsx'
import './practice.css'

const kinds=[['single','Single answer'],['multiple','Select several'],['match','Matching'],['sequence','Put in order']]
const LookupMenu=lazy(()=>import('../reference/Menu.jsx'))
const LookupDrill=lazy(()=>import('../reference/Drill.jsx'))
const tabs=[['#/practice','Sets',''],['#/practice/cases','Case studies','cases'],['#/practice/papers','Timed rehearsals','papers'],
  ['#/practice/reference','Reference drills','reference'],['#/review/peer','Peer review','peer']]
function Custom({initial}) {
  const {s,start}=useApp()
  const [scope,setScope]=useState(initial||'')
  const [kind,pick]=useState('')
  const [level,setLevel]=useState('')
  const [limit,edit]=useState(10)
  const [unseen,fresh]=useState(false)
  const topic=scope.includes('.')?scope:''
  const domain=topic?'':scope
  const options={topic,domain,kind,level,limit,unseen}
  const total=selectQuestions(s.records,{...options,limit:500},()=>0).length
  const count=Math.min(limit,total)
  const title=topic?topicBy[topic].name:domains.find(x=>x.id===domain)?.name||'Mixed practice'
  return <section className="panel stack custom">
    <h2>Make a practice set</h2>
    <div className="grid-2">
      <label>Domain or skill
        <select value={scope} onChange={e=>setScope(e.target.value)}>
          <option value="">All domains</option>
          <optgroup label="Domains">
            {domains.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}
          </optgroup>
          {domains.map(x=><optgroup label={x.name} key={x.id}>
            {topics.filter(t=>t.domain===x.id).map(t=><option key={t.id} value={t.id}>{t.id} · {t.name}</option>)}
          </optgroup>)}
        </select>
      </label>
      <label>Format
        <select value={kind} onChange={e=>pick(e.target.value)}>
          <option value="">All formats</option>
          {kinds.map(([id,label])=><option value={id} key={id}>{label}</option>)}
        </select>
      </label>
      <label>Difficulty
        <select value={level} onChange={e=>setLevel(e.target.value)}>
          <option value="">Both levels</option>
          <option value="core">Core concepts</option>
          <option value="challenge">Harder scenarios</option>
        </select>
      </label>
      <label>Set size
        <select value={limit} onChange={e=>edit(+e.target.value)}>
          {[3,5,10,15,20,30,40].map(n=><option value={n} key={n}>Up to {n} questions</option>)}
        </select>
      </label>
    </div>
    <label><input type="checkbox" checked={unseen} onChange={e=>fresh(e.target.checked)}/> Only questions I haven’t tried</label>
    <div className="split wrap">
      <Button disabled={!count} onClick={()=>start({...options,title})}><Shuffle size={18}/>{count?'Start '+count+' question'+(count===1?'':'s'):'No matches'}</Button>
      <small role="status">{count?duration(count*2)+' estimated · '+total+' available':'Change a filter to find a set.'}</small>
    </div>
    <small>New questions come first. Mark each answer with your confidence to help plan the next review. Timed papers have their own questions.</small>
  </section>
}

function Sets({initial}) {
  const {s,start}=useApp()
  const placement=s.history.find(h=>h.form==='placement')
  const focus=weak(s)[0]
  return <div className="wide-narrow sets">
    <Custom initial={initial}/>
    <aside className="stack">
      <article className="feature-set">
        <img src="./images/snow.webp" width="1600" height="600" alt=""/>
        <div className="stack">
          {placement?<><div className="stack tight">
            <small>{focus?'Try this next':'Mixed set'}</small>
            <h3>{focus?.name||'Switch between domains'}</h3>
            <p>{focus?'Practise the topic that needs the most attention in your latest answers.':'Decide which rule applies without a topic label.'}</p>
          </div>
          <Button onClick={()=>start({topic:focus?.id,title:focus?.name||'Mixed practice',limit:5})}>Start 5 questions <ArrowRight size={17}/></Button>
          <a className="link" href={'#/report/'+placement.id}>Starting check results <ChevronRight size={16}/></a></>:
          <><div className="stack tight"><h3>Find your starting point</h3>
            <p>Ten decisions across five domains. Take about 20 minutes to find out what to study first.</p></div>
          <Button onClick={()=>start({form:'placement'})}>Start check <ArrowRight size={17}/></Button></>}
        </div>
      </article>
      <div>
        <a className="list-item" href="#/practice/papers"><Timer size={21}/><span>Timed rehearsals<small>Two 80-minute papers</small></span><ChevronRight size={18}/></a>
        <a className="list-item" href="#/bookmarks"><Bookmark size={20}/><span>Bookmarked questions<small>{s.saved.length} saved</small></span><ChevronRight size={18}/></a>
      </div>
    </aside>
  </div>
}
function Cases() {
  const {s,start}=useApp()
  return <div className="grid-3">
    {cases.map(c=>{
      const key='case/'+c.id
      const prior=s.history.find(h=>h.key===key)
      return <article className="case-card" key={c.id}>
        <img loading="lazy" src={'./cases/'+c.id+'.webp'} width="800" height="340" alt=""/>
        <div className="stack">
          <div className="split"><span className="tag neutral">{c.focus}</span><Time value={12}/></div>
          <h2 className="minor-title">{c.title}</h2>
          <p>{c.brief}</p>
          <div className="split wrap">
            <Button variant="secondary" onClick={()=>s.active?.key===key?go('session'):start({key,ordered:c.ids,title:c.title})}>
              {s.active?.key===key?'Resume':prior?'Retry':'Start'} case <ArrowRight size={17}/>
            </Button>
            {prior?<a className="link" href={'#/report/'+prior.id}>Last result {prior.hits}/6</a>:<small>6 decisions</small>}
          </div>
        </div>
      </article>
    })}
  </div>
}
function Papers() {
  const {s,calendar}=useApp()
  return <div className="stack loose">
    {s.history.some(r=>r.deadline)&&<a className="link" href="#/practice/rehearsals">Compare rehearsals and check your pace <ArrowRight size={17}/></a>}
    <div className="grid-2">
      {['a','b'].map(id=>{
        const last=s.history.find(h=>h.form===id)
        const date=calendar.days.find(d=>d.id===id&&!d.short)?.date
        return <article key={id} className="panel stack paper-ticket">
          <div className="split"><span className="tag">{last?'Attempted':s.active?.form===id?'In progress':'Fresh paper'}</span>
            {date&&<small>Planned for {formatDay(date)}</small>}</div>
          <h2>{formNames[id]}</h2>
          <p>40 questions, including four case studies with four questions each. All five domains are represented.</p>
          <div className="wrap">
            <Button href={'#/paper/'+id}>View paper details <ArrowRight size={17}/></Button><Time value={80}/>
          </div>
          {last&&<a href={'#/report/'+last.id} className="link">Last result · {last.hits}/{last.rows.length}<ArrowRight size={16}/></a>}
        </article>
      })}
    </div>
    <Note title="Keep a fresh paper for later">Each paper uses different original scenarios. After the first, work through mistakes and explain the rule that changed your answer. Leave a day between the two attempts if possible.</Note>
    <div className="wrap"><Source url={official.assessment}>Microsoft practice assessment</Source><Source url={official.guide}>Skills outline</Source></div>
  </div>
}

function Preview(){
  const {s,detail,start}=useApp()
  const item=catalogQuestions[detail]
  if(item?.group!=='library')return <Empty title="This practice item is unavailable" to="#/practice" action="Choose another activity"/>
  const q=questions[item.id]
  const more=related(item.id,{records:s.records,limit:2}).filter(id=>!s.records[id])
  const prior=s.records[item.id]
  return <>
    <Crumb href="#/practice" parent="Practice" end={<BookmarkButton id={q.id}/>}>Single question</Crumb>
    <Heading title={item.concept} description={item.topic+' · '+topicBy[q.topic].name}/>
    <section className="panel stack">
      <div className="wrap">
        <span className="tag">{kinds.find(([kind])=>kind===q.kind)?.[1]||'Choose an answer'}</span>
        <Time value={2}/>{prior&&<small>Last practised {formatDay(prior.day,true)}</small>}
      </div>
      {q.context&&<p><Inline>{q.context}</Inline></p>}
      <Exhibit data={q.exhibit}/>
      <p><strong><Inline>{q.prompt}</Inline></strong></p>
      <div className="wrap">
        <Button onClick={()=>start({topic:q.topic,title:item.concept,ordered:[q.id]})}>Try this question <ArrowRight size={17}/></Button>
        {more.length>0&&<Button variant="secondary" onClick={()=>start({topic:q.topic,title:item.concept,ordered:[q.id,...more]})}>
          Include {more.length} related {more.length===1?'question':'questions'}
        </Button>}
        <a className="link" href={'#/guide/'+q.topic}>Study the topic</a>
      </div>
    </section>
  </>
}

export default function Practice(){
  const {s,section,id,detail}=useApp()
  if(section==='paper') return <Paper/>
  if(section==='session') return <Session/>
  if(id==='reference'&&detail)return <LookupDrill/>
  if(section==='report') return <Report/>
  if(id==='rehearsals')return <Rehearsals key={detail}/>
  if(id==='item')return <Preview/>
  const initial=Object.hasOwn(topicBy,id)?id:''
  return <>
    <Heading title="Practice" description="Work on a single decision, follow a case or rehearse against the clock.">
      <Button variant="secondary" href="#/history"><History size={17}/>Results</Button>
    </Heading>
    {s.active&&<section className="next split wrap"><div><small>{s.active.deadline?'Timer running':'Saved session'}</small>
      <h2 className="minor-title">{s.active.title} · Question {s.active.index+1} of {s.active.rows.length}</h2></div>
      <Button href="#/session">Resume <ArrowRight size={17}/></Button></section>}
    <Tabs active={initial||!id?'sets':id} label="Practice format" links={tabs.map(([url,label,x])=>[url,label,x||'sets'])}/>
    {id==='papers'?<Papers/>:id==='cases'?<Cases/>:id==='reference'?<LookupMenu/>:<Sets initial={initial}/>}
    <small>These independent exercises use original scenarios. Check Microsoft Learn for the current exam format and objectives.</small>
  </>
}
