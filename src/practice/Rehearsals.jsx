import React,{useState} from 'react'
import {ArrowRight,ArrowLeft,Check,ChartNoAxesCombined,Flag,Clock3,MoveRight,BookOpen,RotateCcw} from 'lucide-react'
import {Button,Heading,Source,Crumb,Note,useApp,Inline,jump} from '../base/ui'
import {official} from '../core/route.mjs'
import {formatDay,localDay,clockText} from '../core/dates.mjs'
import {questions,pct} from '../core/questions.mjs'
import {comparePapers,reportLink,priorityNote} from './rehearsals.mjs'
import PacePlot from './PacePlot'
import {Exhibit} from './Question'
import './rehearsals.css'

const when=r=>formatDay(localDay(r.finished),false,true)
const paper=form=>'Paper '+form.toUpperCase()
const attemptLabel=(r,i)=>[i?'Repeat':'First',when(r),r.hits+'/40'].join(' · ')
const keyFor=items=>items.map(i=>i.report.id+'-'+i.number).join('.')

function Attempt({choice,choose}){
  const {s,calendar}=useApp()
  const {form,result:r,details:d,runs}=choice
  const planned=calendar.days.find(day=>day.id===form&&!day.short)
  const open=s.active?.form===form
  const title=paper(form)
  if(!r)return <article className="panel stack paper-await">
    <div className="split wrap"><h2>{title}</h2><span className="tag neutral">{open?'In progress':'Unused'}</span></div>
    <p>{open?'Submit this paper before comparing it. Your answers stay hidden until then.':
      'Keep this set of 40 decisions fresh until your next rehearsal.'}</p>
    <div className="wrap">
      {open?<Button href="#/session">Resume paper</Button>:<Button variant="secondary" href={'#/paper/'+form}>Paper details <ArrowRight size={16}/></Button>}
      {planned&&<small>Scheduled · {formatDay(planned.date,true)}</small>}
    </div>
  </article>
  return <article className={'panel attempt-panel stack form-'+form}>
    <div className="split wrap">
      <h2>{title}</h2>
      {runs.length===1?<small>{when(r)} · First attempt</small>:<select aria-label={'Attempt for '+title} value={r.id} onChange={e=>choose(e.target.value)}>
        {runs.map((run,i)=><option value={run.id} key={run.id}>{attemptLabel(run,i)}</option>)}
      </select>}
    </div>
    <div className="attempt-mark row wrap">
      <strong>{d.hits}<span> / {d.count}</span></strong>
      <span className="tag">{d.percent}%</span><span className="row"><Clock3 size={15}/>{clockText(Math.round(choice.elapsed*60))}</span>
      {r.automatic&&<span className="tag warm">Time expired</span>}
    </div>
    <div className="attempt-metrics">
      <span><b>{d.blind}</b> Confident misses</span>
      <span><b>{d.unsureRight}</b> Unsure but correct</span>
      <span><b>{d.blanks}</b> Incomplete</span>
    </div>
    {!choice.attempted&&<small>No complete answers. The report shows the submission, but it does not count as a finished study task.</small>}
    <div className="wrap">
      <a className="link" href={reportLink(r)}>View {title} result <ArrowRight size={16}/></a>
      {choice.left>0&&choice.attempted?<a className="link" href={reportLink(r)+'/review'}>{choice.left} to review <ArrowRight size={16}/></a>:
        choice.attempted&&<small><Check size={16}/> No outstanding review</small>}
    </div>
  </article>
}

function ByDomain({scores}) {
  return <section className="panel stack comparison-scores">
    <h2>By exam domain</h2>
    <small>Each question counts once. Use the fractions to judge how much evidence a topic has.</small>
    {scores.map(({id,name,weight,counts})=><div key={id} className="domain-pair stack tight">
      <div className="split wrap"><h3>{name}</h3><small>{weight} of exam</small></div>
      {counts.map((d,i)=>d&&<div className={'paired-meter form-'+(i?'b':'a')} key={i}>
        <strong>{i?'B':'A'}</strong>
        <div aria-hidden="true"><i style={{width:pct(d.hits,d.total)+'%'}}/></div>
        <span>{d.hits} / {d.total}</span>
      </div>)}
    </div>)}
    <Source url={official.guide}>Microsoft’s current skills outline</Source>
  </section>
}

