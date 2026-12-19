import React,{useMemo,useRef,useState} from 'react'
import {ArrowRight,BookOpen,Check,ChevronRight,Eye,Lightbulb,Play,RotateCcw} from 'lucide-react'
import {Button,Crumb,Empty,Dialog,Inline,LookupButton,Next,Note,RuleNote,Snippet,Sources,Time,jump,useApp} from '../base/ui'
import Editor from '../labs/Editor'
import '../labs/lab.css'
import './writing.css'
import {writingDraft,writingKey,hasHelp} from './draft.mjs'
import {workshops} from './menu.mjs'
import {check} from './check.mjs'
import {exerciseFor,updateWriting} from './progress.mjs'

const phaseTitles=['Read the example','Complete a file','Write from memory']
const phaseNames=['tour','guided','independent','done']
function Sequence({step}){
  const j=phaseNames.indexOf(step)
  return <ol className="writing-steps" aria-label="Writing stages">
    {phaseTitles.map((label,i)=><li key={label} aria-current={i===j?'step':undefined} className={i<j?'complete':''}>
      <span>{i<j?<Check size={16} aria-label="Complete"/>:i+1}</span>{label}
    </li>)}
  </ol>
}

function Explanation({example,part}) {
  return <div className="write-tip" aria-live="polite">
    <small>{part.lines.length===1?'Line '+part.lines[0]:'Lines '+part.lines.join(', ')}</small>
    <pre className="write-inline-lines"><code>{part.lines.map(n=>example.solution.split('\n')[n-1]).join('\n')}</code></pre>
    <p><Inline>{part.body}</Inline></p>
  </div>
}

function Tour({e,d,send}){
  const walk=e.example.walk
  const i=d.index
  const step=walk[i]
  return <section className="stack">
    <p className="writing-brief"><Inline>{e.brief}</Inline></p>
    <div className="writing-grid">
      <div className="stack">
        <Snippet text={e.example.solution} lines highlight={step.lines} label={e.platform+' · Worked example'}/>
        <small>Read the highlighted lines. What would change if you removed them? On a small screen, only numbered rows begin a new line.</small>
      </div>
      <div className="writing-tour panel stack">
        <h2 className="writing-anchor" tabIndex={-1}>Read the pattern</h2>
        <div className="stack tight" role="group" aria-label="Explore the YAML">
          {walk.map((part,n)=><div key={n}>
            <button type="button" className="write-goal" aria-pressed={i===n} onClick={()=>send('line',{index:n})}>
              <span>{n+1}</span><strong>{part.title}</strong><ChevronRight size={16}/>
            </button>
            {i===n&&<Explanation example={e.example} part={part}/>}
          </div>)}
        </div>
        <div className="split wrap">
          <Button onClick={()=>i<walk.length-1?send('line',{index:i+1}):send('start')}>
            {i<walk.length-1?'Next part':'Complete the file'} <ArrowRight size={17}/>
          </Button>
          {i<walk.length-1&&<button className="link" onClick={()=>send('start')}>Skip to editor</button>}
        </div>
      </div>
    </div>
  </section>
}

