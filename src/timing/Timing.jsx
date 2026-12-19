import React,{useEffect,useId,useRef} from 'react'
import {ArrowLeft,ArrowRight,Check,ChevronDown,RotateCcw,TriangleAlert} from 'lucide-react'
import {Button,Crumb,Inline,LookupButton,Next,Note,RuleNote,Snippet,Sources,StepDots,Time,
  jump,markChoice,useApp} from '../base/ui'
import {lessons,transfers,timingSources} from './content.mjs'
import {isRevealed,predictionIndex,timingDraft,timingPosition,timingScore} from './model.mjs'
import {updateTiming} from './progress.mjs'
import './timing.css'

const phases=[...lessons.map(l=>l.title),'Apply','Review']
const position=d=>d.phase==='review'?phases.length-1:d.phase==='transfer'?phases.length-2:d.lesson

function Primer({lesson}) {
  return <details className="timing-primer">
    <summary>{lesson.primer.title}</summary>
    <div className="stack tight">
      {lesson.primer.text.map((line,i)=><p key={i}><Inline>{line}</Inline></p>)}
      <LookupButton topic="3.4"/>
    </div>
  </details>
}

function Listing({file,yaml,lines=[],edited=false}) {
  const hint=lines.length?(lines.length>1?'Lines ':'Line ')+lines.join(', '):'Original'
  return <Snippet label={file+' · '+(edited?'Edited line '+lines[0]:hint)}
    text={yaml} lines highlight={lines} className="timing-code"/>
}

function Choices({item,value,fire,checked=false}) {
  const name=useId()
  return <fieldset className="stack tight timing-choices">
    <legend className="sr-only">{item.prompt}</legend>
    {item.choices.map((choice,i)=>{
      const picked=value===i
      const good=checked&&i===item.correct
      const bad=checked&&picked&&!good
      return <label key={i} className={markChoice(good,bad)}>
        <input type="radio" name={name} checked={picked} disabled={checked} onChange={()=>fire('choose',i)}/>
        <samp>{choice.label}</samp>
        {good&&<Check size={19} aria-label="Correct value"/>}
        {bad&&<TriangleAlert size={18} aria-label="Incorrect prediction"/>}
      </label>
    })}
  </fieldset>
}

function Readings({lesson,d}) {
  return <section className="timing-readings" aria-label="Trace so far">
    <ol>
      {lesson.steps.map((item,i)=>{
        const known=i<d.step||i===d.step&&isRevealed(d)
        const current=i===d.step
        return <li key={i} aria-current={current?'step':undefined} className={known?'observed':''}>
          <span className="timing-node" aria-hidden="true">{i+1}</span>
          {known?<details>
            <summary>
              <span>{item.label}</span>
              <samp>{lesson.base.values[i]}</samp>
              <ChevronDown size={16} aria-hidden="true"/>
            </summary>
            <p><Inline>{item.effect}</Inline></p>
          </details>:<div>
            <span>{item.label}</span><small>{current?'Predict now':'Waiting'}</small>
          </div>}
        </li>
      })}
    </ol>
  </section>
}

function Feedback({item,value,children}) {
  const correct=value===item.correct
  return <div id="timing-feedback" tabIndex={-1} className="stack tight timing-feedback">
    <Note type={correct?'good':'bad'} title={correct?'Your prediction matches':'Look at the timing'}>
      <Inline>{item.choices[value].feedback}</Inline>
    </Note>
    <p><strong>{item.label}</strong> <samp>{item.choices[item.correct].label}</samp></p>
    <p><Inline>{item.effect}</Inline></p>
    {children}
  </div>
}