function ItemLink({item}) {
  return <a className="answer-jump" href={reportLink(item.report,item.number)}>
    {paper(item.form)} · Q{item.number}
  </a>
}
function Patterns({repeats,reasons,both,available}){
  const reasonCount=reasons.reduce((n,r)=>n+r.items.length,0)
  const first=available.find(p=>p.attempted&&p.details.review)
  return <div className="grid-2">
    {both?<section className="panel stack repeated-topics">
      <h2>Missed on both papers</h2>
      {repeats.length?<><p>These topics had at least one incorrect answer on each paper. The questions differ. Blanks and correct guesses are excluded.</p>
        <div>{repeats.map(t=><div className="repeat-group" key={t.id}>
          <div className="stack tight">
            <h3>{t.name}</h3>
            <div className="wrap">{t.misses.map(x=><ItemLink key={x.row.id} item={x}/>)}</div>
          </div>
        </div>)}</div></>:<p>No topic has a wrong, completed answer on both of these attempts. Review any blanks or uncertain choices separately.</p>}
    </section>:<section className="panel stack">
      <h2>Before the next attempt</h2>
      <p>Pick one difficult decision. State the requirement that mattered most and explain why it ruled out the closest alternative.</p>
      <p>When both papers have answers, this space shows the topics you missed on each one.</p>
      <a className="link" href="#/notes">Read my rules <ArrowRight size={16}/></a>
    </section>}
    <section className="panel stack reason-report">
      <h2>What got in the way?</h2>
      {reasonCount?<>
        <p>You marked {reasonCount} {reasonCount===1?'decision':'decisions'} across these attempts. Open a reason to review those answers and try a different approach.</p>
        <div>
          {reasons.map(c=><details key={c.id}>
            <summary>{c.label} · {c.items.length}</summary>
            <p>{c.action}</p>
            <div className="wrap">{c.items.map(x=><ItemLink key={x.row.id} item={x}/>)}</div>
          </details>)}
        </div>
      </>:<><p>In a paper review, open the explanation for a miss, guess or flag. Select the main reason you had trouble. Your choices appear here.</p>
        {first&&<a className="link" href={reportLink(first.result)+'/review'}>Review {paper(first.form)} <ArrowRight size={15}/></a>}
      </>}
    </section>
  </div>
}

