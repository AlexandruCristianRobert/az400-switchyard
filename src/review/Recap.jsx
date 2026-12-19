import React,{useMemo,useState} from 'react'
import {createPortal} from 'react-dom'
import {ArrowRight,ArrowLeft,BookOpen,CalendarCheck2,Check,ChevronRight,Download,FileText,Lightbulb,Printer,RotateCcw} from 'lucide-react'
import {Button,Crumb,Empty,Inline,Note,Source,RuleNote,useApp,go,jump} from '../base/ui'
import {validDay,formatDay,plus} from '../core/dates.mjs'
import {topicName} from '../core/planner.mjs'
import {downloadFile} from '../base/download'
import {recap,plainReview,titleForRecap} from './recap.mjs'
import './recap.css'

function Printable({report}){
  return createPortal(<article className="recap-paper">
    <header>
      <span>Switchyard &nbsp; / &nbsp; AZ-400</span><strong>{titleForRecap(report.date)}</strong>
    </header>
    <h1>Personal review</h1>
    <p>Cover the answers, explain each decision aloud, then check your reasoning.</p>
    <ol>{report.cards.map(c=><li key={c.key}><b>{c.topic} · {c.concept}</b> {c.prompt}</li>)}</ol>
    <h2>Check your reasoning</h2>
    <ol>{report.cards.map(c=><li key={c.key}>{c.answer}</li>)}</ol>
    <footer>For study before the exam. Keep this sheet outside the testing area.</footer>
  </article>,document.body)
}

function RecapDeck({report}){
  const {s}=useApp()
  const cards=report.cards
  const [results,rate]=useState([])
  const [open,reveal]=useState(false)
  const [i,choose]=useState(0)
  const [notes,set]=useState({})
  const [second,retry]=useState(false)
  const [subset,pick]=useState(null)
  const prompts=subset||cards
  const x=prompts[i]
  const flagged=prompts.filter((_,k)=>results[k]===false)
  function move(to) {
    choose(to)
    reveal(false)
    jump('.recap-anchor')
  }
  function answer(value) {
    rate([...results.slice(0,i),value,...results.slice(i+1)])
    move(i+1)
  }
  function restart(items=null) {
    retry(!!items)
    pick(items)
    rate([])
    set({})
    move(0)
  }
  if(!x)return <section className="panel stack recap-finish">
    <span className="tag"><Check size={16}/>Self-check complete</span>
    <h2 className="recap-anchor" tabIndex={-1}>{flagged.length?flagged.length+' to revisit':'You could explain every decision'}</h2>
    <p>You rated {prompts.length-flagged.length} of {prompts.length} explanations as clear. This check is private and leaves your scores and review dates unchanged.</p>
    {flagged.length>0&&<div>{flagged.map(c=>
      <a className="list-item" href={c.url} key={c.key}><BookOpen size={17}/><span className="flex"><small>{c.action}</small>{c.concept}</span><ChevronRight size={17}/></a>
    )}</div>}
    <div className="wrap">
      {flagged.length>0&&<Button onClick={()=>restart(flagged)}>Repeat these prompts <RotateCcw size={16}/></Button>}
      <Button variant="secondary" onClick={()=>restart()}>Restart the recap</Button>
      <a className="link" href="#/">Return to today <ArrowRight size={16}/></a>
    </div>
  </section>
  const text=notes[x.key]||''
  return <section className="recap-flip panel stack">
    <div className="split wrap"><span className="tag neutral">{second?'Second try':'Prompt'} {i+1} of {prompts.length}</span>
      <small>{x.label} · {formatDay(x.day)}</small></div>
    <div className="recap-slots" aria-hidden="true">
      {prompts.map((c,k)=><i key={c.key} className={k===i?'current':results[k]===false?'repeat':results[k]?'clear':''}/>)}
    </div>
    <header className="stack tight">
      <small>{x.topic} · {topicName(x.topic)}</small>
      <h2 className="recap-anchor" tabIndex={-1}><Inline>{x.prompt}</Inline></h2>
    </header>
    {!open?<div className="stack">
      <label>Say your answer or write it down
        <textarea rows={3} value={text} maxLength={1500} placeholder="What changes the decision? Why?" onChange={e=>set({...notes,[x.key]:e.target.value})}/>
      </label>
      <div className="split wrap">
        {i>0&&<button className="link" onClick={()=>move(i-1)}><ArrowLeft size={16}/>Previous</button>}
        <Button onClick={()=>{reveal(true);jump('.recap-answer')}}>Check my reasoning <ArrowRight size={17}/></Button>
      </div>
    </div>:<>
      {text&&<blockquote className="recap-words">{text}</blockquote>}
      <div className="recap-answer stack" tabIndex={-1}>
        <Note title="Compare with the model" type="good"><Inline>{x.answer}</Inline></Note>
        {x.advice&&<div className="row start"><Lightbulb size={19}/><p><Inline>{x.advice}</Inline></p></div>}
        {x.source?.url&&<div><Source {...x.source}/></div>}
        {x.id&&<RuleNote key={x.id} id={x.id} prompt="Save a rule with the original question"/>}
        {!x.id&&s.notes[x.key]&&<details><summary>My saved rule</summary><p className="recap-words">{s.notes[x.key]}</p></details>}
      </div>
      <hr/>
      <div className="stack tight">
        <h3>Could you explain the deciding clue?</h3>
        <div className="wrap">
          <Button variant="secondary" onClick={()=>answer(false)}>Revisit this</Button>
          <Button onClick={()=>answer(true)}>I explained it <Check size={17}/></Button>
        </div>
      </div>
    </>}
    <small>Your answer and self-rating last only while this recap is open. Saved rules stay in Review.</small>
  </section>
}

