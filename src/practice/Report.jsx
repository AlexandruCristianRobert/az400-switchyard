import React,{useEffect,useState} from 'react'
import {ArrowRight,ArrowLeft,Check,ChartNoAxesCombined,Flag,BookOpen,Lightbulb,RotateCcw,History,ChevronRight,Clock3,Layers,Eye} from 'lucide-react'
import {Button,Heading,Source,Meter,BookmarkButton,Next,Crumb,Empty,Note,Segments,Inline,LookupButton,useApp,go,jump} from '../base/ui'
import {groups,summary,tagsFor,reflectionKey,reflection,repair,acknowledge,failedRetries} from '../core/results.mjs'
import {questions,topicBy,completeAnswer,isRight,pct} from '../core/questions.mjs'
import {formatDay,localDay,duration} from '../core/dates.mjs'
import {official} from '../core/route.mjs'
import {QuestionBody,ChoiceInput,Exhibit} from './Question'
import Speech from '../audio/Speech'
import {coachRow,coaching,related} from '../coach/index.mjs'
import {causes,setCause} from '../core/reflection.mjs'
import {compareLink} from './rehearsals.mjs'
import {catchupTitle} from '../learn/catchup.mjs'

function DomainScores({scores,previous}) {
  return <section className="stack domain-results">
    <h2>By domain</h2>
    <div className="stack">
      {scores.map(({id,name,hits,total})=>{
        const prior=previous?.scores.find(x=>x.id===id)
        return <div key={id} className="stack tight">
          <div className="split"><span>{name}</span><b>{hits}/{total}</b></div>
          <Meter value={hits} total={total} label={name+' correct'}/>
          {prior&&<small>Other paper · {prior.hits}/{prior.total}</small>}
        </div>
      })}
    </div>
    <small>Each question counts once. With a small sample, use the result to choose what to practise.</small>
  </section>
}

function Suggestion({target:topic,result}) {
  const {s,start}=useApp()
  const [unresolved]=failedRetries(s,result)
  const target=unresolved?topicBy[questions[unresolved.id].topic]:topic
  if(!target) return null
  const row=unresolved||coachRow(result,target.id)
  const tip=coaching(row?.id)
  const original=questions[row?.id]
  const ids=related(row?.id,{exclude:result.rows.map(x=>x.id),records:s.records})
  const reason=unresolved?'You missed this decision on the retry.':!row?'Here’s a skill to revisit.':row.blank?'You left this decision incomplete.':
    !row.right?row.confidence===2?'You were confident about a wrong answer here.':'This decision cost you a point.':
    row.confidence!=null&&row.confidence<2?'You got the right answer but weren’t sure.':'You flagged a decision here.'
  return <article className="stack repair-target">
    <div>
      <small>Suggested follow-up · {row?'Question '+(result.rows.indexOf(row)+1)+' · ':''}{target.id}</small>
      <h2>{tip?.concept||target.name}</h2>
    </div>
    <p>{reason} {tip?<Inline>{tip.advice}</Inline>:'Check the worked example before you try another question.'}</p>
    {original&&<details className="origin-question">
      <summary>Show question {result.rows.indexOf(row)+1}{original.exhibit?' and its exhibit':''}</summary>
      <div className="stack">
        {original.context&&<p><Inline>{original.context}</Inline></p>}
        <Exhibit data={original.exhibit}/>
        <p><strong><Inline>{original.prompt}</Inline></strong></p>
        <ChoiceInput q={original} row={row} disabled showKey/>
      </div>
    </details>}
    {tip?.check&&<div className="transfer-card stack tight">
      <strong>Try a changed scenario</strong><p><Inline>{tip.check.prompt}</Inline></p>
      <details><summary>Check my reasoning</summary><p><Inline>{tip.check.answer}</Inline></p></details>
    </div>}
    <div className="wrap">
      {tip&&<Button href={tip.url} variant="secondary">{tip.action} <ArrowRight size={17}/></Button>}
      {tip?.kind!=='guide'&&<a className="link" href={'#/guide/'+target.id}>Read the guide</a>}
    </div>
    {ids.length>0&&<button className="link" onClick={()=>start({ordered:ids,title:tip.concept})}>
      Try {ids.length} related question{ids.length===1?'':'s'} <ArrowRight size={16}/>
    </button>}
  </article>
}

