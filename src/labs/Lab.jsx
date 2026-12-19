import React,{Suspense,lazy,useRef,useMemo,useState} from 'react'
import {ArrowRight,ArrowDown,Check,ChevronDown,ChevronRight,Clock3,Layers,Lightbulb,Play,RotateCcw,GitCompareArrows,Glasses,BookOpen,SquareTerminal} from 'lucide-react'
import {assess} from '../pipeline/index.mjs'
import {beginRetry} from '../core/practicals.mjs'
import {catalog,challenges} from '../core/catalog.mjs'
import {designFor} from '../designer/draft.mjs'
import {labState,labKey,labMode,updateLab,lineDiff} from './exercise.mjs'
import {Button,Time,Crumb,Empty,Note,Next,Segments,Meter,LookupButton,RuleNote,Snippet,Sources,Dialog,Inline,jump,useApp} from '../base/ui'
import Result from './Run'
import './lab.css'

const Editor=lazy(()=>import('./Editor'))
export function Changes({left,right,title}) {
  const lines=useMemo(()=>lineDiff(left,right),[left,right])
  if(!lines) return <div className="stack">
    <Snippet label="Before" text={left}/><Snippet label="After" text={right}/>
  </div>
  if(lines.every(l=>l.kind==='same')) return <p>These files are the same.</p>
  return <div className="snippet diff">
    <div className="snippet-title">{title}</div>
    <pre tabIndex={0} aria-label="YAML differences"><code>
      {lines.map(({kind,text},i)=><span key={i} className={kind}>
        <span aria-hidden="true">{kind==='removed'?'− ':kind==='added'?'+ ':'  '}</span>
        <span className="sr-only">{kind==='removed'?'Removed ':kind==='added'?'Added ':''}</span>
        {text}{'\n'}
      </span>)}
    </code></pre>
  </div>
}
function Help({c,d,fire,example}) {
  const {modal}=useApp()
  function reveal() {
    if(d.revealed) {example();return}
    modal({title:'Open the worked example?',message:'Your YAML will stay in place. Switchyard will record that you saw a solution. Compare the changes, then put the rule into words.',
      action:'Show worked example',ok:()=>{fire('solution');example()}})
  }
  return <section className="lab-help stack">
    {d.hints>0&&<div className="stack tight">
      {c.hints.slice(0,d.hints).map((text,index)=><Note key={index} type="hint" title={'Hint '+(index+1)}><Inline>{text}</Inline></Note>)}
    </div>}
    <div className="wrap">
      {d.hints<c.hints.length&&<button className="link" onClick={()=>fire('hint')}><Lightbulb size={17}/>{!d.hints?'Get a hint':'Next hint'} ({d.hints}/{c.hints.length})</button>}
      <button className="link" onClick={reveal}><BookOpen size={16}/> Worked example</button>
    </div>
    <Sources list={c.sources}/>
  </section>
}
function Solved({c,d,compare}) {
  const {s}=useApp()
  const key=labKey(c)
  const another=challenges.find(x=>x.platform!==c.platform&&x.topic===c.topic&&!s.done[labKey(x)])
  const design=designFor({join:'join','gh-needs':'parallel',parallel:'capacity',cleanup:'cleanup','gh-review':'cleanup'}[c.id])
  return <div className="lab-solved stack" tabIndex={-1}>
    <div className="wrap"><span className="tag"><Check size={15}/>All {c.cases} tests passed</span><span className="tag neutral">{labMode(s.done[key]||d)}</span></div>
    <h2>Why this works</h2>
    <p>{c.rule}</p>
    <button className="link" onClick={compare}><GitCompareArrows size={16}/>Compare with starting YAML</button>
    <RuleNote id={key} prompt="Save a rule for a future run"/>
    {design&&<a href={'#/designer/'+design.id} className="link">
      {design.title} · Optional design, {design.minutes} min <ArrowRight size={17}/>
    </a>}
    {another&&<a href={'#/lab/'+another.id} className="link">Try the idea in {another.platform} <ArrowRight size={17}/></a>}
    <Next current={key}/>
  </div>
}