function RecallDeck({items,resolved}) {
  const {s,calendar,start}=useApp()
  const [index,show]=useState(0)
  const [revealed,reveal]=useState(false)
  const [done,finish]=useState(false)
  const item=items[index]
  const light=['exam','final','past'].includes(calendar.today.id)
  if(!item)return <Note type="good" title="No follow-up decisions here">
    {resolved?'You’ve since answered the marked decisions confidently.':'No marked decisions from an answered paper need attention.'} Try a short check from memory on another day.
  </Note>
  const {tip,row}=item
  const q=questions[row.id]
  const next=i=>{
    reveal(false)
    finish(i===items.length)
    show(i===items.length?0:i)
    jump('.recall-prompt')
  }
  const fresh=items.filter(x=>x.fresh).map(x=>x.fresh)
  return <section className="recall-prompt panel stack" tabIndex={-1} aria-label="Follow-up practice">
    <div className="split wrap">
      <div className="wrap">
        <span className="tag">{light?'From your paper':'Changed scenario'}</span>
        {!done&&<small>{index+1} of {items.length} · {paper(item.form)} · Q{item.number}</small>}
      </div>
      <small>Speak or think through the answer · No score</small>
    </div>
    {done?<div className="stack">
      <h2>Keep one rule for next time</h2>
      <p>State which detail would change your decision. Your original results and review dates are unchanged.</p>
      <div className="wrap">
        {!light&&fresh.length>0&&!s.active&&<Button onClick={()=>start({ordered:fresh,title:'After the rehearsal'})}>
          Try {fresh.length} new {fresh.length===1?'question':'questions'} <ArrowRight size={16}/>
        </Button>}
        <Button variant="secondary" href="#/recap">Personal recap</Button>
        <button className="link" onClick={()=>next(0)}><RotateCcw size={16}/> Start over</button>
      </div>
    </div>:<>
      <div className="recall-lead stack tight">
        <h2>{item.name}</h2>
        <div className="wrap"><span><Flag size={14}/> {priorityNote(item)}</span>
          {item.repeated&&<span>Topic missed on both papers</span>}</div>
      </div>
      {light&&q.context&&<p><Inline>{q.context}</Inline></p>}
      {light&&<Exhibit data={q.exhibit}/>}
      <p className="prompt-text"><Inline>{light?q.prompt:tip.check.prompt}</Inline></p>
      {light&&<small>Explain which requirement controls this choice. You can reopen the full question below.</small>}
      {revealed&&<div className="reasoning stack tight" role="status">
        <h3>{tip.concept}</h3>
        <p><Inline>{light?q.rule:tip.check.answer}</Inline></p>
        {tip.advice!==(light?q.rule:tip.check.answer)&&<p><Inline>{tip.advice}</Inline></p>}
        {!light&&<a className="link" href={tip.url}>{tip.action} <ArrowRight size={16}/></a>}
      </div>}
      <div className="wrap">
        {index>0&&<Button variant="secondary" onClick={()=>next(index-1)}><ArrowLeft size={16}/> Previous</Button>}
        {revealed?<Button onClick={()=>next(index+1)}>{index===items.length-1?'Finish recall':'Next decision'} <ArrowRight size={16}/></Button>:
          <Button onClick={()=>reveal(true)}>Show reasoning</Button>}
        <a className="link" href={reportLink(item.report,item.number)}>Open original question <ArrowRight size={16}/></a>
      </div>
    </>}
    {!done&&<details className="recall-order">
      <summary>Why these decisions?</summary>
      <p>These come from your misses, flags and uncertain answers. Missed retries and repeated topics take priority. You get one prompt per topic, up to three topics.</p>
      {!!resolved&&<p>{resolved} skipped because you answered confidently and correctly later.</p>}
    </details>}
  </section>
}

export default function Rehearsals(){
  const {s,detail}=useApp()
  const [selected,select]=useState(()=>{
    const request=s.history.find(h=>h.id===detail&&h.deadline)
    return request?{[request.form]:request.id}:{}
  })
  const {papers,available,scores,repeats,reasons,prompts,resolved}=comparePapers(s,selected)
  const attempted=available.filter(p=>p.attempted)
  return <>
    <Crumb href="#/practice/papers" parent="Timed rehearsals">Compare attempts</Crumb>
    <Heading title="Rehearsal review" description="Compare your results, check your pace and practise the decisions that gave you trouble.">
      <Button variant="secondary" href="#/history"><ChartNoAxesCombined size={17}/>All results</Button>
    </Heading>
    <div className="stack loose">
    {!available.length&&<Note title="Your results will appear here">After you submit a paper, you’ll see your strongest and weakest domains, plus the time you left for review. Try the two papers on different days.</Note>}
    {!!available.length&&<small className="attempt-caption">
      {available.some(x=>x.runs.length>1)?'Choose an attempt for each paper. The comparison starts with your first answered attempt unless you opened a particular report. Retakes use the same questions. ':
        'Each paper has different questions. '}
      Practice percentages cannot predict your Microsoft scaled score. <Source url={official.scoring}>About scoring</Source>
    </small>}
    <div className="grid-2 attempt-pair">
      {papers.map(p=><Attempt key={p.form} choice={p} choose={id=>select({...selected,[p.form]:id})}/>)}
    </div>
    {!!attempted.length&&<RecallDeck key={keyFor(prompts)} items={prompts} resolved={resolved}/>}
    {!!available.length&&<>
      <div className="grid-2 compare-charts"><ByDomain scores={scores}/><PacePlot papers={papers}/></div>
      <Patterns repeats={repeats} reasons={reasons} both={attempted.length===2} available={available}/>
    </>}
    <div className="wrap">
      <Button href="#/"><MoveRight size={16}/>Return to today</Button>
      <a className="link" href="#/recap"><BookOpen size={16}/> Personal recap</a>
    </div>
    </div>
  </>
}