function Details({report}){
  const {s,start}=useApp()
  return <section className="panel stack">
    <h2 className="minor-title">Where to practise</h2>
    <div>{report.cards.map(c=><details key={c.key} className="recap-guide">
      <summary>{c.concept}</summary>
      <p>{c.topic} · {topicName(c.topic)}</p>
      <div className="wrap">
        <a href={c.url} className="link">{c.action} <ArrowRight size={16}/></a>
        {c.follow&&<button className="link" onClick={()=>start({ordered:[c.follow],title:c.concept})}>
          {s.records[c.follow]?'Retry the related question':'Try a fresh question'} <ArrowRight size={16}/>
        </button>}
      </div>
    </details>)}</div>
  </section>
}
function Takeaway({report}){
  const {day}=useApp()
  const [message,tell]=useState('')
  const download=()=>{
    try{
      downloadFile('Switchyard-review-'+(report.date||day)+'.txt',plainReview(report),'text/plain;charset=utf-8')
      tell('Your text file is ready. It includes prompts, answers and references.')
    }catch{tell('Your browser blocked the text download. Use Print to save a PDF.')}
  }
  return <section className="recap-take stack">
    <h2 className="minor-title row"><FileText size={20}/>Take a copy</h2>
    <p>One sheet with prompts first and answers below. Personal notes and scores stay off the sheet.</p>
    <div className="wrap">
      <Button variant="secondary" onClick={()=>window.print()}><Printer size={16}/>Print</Button>
      <Button variant="secondary" onClick={download}><Download size={16}/>Save text</Button>
    </div>
    {message&&<small role="status">{message}</small>}
    <small>Use it to study before the exam. Put it away before check-in.</small>
    <Printable report={report}/>
  </section>
}
export default function Recap(){
  const {s,calendar,id,day}=useApp()
  const selected=validDay(id)&&id<=day?id:''
  // Keep the order stable while the learner adds a note to this deck.
  const report=useMemo(()=>recap(s,selected,day),[selected,day,s.active,s.records,s.history,s.done,s.oral,s.syntax,s.drafts])
  const next=calendar.days.find(d=>d.date===plus(day,1))
  const selector=selected&&!report.days.includes(selected)?[selected,...report.days]:report.days
  return <>
    <Crumb parent="Review" href="#/review" end={<a className="link" href="#/history">Results<ArrowRight size={16}/></a>}>Personal recap</Crumb>
    <div className="stack loose">
      <div className="split wrap">
        <div className="stack tight"><h1>Personal recap</h1><p>Explain a decision from memory before you read the answer.</p></div>
        <label className="recap-select">Choose a study day
          <select value={selected} onChange={e=>go('recap'+(e.target.value?'/'+e.target.value:''))}>
            <option value="">All study days</option>
            {selector.map(d=><option key={d} value={d}>{titleForRecap(d)}{d===day?' · Today':''}</option>)}
          </select>
        </label>
      </div>
      {!report.cards.length?
        <Empty title="No completed decisions here yet" to={selected&&report.days.length?'#/recap':'#/'} action={selected&&report.days.length?'Review all days':'Return to today'}>
          Complete a set of questions, a recall card or a practical exercise. Anything in an open question set stays hidden.
        </Empty>:
        <div className="recap-layout">
          <div className="stack loose">
            <RecapDeck key={selected+'-'+report.cards.map(c=>c.key).join(',')} report={report}/>
            <Details report={report}/>
          </div>
          <aside className="stack">
            <section className="recap-stats panel stack">
              <small>{titleForRecap(selected)}</small>
              <h2 className="minor-title">Why these prompts?</h2>
              <p>Missed decisions come first. Guesses, assisted work and saved rules also influence this short list.</p>
              <dl>
                {report.answered>0&&<>
                  <div><dt>Correct decisions</dt><dd>{report.correct} / {report.answered}</dd></div>
                  <div><dt>Right but unsure</dt><dd>{report.uncertain}</dd></div>
                  <div><dt>Confident misses</dt><dd>{report.confidentMiss}</dd></div>
                </>}
                {!!report.practicals&&<div><dt>Practical activities</dt><dd>{report.practicals}</dd></div>}
                {!!report.oral&&<div><dt>Recall cards</dt><dd>{report.oral}</dd></div>}
                {!!report.syntax&&<div><dt>YAML entries</dt><dd>{report.syntax}</dd></div>}
              </dl>
              <small>Based on the latest saved result per question or activity{selected?' for this date':''}. Open questions and blanks are excluded.</small>
            </section>
            <Takeaway report={report}/>
            {next&&<a href={'#/day/'+next.date} className="recap-next">
              <CalendarCheck2 size={20}/><span><small>Tomorrow · {formatDay(next.date)}</small>{next.title}</span><ChevronRight size={17}/>
            </a>}
          </aside>
        </div>}
    </div>
  </>
}
