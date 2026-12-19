import React,{useMemo,useRef,useState} from 'react'
import {ArrowRight,Clipboard} from 'lucide-react'
import {Button,Dialog,Note,Snippet} from '../base/ui'
import Editor from '../labs/Editor'
import {generate,alter} from './model.mjs'
import {parseYaml} from './engine.mjs'
import '../labs/lab.css'

export default function EditorDialog({lesson,model,apply,close,selected}){
  const [base]=useState(model)
  const initial=useMemo(()=>generate(base),[base])
  const [text,update]=useState(initial)
  const [issue,issueSet]=useState(null)
  const [copied,announce]=useState('')
  const [confirm,warn]=useState(false)
  const editor=useRef(null)
  const clean=initial===text
  const outdated=JSON.stringify(base)!==JSON.stringify(model)
  const readOnly=base.answer!==null
  const file=base.platform==='azure'?'azure-pipelines.yml':'workflow.yml'
  const lines=useMemo(()=>issue?.line?[issue.line]:[],[issue])
  const changed=t=>{update(t);announce('');issueSet(null);warn(false)}
  function test(){
    if(outdated||readOnly)return
    const next=alter(lesson.id,base,{type:'yaml',text})
    if(!next.ok){
      issueSet(next)
      requestAnimationFrame(()=>document.querySelector('.design-yaml .note')?.scrollIntoView({block:'nearest'}))
      return
    }
    if(!clean&&!apply(next.value))return
    close()
  }
  async function copy(){
    try{await navigator.clipboard.writeText(text);announce('Copied YAML.')}
    catch {announce('Clipboard unavailable. Select the YAML and use your browser’s copy command.')}
  }
  const jump=()=>{
    const parsed=parseYaml(text,base.platform)
    if(parsed.lines?.[selected])editor.current?.goto(parsed.lines[selected])
    else if(parsed.line)editor.current?.goto(parsed.line)
    else editor.current?.resume()
  }
  function cancel(){
    if(clean||confirm)close()
    else warn(true)
  }
  return <Dialog wide close={cancel} title={readOnly?'Generated YAML':'Edit the pipeline'}>
    <div className="design-yaml stack">
      <small>Only the graph is saved. Applying rebuilds this sample with standard spacing and removes comments. Use sample names and keep the echo steps. No scripts run.</small>
      {!readOnly&&<details>
        <summary>Supported syntax</summary>
        <p>Use 1–8 jobs and a single <code>echo</code> step per job. For dependencies, use <code>{base.platform==='azure'?'dependsOn':'needs'}</code> with a name or list. Omit the condition to require success or set <code>{base.platform==='azure'?'condition':'if'}: always()</code>.</p>
        <p>Capacity, durations and a simulated failure are what-if settings. They stay outside the YAML. In Free design, a new job defaults to three minutes.</p>
      </details>}
      {readOnly?<Snippet text={text} lines label={file}/>:<Editor value={text} setValue={changed} onTest={test} lines={lines} ref={editor} file={file} shortcut="applies the design"/>}
      {issue&&<Note type="bad" role="alert">
        {issue.line&&<button className="link" onClick={()=>editor.current?.goto(issue.line)}>Line {issue.line}</button>} {issue.error}
      </Note>}
      {outdated&&<Note type="hint" role="alert">The graph changed in another tab. Copy your edits before closing and reopen the editor to see the current jobs.</Note>}
      {confirm&&<Note type="hint" role="alert">Close without applying your changes?
        <div className="wrap">
          <button type="button" className="link" onClick={()=>warn(false)}>Keep editing</button>
          <button type="button" className="link" onClick={close}>Discard edits</button>
        </div>
      </Note>}
      <div className="wrap">
        {!readOnly&&<Button onClick={test} disabled={outdated}>Apply YAML <ArrowRight size={16}/></Button>}
        <Button variant="secondary" onClick={copy}><Clipboard size={16}/>Copy YAML</Button>
        {!readOnly&&<button className="link" onClick={jump}>Find {selected}</button>}
        <button className="link" onClick={cancel}>{readOnly?'Done':'Cancel'}</button>
      </div>
      <span className="copy-result" role="status">{copied}</span>
    </div>
  </Dialog>
}