const keys=[['  ','Indent'],['- ','-'],[': ',':'],["'","'"],['"','"'],['[','['],[']',']'],['{','{'],['}','}'],['$','$'],['|','|'],['\n','New line']]
function WritingEditor({e,d,send}){
  const {modal}=useApp()
  const [dialog,open]=useState(false)
  const ref=useRef(null)
  const [copy,setCopy]=useState(false)
  const back=()=>{
    open(false)
    requestAnimationFrame(()=>ref.current?.resume())
  }
  const step=d.step,f=d[step],task=e[step]
  const blank=step==='independent'
  const test=()=>{if(!f.checked&&f.text.trim())send('check',{text:f.text})}
  const bad=useMemo(()=>f.checked&&!f.passed?check(e.id,step,f.text).errors[0]:null,[f.checked,f.passed,f.text,step,e.id])
  const goal=blank?'Write the new file':'Finish the partial file'
  const title=blank?'From memory':'With a starter'
  const restore=()=>modal({title:blank?'Clear this file?':'Restore the partial file?',message:'Your current YAML will be replaced. The checks you ran and help you used stay on record.',
    action:blank?'Clear file':'Restore starter',ok:()=>{send('restore');jump('.cm-content')}})
  const pattern=()=>{
    if(!blank||f.pattern){open('pattern');return}
    modal({title:'Look back at the example?',message:'This counts as help on the blank file. You can try it again without help afterwards.',
      action:'Show example',ok:()=>{send('pattern');open('pattern')}})
  }
  const solution=()=>{
    if(f.revealed){open('solution');return}
    modal({title:'See a working answer?',message:blank?
      'This marks the blank file as assisted. You can keep editing your code and try a fresh file later.':
      'Your code stays in the editor. Using help here still lets you try the next file independently.',
      action:'Show answer',ok:()=>{send('reveal');open('solution')}})
  }
  if(f.passed)return <div className="stack writing-guided-done">
    <div className="writing-grid">
      <Snippet label="Your completed file" text={f.text} lines/>
      <section className="panel stack">
        <span className="tag"><Check size={16}/>Structure and values match</span>
        <h2 tabIndex={-1} className="writing-anchor">Now hide the example</h2>
        <p><Inline>{e.rule}</Inline></p>
        <p>The next task changes the details and removes the starter. Try writing it before reopening the example.</p>
        <Button onClick={()=>send('independent')}>Open a blank editor <ArrowRight size={17}/></Button>
      </section>
    </div>
  </div>
  return <div className="writing-grid working">
    <section className="stack">
      <div className="stack tight">
        <div className="split wrap">
          <h2 className="writing-anchor" tabIndex={-1}>{goal}</h2>
          <span className={'tag '+(blank&&hasHelp(f)?'warm':'neutral')}>{blank&&hasHelp(f)?'With help':title}</span>
        </div>
        <p className="writing-task"><Inline>{task.task}</Inline></p>
      </div>
      <div className="stack tight">
        {!blank&&<>
          <button type="button" className="link" aria-controls="writing-example" aria-expanded={copy} onClick={()=>setCopy(!copy)}>
            <BookOpen size={16}/>{copy?'Hide code example':'Show code above the editor'}
          </button>
          <div className="writing-example" id="writing-example" hidden={!copy}>
            {copy&&<Snippet label="First example" text={e.example.solution} lines/>}
          </div>
        </>}
        <Editor ref={ref} value={f.text} setValue={text=>send('edit',{text})} lines={bad?[bad.line]:[]} onTest={test}
          file={e.platform==='GitHub Actions'?'workflow.yml':'azure-pipelines.yml'}/>
        <div className="writing-keys" aria-label="YAML shortcuts" role="group">
          {keys.map(([text,label])=><button type="button" key={text} onMouseDown={ev=>ev.preventDefault()}
            title={'Insert '+label} aria-label={'Insert '+label} onClick={()=>ref.current?.insert(text)}>{label}</button>)}
        </div>
      </div>
      <div className="split wrap">
        <Button className="write-check" disabled={!f.text.trim()||f.checked} onClick={test}><Play size={16} fill="currentColor"/>Check YAML</Button>
        <button className="link" onClick={restore} disabled={f.text===task.starter}><RotateCcw size={16}/>{blank?'Clear file':'Restore starter'}</button>
      </div>
      {bad&&<div className="write-error" role="status" tabIndex={-1}>
        <Note type="bad" title={'Check '+f.attempts+' · Line '+bad.line}>
          <p>{bad.message}</p>
          <button className="link" onClick={()=>ref.current?.goto(bad.line)}>Go to line {bad.line} <ArrowRight size={16}/></button>
        </Note>
      </div>}
      {!bad&&f.attempts>0&&<small>File changed. Check the new version when you’re ready.</small>}
    </section>
    <aside className="panel stack writing-coach">
      <h3>{blank?'Try without help':'Use the example'}</h3>
      <p>{blank?'Rebuild the shape first. Then add the exact names and values. Opening the example, a hint or an answer counts as help on this file.':
        'Keep the starter structure and supply the missing part. You can use hints and still try the blank file independently.'}</p>
      <div className="wrap">
        <Button variant="secondary" onClick={pattern}><BookOpen size={16}/>Read example</Button>
        {f.hints<task.hints.length&&<button className="link" onClick={()=>send('hint')}><Lightbulb size={17}/>{!f.hints?'Get a hint':'Next hint'} ({f.hints}/{task.hints.length})</button>}
      </div>
      {f.hints>0&&task.hints.slice(0,f.hints).map((text,i)=><Note key={i} type="hint" title={'Hint '+(i+1)}><Inline>{text}</Inline></Note>)}
      <button className="link" onClick={solution}><Eye size={16}/>View a working answer</button>
      <hr/>
      <div className="stack tight">
        <strong>What the checker reads</strong>
        <p>Submit just this YAML section. The checker reads keys, structure and values. Spaces and quotes can vary if the meaning stays the same.</p>
        <small>This is a limited exercise. Scripts and services never run. Use the specified names and options.</small>
      </div>
    </aside>
    {dialog&&<Dialog title={dialog==='pattern'?'First example':'One working answer'} close={back} wide>
      <p><Inline>{dialog==='pattern'?e.brief:task.task}</Inline></p>
      <Snippet label={e.platform} text={dialog==='pattern'?e.example.solution:task.solution} lines/>
      {dialog==='pattern'&&<details className="writing-guide">
        <summary>How these lines work</summary>
        {e.example.walk.map(part=><section className="stack tight" key={part.title}>
          <strong>{part.title}</strong><Explanation example={e.example} part={part}/>
        </section>)}
      </details>}
      <p><Inline>{e.rule}</Inline></p>
      <Button onClick={back}>Return to my file</Button>
    </Dialog>}
  </div>
}