function Trace({d,fire}) {
  const lesson=lessons[d.lesson]
  const item=lesson.steps[d.step]
  const checked=isRevealed(d)
  const value=checked?d.answers[predictionIndex(d)]:d.pick
  return <div className="stack">
    <div className="timing-intro">
      <p>{lesson.intro}</p>
      <Primer lesson={lesson}/>
    </div>
    <div className="timing-desk">
      <Listing file={lesson.file} yaml={lesson.base.yaml} lines={item.lines}/>
      <div className="panel stack timing-ask">
        <div className="stack tight">
          <div className="split wrap">
            <span className="tag">{item.title}</span><small>Prediction {d.step+1} of {lesson.steps.length}</small>
          </div>
          <h2 id="timing-question">{item.prompt}</h2>
        </div>
        <Choices item={item} value={value} fire={fire} checked={checked}/>
        {checked?<Feedback item={item} value={value}>
          <Button onClick={()=>fire('advance')}>
            {d.step===lesson.steps.length-1?'Change the YAML':'Next prediction'}<ArrowRight size={17}/>
          </Button>
        </Feedback>:<div className="stack tight">
          <Button disabled={value===null} onClick={()=>fire('reveal')}>Reveal the value</Button>
          <small>Guided practice. Only the three questions in Apply count toward your score.</small>
        </div>}
      </div>
      <Readings d={d} lesson={lesson}/>
    </div>
  </div>
}

function RunTable({lesson,edit}) {
  return <table className="timing-table">
    <caption className="sr-only">Values before and after the edit</caption>
    <thead><tr><th scope="col">Moment</th><th scope="col">Original</th><th scope="col">Edited</th></tr></thead>
    <tbody>{lesson.steps.map((item,i)=>{
      const before=lesson.base.values[i]
      const changed=edit&&edit.values[i]!==before
      return <tr key={i}>
        <th scope="row">{item.label}</th>
        <td><samp>{before}</samp></td>
        <td className={changed?'timing-changed':''}>
          {changed&&<span className="sr-only">Changed to </span>}
          {edit?<samp>{edit.values[i]}</samp>:<span aria-label="No edit yet">—</span>}
        </td>
      </tr>
    })}</tbody>
  </table>
}

function Compare({d,fire}) {
  const name=useId()
  const lesson=lessons[d.lesson]
  const {compare,base}=lesson
  const selected=d.variants[d.lesson]-1
  const edit=compare.variants[selected]
  return <div className="stack">
    <div className="stack tight">
      <h2 id="timing-question">{compare.prompt}</h2>
      <p>{compare.instruction}</p>
    </div>
    <div className="timing-compare">
      <div className="stack tight timing-edits">
        <fieldset className="stack tight">
          <legend>Change one line</legend>
          {compare.variants.map((variant,i)=><label className="pick" key={i}>
            <input type="radio" name={name} checked={selected===i} onChange={()=>fire('edit',i)}/>
            <span>{variant.label}</span>
            <small>Line {variant.changed[0]}</small>
          </label>)}
        </fieldset>
        <RunTable lesson={lesson} edit={edit}/>
        <div role="status">{edit?<Note type="hint"><Inline>{edit.why}</Inline></Note>:
          <small>Select an edit to compare the values.</small>}</div>
      </div>
      <div className="stack tight timing-diff">
        <Listing file={lesson.file} yaml={edit?.yaml||base.yaml} lines={edit?.changed} edited={!!edit}/>
        {edit&&<div className="timing-original">
          <strong>Original line {edit.changed[0]}</strong>
          <samp>{base.yaml.split('\n')[edit.changed[0]-1].trimStart()}</samp>
        </div>}
      </div>
      <Button className="timing-continue" onClick={()=>fire('advance')} disabled={!edit}>
        {d.lesson===lessons.length-1?'Try three new questions':'Trace two jobs'}<ArrowRight size={17}/>
      </Button>
    </div>
  </div>
}

function Apply({d,fire}) {
  const item=transfers[d.step]
  const value=d.transfer[d.step]
  const last=d.step===transfers.length-1
  return <div className="stack">
    <p>Trace three new files on your own. You can revise your choices until you submit all three.</p>
    <div className="timing-desk">
      <Listing file={item.file} yaml={item.yaml} lines={item.lines}/>
      <div className="panel stack timing-ask">
        <div className="stack tight">
          <div className="split wrap">
            <span className="tag warm">{item.title}</span><small>Question {d.step+1} of {transfers.length}</small>
          </div>
          <h2 id="timing-question">{item.prompt}</h2>
        </div>
        <Choices item={item} value={value} fire={fire}/>
        <div className="wrap">
          {d.step>0&&<Button variant="secondary" onClick={()=>fire('back')}><ArrowLeft size={17}/>Back</Button>}
          <Button disabled={value==null} onClick={()=>fire(last?'finish':'advance')}>
            {last?'Submit all three':'Next question'}{!last&&<ArrowRight size={17}/>}
          </Button>
        </div>
      </div>
    </div>
  </div>
}