function MissedRetries({result}) {
  const {s}=useApp()
  const missed=failedRetries(s,result)
  if(!missed.length)return null
  const shown=missed.slice(0,4)
  return <div className="wrap">
    <strong>{missed.length===1?'1 retry missed':missed.length+' retries missed'}</strong>
    <a className="link" href={'#/report/'+result.id+'/retry'}>
      {shown.length===1?'Question ':'Questions '}{shown.map(r=>result.rows.indexOf(r)+1).join(', ')}
      {shown.length<missed.length?' and '+(missed.length-shown.length)+' more':''}<ArrowRight size={16}/>
    </a>
  </div>
}

function TransferNote({result}) {
  const {plan}=useApp()
  const task=plan.tasks.find(t=>t.id==='target'&&!t.completed&&t.options?.pair&&
    result.rows.some(row=>t.options.pair.from===row.id))
  if(task){
    const from=task.options.pair.from
    const i=result.rows.findIndex(row=>row.id===from)
    return <Note title="In today’s plan">
      Question {i+1} · {coaching(from).concept}. Your {task.options.limit}-question practice set starts with a new situation that tests this decision.
      {' '}<a className="link" href={'#/day/'+task.date+'/target'}>Find this set in the plan <ArrowRight size={15}/></a>
    </Note>
  }
  if(!result.pair)return null
  const {from,id}=result.pair
  const fresh=result.rows.find(row=>row.id===id)
  return <Note type={fresh.right?'good':'hint'} title={fresh.right?'Applied in a new situation':'The rule to revisit'}>
    {coaching(from).concept} · {fresh.right?'You answered the changed scenario correctly.':'Review question 1 and compare it with the original decision.'}
    {' '}The original question keeps its own review date.
    <details className="origin-question">
      <summary>Compare the two questions</summary>
      {[from,id].map((qid,i)=><div key={qid} className="stack tight">
        <strong>{i?'Different constraints':'Original question'}</strong>
        {questions[qid].context&&<p><Inline>{questions[qid].context}</Inline></p>}
        <Exhibit data={questions[qid].exhibit}/>
        <p><Inline>{questions[qid].prompt}</Inline></p>
        <p><Inline>{coaching(qid).advice}</Inline></p>
      </div>)}
    </details>
  </Note>
}

function Summary({result}) {
  const {s,start}=useApp()
  const {count,hits,percent,review,unsureRight,blanks,blind,scores,target}=summary(result)
  const paper=!!result.deadline
  const elapsed=Math.max(1,Math.ceil((result.finished-result.started)/60000))
  const previous=paper?s.history.find(h=>h.deadline&&h.form!==result.form&&h.finished<result.finished):null
  const first=paper&&!s.history.some(h=>h.form===result.form&&h.finished<result.finished)
  const key=reflectionKey(result)
  const done=s.done[key]
  const seen=reflection(s,result).checked.length
  const href='#/report/'+result.id+'/review'
  const reviewLabel=done||!review?'Review all answers':seen?'Continue review':'Review '+review+' decision'+(review===1?'':'s')
  return <>
    <Crumb href="#/history" parent="Results" end={<span>{formatDay(localDay(result.finished),true)}</span>}>Session report</Crumb>
    <Heading title={result.title}/>
    {result.automatic&&<Note>The timer expired. Your answers up to the deadline were submitted automatically.</Note>}
    <div className="wide-narrow">
      <div className="stack loose">
        <section className="result-lead stack">
          <div className="row">
            <div className="score-orbit" style={{'--share':percent+'%'}}>
              <strong>{percent}%</strong>
            </div>
            <div>
              <h2>{hits} of {count} correct</h2>
              <small>{paper?(first?'First attempt':'Repeat attempt')+' · '+duration(elapsed):'Practice result'}</small>
              {previous&&<small>{previous.title} · {previous.hits}/{previous.rows.length}</small>}
            </div>
          </div>
          <div className="error-tally">
            <div><b>{blind}</b><span>Confident misses</span></div>
            <div><b>{unsureRight}</b><span>Unsure but correct</span></div>
            <div><b>{blanks}</b><span>Incomplete</span></div>
          </div>
          <p>{done?'Review complete. Your original score is unchanged.':
            review?'Try your misses, flags and guesses again before looking at the explanation. The original score stays the same.':
            'No missed, flagged or uncertain decisions. Revisit these questions on another day to check retention.'}</p>
          <div className="wrap">
            <Button href={href}>{reviewLabel} <ArrowRight size={17}/></Button>
            {review>0&&!done&&<small>{seen} of {review} reviewed</small>}
            {!!done?.retried&&<small>{done.hits} of {done.retried} retries correct</small>}
          </div>
          <MissedRetries result={result}/>
          {result.title===catchupTitle&&<a className="link" href="#/objectives/open">See tasks still without practice <ArrowRight size={17}/></a>}
          {paper&&<a className="link" href={compareLink(result)}><ChartNoAxesCombined size={17}/> Review pace and compare rehearsals <ArrowRight size={17}/></a>}
        </section>
        <TransferNote result={result}/>
        <Next current={result.key}/>
        <Suggestion target={target} result={result}/>
      </div>
      <aside className="panel stack">
        <DomainScores scores={scores} previous={previous?summary(previous):undefined}/>
        {paper&&<>
          <hr/><p>This percentage is a raw practice result. Microsoft uses scaled scoring. A paper here cannot predict whether you’ll pass.</p>
          <Source url={official.scoring}>About Microsoft scoring</Source>
        </>}
        {!paper&&result.form==='placement'&&<small>The starting check samples all five domains. The daily plan uses your recent answers to suggest targeted practice.</small>}
        <hr/>
        <a className="link" href="#/progress">See progress across sessions <ArrowRight size={17}/></a>
        <a className="link" href="#/practice">Choose another set <ArrowRight size={17}/></a>
      </aside>
    </div>
  </>
}

