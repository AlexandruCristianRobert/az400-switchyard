import React from 'react'
import {Check,ArrowRight,ArrowUp,RotateCcw,TriangleAlert} from 'lucide-react'
import {Button,Note,Next,RuleNote,markChoice,jump,useApp} from '../base/ui'
import {designs,designKey} from './draft.mjs'
import {assessDesign,passed} from './model.mjs'

function Breakdown({checks,inspect}){
  return <div className="design-breakdown">
    {checks.map(x=><div key={x.label} className="design-finding">
      {x.ok?<Check className="accent" size={19} aria-label="Passed"/>:
        <TriangleAlert className="danger" size={19} aria-label="Needs attention"/>}
      <div>
        <strong>{x.label}</strong>
        <p>{x.detail}</p>
      </div>
      {(x.focus||x.fail!==undefined)&&<button type="button" className="link" onClick={()=>inspect(x)}
        aria-label={'Inspect '+x.label}>Inspect <ArrowUp size={15}/></button>}
    </div>)}
  </div>
}

function Predict({lesson:l,model:d,restart}){
  const {change,day}=useApp()
  const key=designKey(l.id)
  const next=designs[designs.findIndex(x=>x.id===l.id)+1]
  const graded=d.answer!==null
  const right=d.answer===l.correct
  function save(i){
    change(s=>assessDesign(s,l.id,i,day))
    jump('.design-verdict')
  }
  return <section className="stack">
    <div className="stack tight">
      <small>One more change · Predict the result</small>
      <h3>{l.prompt}</h3>
      {l.options.map((x,i)=><button type="button" key={x} className={markChoice(graded&&i===l.correct,d.answer===i)}
        disabled={graded} onClick={()=>save(i)}>
        <span className="alpha">{'ABC'[i]}</span><span>{x}</span>
        {graded&&i===l.correct&&<Check size={18} aria-label="Correct"/>}
        {d.answer===i&&<span className="sr-only">Your answer</span>}
      </button>)}
    </div>
    {graded&&<div className="design-verdict stack" tabIndex={-1}>
      <Note type={right?'good':'hint'} title={right?'Correct prediction':'Correct answer · '+l.options[l.correct]}>
        <p>{l.reason}</p>
        <p>{d.help?'Saved as guided practice. Try again without help in Review.':right?'Saved as independent practice.':'You can try this design again in Review.'}</p>
      </Note>
      <RuleNote id={key} prompt="Save a rule about this run"/>
      <Next current={key}/>
      <div className="wrap">
        <Button variant="secondary" href={'#/'+designKey(next?.id||'free')}>
          {next?next.title+' · Optional, '+next.minutes+' min':'Try a free design'} <ArrowRight size={17}/>
        </Button>
        <Button variant="plain" onClick={restart}><RotateCcw size={16}/>Try again</Button>
      </div>
    </div>}
  </section>
}

export default function Feedback({lesson,model,checks,inspect,restart}){
  const good=passed(checks)
  const first=checks.find(x=>!x.ok)
  const blocked=checks.filter(x=>!x.ok&&x.fail)
  const breakdown=<Breakdown checks={checks} inspect={inspect}/>
  return <section className="design-checks panel stack" tabIndex={-1}>
    <div className="split wrap">
      <h2>{good?'All checks passed':first.focus?'Revisit '+first.focus:first.label==='Healthy run'?'Check the run time':first.label}</h2>
      <span className={'tag '+(good?'':'warm')}>Attempt {model.attempts}{model.help?' · With help':''}</span>
    </div>
    {good?<div className="stack tight">
      <p>{lesson.lesson}</p>
      <details>
        <summary>Inspect all {checks.length} checks</summary>
        {breakdown}
      </details>
    </div>:<>
      {blocked.length>1&&<p>One change can affect several runs. Start with {first.focus||first.label.toLowerCase()}, then check the {blocked.length} failure cases again.</p>}
      {breakdown}
    </>}
    {good?<Predict lesson={lesson} model={model} restart={restart}/>:
      <Button variant="secondary" onClick={()=>jump('.designer-run')}>Return to the run <ArrowUp size={16}/></Button>}
  </section>
}