function Finished({e,d,send}){
  const {s,modal}=useApp()
  const key=writingKey(e.id)
  const record=s.done[key]
  const helped=hasHelp(d.independent)
  const other=workshops.find(x=>x.id!==e.id&&x.topic===e.topic&&!s.done[writingKey(x.id)])||
    workshops.find(x=>x.id!==e.id&&!s.done[writingKey(x.id)])
  const retry=()=>modal({title:'Write the blank file again?',message:'This replaces your last independent file. Your first result, latest result and rule stay saved. The guided file stays complete.',
    action:'Try from memory',ok:()=>send('repeat')})
  return <div className="stack loose writing-complete">
    <div className="writing-grid">
      <div className="stack">
        <Snippet label="Your final YAML" text={d.independent.text} lines/>
        <details><summary>Compare with one working answer</summary>
          <Snippet label="Example solution" text={e.independent.solution} lines/>
        </details>
        <details><summary>Read the requirements again</summary><p><Inline>{e.independent.task}</Inline></p></details>
        <details><summary>See your guided file</summary><Snippet label="Guided file" text={d.guided.text} lines/></details>
      </div>
      <article className="panel stack">
        <div className="wrap">
          <span className="tag"><Check size={16}/>Both files passed</span>
          <span className={'tag '+(helped?'warm':'sky')}>{helped?'With help':'Without hints'}</span>
        </div>
        <h2 className="writing-anchor" tabIndex={-1}>{helped?'The pattern works':d.independent.attempts>1?'You fixed the file after feedback':'You wrote it from memory'}</h2>
        <p><Inline>{e.rule}</Inline></p>
        <small>Blank file · {d.independent.attempts} {d.independent.attempts===1?'check':'checks'}
          {record?.solvedBefore?' · First round '+(record.firstAssisted?'with help':'without hints'):''}</small>
        <RuleNote id={key}/>
        <Button variant={helped?'primary':'secondary'} onClick={retry}><RotateCcw size={16}/>Try the blank file again</Button>
        {other&&<a href={'#/write/'+other.id} className="link">{other.title}<ArrowRight size={17}/></a>}
      </article>
    </div>
    <Next current={key}/>
  </div>
}

export default function Writing(){
  const {s,id,day,change}=useApp()
  const e=exerciseFor(id)
  if(!e)return <Empty title="We couldn’t find this workshop" action="Choose a writing workshop" to="#/labs/write"/>
  const d=writingDraft(s,id)
  function send(type,props={}){
    const value=change(prev=>updateWriting(prev,id,{...props,type,step:d.step},day))
    const after=writingDraft(value,id)
    if(type==='check'&&!after[after.step]?.passed&&after.step!=='done')jump('.write-error')
    else if(['start','check','independent','repeat'].includes(type))jump('.writing-anchor')
  }
  return <>
    <Crumb href="#/labs/write" parent="Write YAML" end={<div className="wrap">
      <LookupButton topic={e.topic}/><Time value={e.minutes}/></div>}>{e.platform}</Crumb>
    <div className="stack loose writing-room">
      <h1>{e.title}</h1>
      <Sequence step={d.step}/>
      {d.step==='tour'?<Tour d={d} e={e} send={send}/>:d.step==='done'?<Finished d={d} e={e} send={send}/>:
        <WritingEditor key={d.step} d={d} e={e} send={send}/>}
      <Sources list={e.sources}/>
    </div>
  </>
}