function Cause({result,row}) {
  const {change}=useApp()
  return <section className="cause-pick stack tight">
    <div><h3>What got in the way?</h3>
      <small>Optional · Pick the main reason or select it again to clear. Compare patterns across rehearsals.</small>
    </div>
    <div className="wrap" role="group" aria-label="My reason">
      {Object.entries(causes).map(([id,c])=><button type="button" key={id} aria-pressed={row.cause===id}
        onClick={()=>change(prev=>setCause(prev,result.id,row.id,row.cause===id?null:id))}>{c.label}</button>)}
    </div>
    <div role="status">{row.cause&&<p>{causes[row.cause].action}</p>}</div>
  </section>
}
function ReflectionCard({result,row,index,count,needs,advance}) {
  const {s,start}=useApp()
  const q=questions[row.id]
  const alternative=related(q.id,{records:s.records,limit:1})
  const [answer,set]=useState([])
  const [checked,show]=useState(!needs)
  const [retry,choose]=useState(false)
  const attempted={...row,answer,right:isRight(q,answer),blank:false}
  const reveal=withRetry=>{choose(withRetry);show(true);jump('.feedback')}
  return <article className="panel stack reflection-card">
    <div className="split wrap question-bar">
      <div className="wrap">
        <strong className="review-question" tabIndex={-1}>Question {index+1} of {count}</strong>
        {tagsFor(row).map(t=><span className="tag neutral" key={t}>{t}</span>)}
      </div>
      <div className="wrap">
        <Speech q={q} row={row}/><BookmarkButton id={q.id}/>
      </div>
    </div>
    {!checked&&<Note title="Try it again from memory">What constraint rules out the alternatives? You can also go straight to the explanation.</Note>}
    {checked&&retry&&<Note type={attempted.right?'good':'hint'} title={attempted.right?'Correct on the retry':'Check the rule below'}>
      {attempted.right&&!row.right&&!row.blank?'Mark it reviewed to give this question a rest until tomorrow. Your original answer stays on the report.':
        'The explanation compares the options with your retry.'}
    </Note>}
    <QuestionBody row={!checked||retry?attempted:row} update={patch=>set(patch.answer)} answered={checked} locked={false} hideConfidence/>
    {!checked?<div className="wrap">
      <Button disabled={!completeAnswer(q,answer)} onClick={()=>reveal(true)}>Check retry</Button>
      <button className="link" onClick={()=>reveal(false)}><Eye size={16}/>Show original answer</button>
    </div>:<>
      {result.deadline&&repair(row)&&<Cause result={result} row={row}/>}
      {retry&&<details><summary>Compare with my original answer</summary>
        <ChoiceInput q={q} row={row} disabled showKey/>
      </details>}
      <div className="wrap">
        <a className="link" href={'#/guide/'+q.topic}><BookOpen size={16}/>{topicBy[q.topic].name}</a>
        <LookupButton topic={q.topic}/>
        {!needs&&!s.active&&alternative.length>0&&<button className="link" onClick={()=>start({ordered:alternative,title:coaching(q.id).concept})}>
          Try a related question <ArrowRight size={16}/>
        </button>}
      </div>
      <div className="split wrap">
        <small>{needs?'State one clue and the rule it points to.':'Already available in your result history.'}</small>
        <Button onClick={()=>advance(retry?answer:null)}>{needs?'Mark reviewed':'Next'} <ArrowRight size={17}/></Button>
      </div>
    </>}
  </article>
}

