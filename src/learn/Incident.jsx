import React,{useEffect,useRef,useState} from 'react'
import {ArrowRight,ArrowLeft,Check,BookOpen,Lightbulb,FileText,LockKeyhole,PanelTop,Link2,ClipboardList,FolderOpen,RotateCcw,FileCheck2,ArrowUpRight,CornerDownRight,MessageSquare,ShieldCheck,CheckCheck} from 'lucide-react'
import Speech from '../audio/Speech'
import {LookupButton} from '../base/ui'
import {Crumb,Time,Button,IconButton,Note,Next,Snippet,Sources,useApp,StepDots,jump,markChoice,RuleNote,Empty} from '../base/ui'
import {topicName,catalog} from '../core/catalog.mjs'
import {firstTry,openStory,storyKey,updateStory} from './investigation.mjs'
import './incident.css'

function Primer({story,open=false}) {
  const {primer}=story
  return <details className="primer" open={open||undefined}>
    <summary>Worked example · {primer.title}</summary>
    <div className="stack tight">
      <p>{primer.text}</p>
      <Snippet text={primer.example} label="Worked example"/>
      <p>{primer.why}</p>
      <a className="link" href={'#/guide/'+story.id}>Open the full guide <ArrowRight size={16}/></a>
    </div>
  </details>
}
function Brief({story,fire,d}) {
  return <div className="brief-pages grid-2">
    <article className="brief stack">
      <div className="row"><span className="badge-icon"><FileText size={22}/></span><h2>What happened</h2></div>
      <p>{story.brief}</p>
      <Speech story={story}/>
      <div><h3>Your assignment</h3><p>{story.stakes}</p></div>
      <div className="bundle">
        <h3>Available evidence</h3>
        <div className="wrap">{story.evidence.map(e=><span key={e.id} className="tag neutral"><FolderOpen size={14}/>{e.label}</span>)}</div>
      </div>
      <p className="dim">Make three decisions. Cite one file for each. You can try again after feedback. Only your first unaided choices count toward the case score.</p>
      <div className="brief-inline"><Primer story={story}/></div>
      <Button onClick={()=>fire('open')}>Inspect evidence <ArrowRight size={17}/></Button>
    </article>
    <div className="panel stack primer-aside">
      <div className="row"><Lightbulb className="accent" size={22}/><h3>Before you begin</h3></div>
      <Primer story={story} open/>
    </div>
  </div>
}
function Evidence({d,story,fire,step}) {
  const shown=story.evidence.find(x=>x.id===d.file)
  return <section className="evidence-stack stack tight">
    <div className="split"><h3>Evidence</h3><small>{story.evidence.length} files</small></div>
    <div className="evidence-files" role="group" aria-label="Inspect a file">
      {story.evidence.map((file,i)=><button key={file.id} aria-pressed={file.id===shown.id}
        onClick={()=>fire('read',{id:file.id})}>
        <span className="file-letter">{String.fromCharCode(i+65)}</span>
        <span>{file.label}</span>
        {d.cited===file.id&&<Check size={16} aria-label="Cited"/>}
      </button>)}
    </div>
    <div aria-live="polite">
      <Snippet label={shown.caption} text={shown.body} className="evidence-body"/>
    </div>
    {!d.checked&&<div className="split wrap cited-row">
      <Button variant="secondary" disabled={d.cited===shown.id} onClick={()=>fire('cite')}>
        {d.cited===shown.id?<><FileCheck2 size={17}/> Cited</>:<><Link2 size={17}/> Use this evidence</>}
      </Button>
      <small role="status">{d.cited?'Citing '+story.evidence.find(e=>e.id===d.cited)?.label:'Choose one file'}</small>
    </div>}
  </section>
}
function Options({step,chosen,checked,onPick,legend}) {
  return <div className="stack tight" role="group" aria-label={legend}>
    {step.choices.map((answer,i)=>
      <button key={i} className={markChoice(checked&&i===step.correct,checked&&i===chosen&&i!==step.correct)}
        onClick={()=>onPick(i)} aria-pressed={i===chosen} disabled={checked}>
        <span className="alpha">{String.fromCharCode(65+i)}</span>
        <span className="literal">{answer.label}</span>
      </button>)}
  </div>
}
function Inspect({d,story,fire}) {
  const step=story.steps[d.step]
  const current=d.log[d.step]||{}
  const evidenceCorrect=d.cited===step.evidence
  const solutionCorrect=d.pick===step.correct
  const choice=step.choices[d.pick]
  const file=story.evidence.find(e=>e.id===d.cited)
  const canCheck=file&&choice
  const feedback=useRef(null)
  const top=useRef(null)
  useEffect(()=>{
    if(d.checked) jump(feedback)
  },[d.checked])
  function move() {
    fire(current.correct?'next':'retry')
    if(!current.correct) jump(top)
  }
  return <>
    <section ref={top} tabIndex={-1} className="decision-intro">
      <span className="tag">Decision {d.step+1} of 3</span>
      <h2>{step.prompt}</h2>
      <details>
        <summary>Review the assignment{d.step?' and earlier decisions':''}</summary>
        <p>{story.stakes}</p>
        {story.steps.slice(0,d.step).map((prior,i)=><p key={i}><strong>{i+1}.</strong> {prior.outcome}</p>)}
      </details>
      <Primer story={story}/>
    </section>
    <div className="inspect grid-2">
      <Evidence d={d} story={story} fire={fire} step={step}/>
      <section className="decide stack">
        <div className="split"><h3>Choose an action</h3>
          {!d.checked&&!current.hint&&<button className="link" onClick={()=>fire('hint')}><Lightbulb size={17}/>Show hint</button>}
        </div>
        {current.hint&&<Note type="hint" role="status">{step.hint}</Note>}
        <Options step={step} chosen={d.pick} checked={d.checked} onPick={index=>fire('pick',{index})} legend="Decision options"/>
        {d.checked?<div ref={feedback} tabIndex={-1} className="stack tight">
          <Note type={solutionCorrect?'good':'bad'} title={solutionCorrect?'Action fits':'Check the action'}>{choice.feedback}</Note>
          <Note type={evidenceCorrect?'good':'bad'} title={evidenceCorrect?'Evidence fits':'Check your evidence'}>{step.clue}</Note>
          {current.correct&&<p className="outcome"><strong>Result</strong> {step.outcome}</p>}
          <Button onClick={move}>{current.correct?(d.step===2?'Explain the fix':'Next decision'):'Try again'}
            {current.correct?<ArrowRight size={18}/>:<RotateCcw size={17}/>}</Button>
        </div>:<div className="stack tight">
          <small role="status">{canCheck?'Citing '+file.label+' for option '+String.fromCharCode(65+d.pick)+'.':
            !file?'Inspect the files and use one as evidence.':'Choose an action to go with '+file.label+'.'}</small>
          <Button disabled={!canCheck} onClick={()=>fire('check')}>Check decision</Button>
        </div>}
      </section>
    </div>
  </>
}
function Explain({story,d,fire}) {
  return <section className="narrow panel stack">
    <span className="tag sky"><MessageSquare size={15}/> Explain from memory</span>
    <h2>{story.recall.prompt}</h2>
    {!d.revealed?<><label>Write a short handover or say it out loud
      <textarea rows="5" maxLength="2000" placeholder="The evidence points to…" value={d.explanation}
        onChange={e=>fire('explanation',{text:e.target.value})}/></label>
      <small>Your draft stays in this browser. You’ll mark the points you remembered.</small>
      <Button onClick={()=>fire('reveal')}>Compare with the model</Button></>:
      <>
        {d.explanation&&<blockquote className="quoted">{d.explanation}</blockquote>}
        <Note title="Model handover">{story.recall.model}</Note>
        <fieldset className="stack tight">
          <legend>What did you include?</legend>
          {story.recall.points.map((label,i)=><label className="rubric-point" key={i}>
            <input type="checkbox" checked={d.rubric.includes(i)} onChange={()=>fire('rubric',{index:i})}/>{label}</label>)}
        </fieldset>
        <small>{d.rubric.length} of {story.recall.points.length} points recalled. This self-check is separate from the case score.</small>
        <Button onClick={()=>fire('transfer')}>Try a changed scenario <ArrowRight size={17}/></Button>
      </>}
  </section>
}
function Transfer({story,d,fire}) {
  const item=story.transfer
  return <section className="narrow panel stack">
    <span className="tag warm">New constraint</span>
    <h2>{item.prompt}</h2>
    <Snippet text={item.exhibit} label="New evidence"/>
    <Options step={item} chosen={d.transfer} checked={false} onPick={index=>fire('pick',{index})} legend="New scenario options"/>
    <Button disabled={d.transfer==null} onClick={()=>fire('finish')}>Submit final answer</Button>
  </section>
}
function Solved({story,d,fire}) {
  const {s,start}=useApp()
  const t=story.transfer
  const ok=t.correct===d.transfer
  const record=s.done[storyKey(story)]
  const lab=Object.values(catalog.labs).find(c=>c.topic===story.id&&!s.done['lab/'+c.id])
  return <div className="stack loose">
    <div className="grid-2">
      <div className="panel stack">
        <h2>Case debrief</h2>
        <div className="story-outcomes">
          <div><strong>{firstTry(d)}/3</strong><small>Correct without hints</small></div>
          <div><strong>{d.rubric.length}/3</strong><small>Self-reported points</small></div>
        </div>
        {record?.solvedBefore&&<small>First attempt · {record.firstHits}/3 unaided. Changed scenario {record.firstTransfer?'correct':'missed'}.</small>}
        <p>{story.rule}</p>
        <Speech story={story} explain/>
        {story.steps.map((step,i)=><details key={i} className="step-explain">
          <summary>{i+1}. {story.evidence.find(f=>f.id===step.evidence)?.label} · {d.log[i].attempts>1?'Retried':d.log[i].hint?'With hint':'Unaided'}</summary>
          <p>{step.prompt}</p>
          <p>{step.choices[step.correct].label}</p>
          <p>{step.clue}</p>
        </details>)}
        <Sources list={story.sources}/>
      </div>
      <div className="panel stack">
        <h3>Changed scenario</h3>
        <Note type={ok?'good':'bad'} title={ok?'Correct':'Review the new constraint'}>{t.choices[d.transfer].feedback}</Note>
        {!ok&&<p><strong>{t.choices[t.correct].label}</strong> {t.choices[t.correct].feedback}</p>}
        <RuleNote id={storyKey(story)}/>
        <hr/>
        <h3>Keep practising</h3>
        <div className="stack tight">
          {lab&&<a className="link" href={'#/lab/'+lab.id}>{lab.title}<ArrowRight size={16}/></a>}
          <button className="link" onClick={()=>start({topic:story.id,limit:3,title:'Three more decisions'})}>Three more decisions<ArrowRight size={16}/></button>
          <button className="link" onClick={()=>fire('restart')}><RotateCcw size={16}/> Replay the case</button>
        </div>
      </div>
    </div>
    <Next/>
  </div>
}
const phases={brief:Brief,inspect:Inspect,explain:Explain,transfer:Transfer,solved:Solved}
export default function Incident({story}){
  const {s,change}=useApp()
  const d=s.drafts[storyKey(story)]||openStory(story)
  const fire=(type,data={})=>change(prev=>updateStory(prev,story,{type,...data}))
  const Stage=phases[d.phase]
  const target=useRef(null)
  const first=useRef(true)
  useEffect(()=>{
    if(!first.current) {window.scrollTo(0,0);target.current?.focus({preventScroll:true})}
    first.current=false
  },[d.phase,d.step])
  return <article className="incident">
    <Crumb href="#/learn" parent="Learn" end={<div className="wrap"><LookupButton topic={story.id}/><Time value={18}/></div>}>{story.id} · {topicName(story.id)}</Crumb>
    <div className="case-head"><h1 ref={target} tabIndex={-1}>{story.title}</h1>
      <StepDots steps={['Brief','Inspect','Explain','Apply','Review']} current={Object.keys(phases).indexOf(d.phase)}/>
    </div>
    <Stage story={story} d={d} fire={fire}/>
  </article>
}