function AnswerReview({item,value,index,open}) {
  const correct=value===item.correct
  const result=item.choices[item.correct]
  const choice=item.choices[value]
  return <details className="timing-answer" open={open||undefined}>
    <summary>
      <ChevronDown size={18} aria-hidden="true"/>
      <span>{index+1}. {item.title}</span>
      <span className={correct?'tag':'tag error'}>{correct?'Correct':'Review'}</span>
    </summary>
    <div className="stack tight">
      <h3>{item.prompt}</h3>
      <Listing file={item.file} yaml={item.yaml} lines={item.lines}/>
      {!correct&&<Note type="bad" title="Your choice">
        <samp>{choice.label}</samp><p>{choice.feedback}</p>
      </Note>}
      <Note type="good" title={correct?'Your choice':'Correct answer'}>
        <samp>{result.label}</samp><p>{result.feedback}</p>
      </Note>
      <p>{item.rule}</p>
    </div>
  </details>
}

function Review({d,fire}) {
  const {s}=useApp()
  const score=timingScore(d)
  const record=s.done.timing
  const firstMiss=transfers.findIndex((item,i)=>d.transfer[i]!==item.correct)
  return <div className="stack loose">
    <div className="stack tight">
      <h2 id="timing-question">{score.hits} of {score.count} correct on the new questions</h2>
      <p>Your guided predictions matched {score.guided} of {score.predictions} values. Those predictions are separate from the score.</p>
      {record?.solvedBefore&&<small>On your first attempt you scored {record.firstHits} of {score.count}.</small>}
    </div>
    <div className="timing-review">
      <div>{transfers.map((item,i)=><AnswerReview key={item.file} item={item} value={d.transfer[i]}
        index={i} open={i===Math.max(0,firstMiss)}/>)}</div>
      <aside className="panel stack">
        <h3>When does the value get read?</h3>
        <dl className="timing-recap">
          <dt><code>{'${{ variables.x }}'}</code> Template</dt>
          <dd>When Azure builds the plan. A script cannot change text already filled in.</dd>
          <dt><code>$[ … ]</code> Runtime expression</dt>
          <dd>Here, when Azure prepares the consumer job. Map a named output into a local variable.</dd>
          <dt><code>$(x)</code> Macro</dt>
          <dd>Before each task. A later task can read an update from an earlier one.</dd>
        </dl>
        <RuleNote id="timing" prompt="Save a rule about variable timing"/>
        <div className="stack tight">
          <a className="link" href="#/guide/3.4">Read the pipeline guide<ArrowRight size={16}/></a>
          <button className="link" onClick={()=>fire('replay')}><RotateCcw size={16}/>Replay this lab</button>
        </div>
      </aside>
    </div>
    <Next current="timing"/>
  </div>
}

const stages={trace:Trace,compare:Compare,transfer:Apply,review:Review}

export default function Timing() {
  const {s,change}=useApp()
  const d=timingDraft(s.drafts.timing)
  const at=timingPosition(d)
  const previous=useRef(at)
  const stage=useRef(null)
  const Stage=stages[d.phase]
  const fire=(type,index)=>change(prev=>updateTiming(prev,{type,index,at}))
  useEffect(()=>{
    if(previous.current===at) return
    previous.current=at
    if(isRevealed(d)) jump('#timing-feedback')
    else {
      stage.current?.focus({preventScroll:true})
      stage.current?.scrollIntoView({block:'start'})
    }
  },[at])
  return <article className="timing">
    <Crumb href="#/labs" parent="Labs" end={<Time value={12}/>}>3.4 · Azure Pipelines</Crumb>
    <div className="timing-head">
      <h1>Variable timing</h1>
      <StepDots steps={phases} current={position(d)}/>
    </div>
    <section ref={stage} className="timing-stage" tabIndex={-1} aria-labelledby="timing-question">
      <Stage d={d} fire={fire}/>
    </section>
    <footer className="timing-foot stack tight">
      <small>This local trace uses fixed YAML examples. No scripts run and no Azure connection is needed.</small>
      <Sources list={timingSources}/>
    </footer>
  </article>
}