function Debrief({result}) {
  const {s,change,detail}=useApp()
  const key=reflectionKey(result)
  const done=s.done[key]
  const {next,checked}=reflection(s,result)
  const missed=failedRetries(s,result)
  const filters=missed.length?[['retry','Retry misses',r=>missed.includes(r)],...groups]:groups
  const focus=/^q-[1-9]\d*$/.test(detail)&&result.rows[Number(detail.slice(2))-1]
  const initial=focus?'all':detail==='retry'&&missed.length?'retry':!done&&next?'review':'all'
  const [filter,pick]=useState(initial)
  const [selected,select]=useState(focus?focus.id:initial==='review'?next.id:initial==='retry'?missed[0].id:result.rows[0].id)
  const [complete,finish]=useState(false)
  const options=filters.map(([id,text,f])=>[id,text+' ('+result.rows.filter(f).length+')'])
  const rows=result.rows.filter((filters.find(([key])=>key===filter)||filters.at(-1))[2])
  const row=rows.find(x=>x.id===selected)||rows[0]
  const count=result.rows.filter(repair).length
  const href='#/report/'+result.id
  function move(id) {
    select(id)
    requestAnimationFrame(()=>{const card=document.querySelector('.reflection-card');card?.scrollIntoView({block:'start'});card?.querySelector('.review-question')?.focus({preventScroll:true})})
  }
  function advance(answer) {
    const state=change(prev=>acknowledge(prev,result.id,row.id,answer))
    const {checked,next}=reflection(state,result)
    if(!done&&state.done[key]) {
      finish(true)
      window.scrollTo(0,0)
      return
    }
    const nextInGroup=rows.slice(rows.indexOf(row)+1).find(r=>done||filter!=='review'||!checked.includes(r.id))
    if(nextInGroup) move(nextInGroup.id)
    else if(!done&&next) {pick('review');move(next.id)}
    else go(href)
  }
  if(complete) return <>
    <Heading title="Review complete" description={'You revisited '+count+' decision'+(count===1?'':'s')+'. The original score stays the same.'}/>
    <MissedRetries result={result}/>
    <TransferNote result={result}/>
    <Next current={key}/>
    <div className="wrap">
      <Button href={href}>Return to results</Button><Button href="#/notes" variant="secondary">Read my rules</Button>
      {result.deadline&&<Button href={compareLink(result)} variant="secondary">Compare rehearsals</Button>}
    </div>
    <Suggestion target={summary(result).target} result={result}/>
  </>
  return <>
    <Crumb href={href} parent="Session report" end={result.deadline&&<a className="link" href={compareLink(result)}>Compare rehearsals <ArrowRight size={16}/></a>}>{result.title}</Crumb>
    <Heading title="Review decisions" description={done?'All marked decisions reviewed.':count?checked.length+' of '+count+' marked decisions reviewed.':'Every question answered correctly.'}/>
    <Segments label="Which answers to review" options={options} value={filter} onChange={id=>{
      pick(id)
      select(result.rows.find(filters.find(([key])=>key===id)[2])?.id)
    }}/>
    <nav className="answer-nav" aria-label="Review a question">
      {rows.map(x=><button key={x.id} aria-current={x.id===row?.id?'step':undefined} onClick={()=>move(x.id)}>
        {result.rows.indexOf(x)+1}{repair(x)&&(done||checked.includes(x.id))&&<Check size={14} aria-label="Reviewed"/>}
      </button>)}
    </nav>
    {!!row&&missed.includes(row)&&<Note title="Missed on retry">Your original answer is shown below. Try the follow-up to test the rule with different constraints.</Note>}
    {row?<ReflectionCard key={row.id} result={result} index={result.rows.indexOf(row)} row={row} count={result.rows.length}
      needs={!done&&repair(row)&&!checked.includes(row.id)} advance={advance}/>:
      <Empty title="No answers in this group" to={href} action="Back to results">Select another filter to see more answers.</Empty>}
  </>
}
export default function Report(){
  const {s,id,detail}=useApp()
  const result=s.history.find(h=>h.id===id)
  if(!result) return <Empty title="This session isn’t in your history" to="#/history" action="View results"/>
  return ['review','retry'].includes(detail)||/^q-[1-9]\d*$/.test(detail)?<Debrief key={id+detail} result={result}/>:<Summary result={result}/>
}