export default function Lab(){
  const {s,id,change,modal}=useApp()
  const c=catalog.labs[id]
  if(!c) return <Empty title="We couldn’t find this lab" to="#/labs" action="Choose a lab"/>
  return <Workshop key={id} c={c}/>
}
function Workshop({c}) {
  const {s,change,day,modal}=useApp()
  const d=labState(s,c)
  const ref=useRef(null)
  const [dialog,open]=useState(null)
  const [notice,announce]=useState('')
  const result=useMemo(()=>assess(c.id,d.ran),[d.ran,c.id])
  const failLines=useMemo(()=>result.errors.map(e=>e.line),[result])
  const stale=d.text!==d.ran
  const success=!stale&&result.passed&&d.opened
  const git=c.platform==='GitHub Actions'
  const fire=(type,props={})=>change(prev=>updateLab(prev,c,{type,...props}))
  const run=()=>{
    const state=fire('run')
    const after=labState(state,c)
    const r=assess(c.id,after.ran)
    const message=r.errors.length?'Check your YAML. '+r.errors[0].message:
      r.passed?'Passed all '+c.cases+' scenarios.':'Passed '+r.runs.filter(x=>x.passed).length+' of '+c.cases+' scenarios.'
    announce('Test '+after.attempts+'. '+message)
    if(r.passed) jump('.lab-solved')
    else if(window.matchMedia('(max-width: 930px)').matches) jump('.lab-result')
  }
  const reset=()=>modal({title:'Restore the starter file?',message:'This replaces the text in your editor. Previous hints, attempts and completion stay on record.',action:'Restore YAML',ok:()=>{fire('reset');announce('Starter file restored.')}})
  const fresh=()=>modal({title:'Start an unaided attempt?',message:'This replaces your current file with the starter YAML and closes all hints. Your first and latest results and your saved rule stay in Review.',action:'Start fresh',ok:()=>{
    change(prev=>beginRetry(prev,labKey(c),day,{discard:true}))
    announce('Fresh attempt started. Hints are closed.')
    jump('.cm-content')
  }})
  const line=n=>ref.current?.goto(n)
  const compare=()=>open('changes')
  const example=()=>open('example')
  return <>
    <Crumb href="#/labs" parent="Labs" end={<div className="wrap">
      <LookupButton topic={c.topic}/><Time value={c.minutes}/></div>}>{c.platform} · {c.level}</Crumb>
    <section className="lab-title stack tight">
      <h1>{c.title}</h1>
      <p>{c.brief}</p>
    </section>
    <div className="lab-grid">
      <div className="lab-edit stack">
        <div className="lab-goal">
          <h2 className="minor-title">Your task</h2>
          <p>{c.objective}</p>
        </div>
        <div className="lab-before">
          <details>
            <summary>What to know first</summary>
            <p><Inline>{c.lesson}</Inline></p>
          </details>
          {!d.opened&&<button className="link" onClick={()=>{fire('open');jump('.lab-result')}}>
            <SquareTerminal size={16}/>Trace starter
          </button>}
        </div>
        <Suspense fallback={<p role="status">Opening the YAML editor…</p>}>
          <Editor ref={ref} value={d.text} setValue={text=>fire('edit',{text})} lines={stale?[]:failLines}
            onTest={run} file={git?'workflow.yml':'azure-pipelines.yml'}/>
        </Suspense>
        <div className="split wrap lab-controls">
          <div className="wrap">
            <Button onClick={run}><Play size={16} fill="currentColor"/>Run {c.cases} tests</Button>
            <button className="link" onClick={compare} disabled={d.text===c.starter} title="Compare with starting YAML"><GitCompareArrows size={17}/> Changes</button>
          </div>
          <button className="link" onClick={reset} disabled={d.text===c.starter}><RotateCcw size={16}/>Reset</button>
        </div>
        <small className="sr-only" role="status">{notice}</small>
        <Help c={c} d={d} fire={fire} example={example}/>
        {s.done[labKey(c)]&&(d.hints>0||d.revealed)&&<Button variant="secondary" onClick={fresh}>Start an unaided attempt <RotateCcw size={16}/></Button>}
        <details className="lab-limit">
          <summary>About this simulator</summary>
          <p>These tests parse your file in the browser and simulate a limited set of {c.platform} features. Keep the supplied job names and commands. The simulator never runs scripts or contacts your cloud account.</p>
          <p>Success means the listed scenarios work in this model. Real services also check permissions, capacity, versions and resource settings.</p>
        </details>
      </div>
      <aside className="lab-output stack">
        {success&&<Solved c={c} d={d} compare={compare}/>}
        {!d.opened&&<div className="lab-intro stack">
          <div className="row"><SquareTerminal size={24}/><h2>Trace the first run</h2></div>
          <p>Predict where the starter pipeline will go wrong. Follow the dependencies and read the conditions before you edit.</p>
          <div className="trace-sample">
            <small>Scenario 1 of {c.cases}</small>
            <h3>{result.runs[0]?.label}</h3>
            <p className="lab-inputs">{result.runs[0]?.inputs}</p>
          </div>
          <div className="wrap">
            <Button variant="secondary" onClick={()=>{fire('open');jump('.lab-result')}}>Inspect starter run <ArrowRight size={17}/></Button>
          </div>
          <p className="small">Run your edits against all {c.cases} scenarios. Each result explains the difference between the required behaviour and the simulated run.</p>
        </div>}
        {d.opened&&<Result key={d.attempts} result={result} active={d.run} choose={index=>fire('select',{index})} stale={stale} goto={line}/>}
        {s.done[labKey(c)]&&!success&&<Note type="good">You’ve passed this lab before. You can experiment without losing that result.</Note>}
      </aside>
    </div>
    {dialog&&<Dialog wide title={dialog==='changes'?'Your changes':'One working solution'} close={()=>open(null)}>
      {dialog==='example'&&<p>{c.rule}</p>}
      <Changes left={dialog==='changes'?c.starter:d.text} right={dialog==='changes'?d.text:c.solution}
        title={dialog==='changes'?'− Starter · + Your edits':'− Your edits · + Worked example'}/>
      {dialog==='example'&&<details><summary>Read the solution in full</summary><Snippet text={c.solution} lines/></details>}
      <Button onClick={()=>open(null)}>Return to editor</Button>
    </Dialog>}
  </>
}
