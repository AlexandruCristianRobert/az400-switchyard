import React,{useEffect,useRef,useState} from 'react'
import {ArrowRight,ArrowDown,ArrowUp,ArrowLeft,Check,X,Square,Flag,BookOpen,AudioLines,Undo2,RefreshCw,Lightbulb,ChevronDown,ChevronUp,RotateCcw} from 'lucide-react'
import {Inline,Note,Button,BookmarkButton,IconButton,RuleNote,Source,Snippet,markChoice} from '../base/ui'
import {ratingNames,questions,setChoice,completeAnswer} from '../core/questions.mjs'
import Speech from '../audio/Speech'
import {coaching} from '../coach/index.mjs'
export const letter=i=>String.fromCharCode(65+i)

export function Exhibit({data}) {
  if(!data) return null
  if(typeof data==='string') return <Snippet label="Exhibit" text={data} lines className="exhibit-code"/>
  if(data.type==='code') return <Snippet label={data.title} text={data.text} lines className="exhibit-code"/>
  if(data.type==='table') return <div className="table-box" tabIndex={0} role="group" aria-label={data.title}>
    <table><caption>{data.title}</caption><thead><tr>{data.headings.map((label,i)=><th key={i} scope="col">{label}</th>)}</tr></thead>
      <tbody>{data.rows.map((row,i)=><tr key={i}>{row.map((v,j)=><td key={j}><Inline>{v}</Inline></td>)}</tr>)}</tbody>
    </table>
  </div>
  if(data.type==='flow') return <figure className="exhibit-other">
    <figcaption>{data.title}</figcaption>
    <ol className="wrap">{data.steps.map((label,i)=><li className="row" key={i}>{i>0&&<ArrowRight size={16}/>}{label}</li>)}</ol>
  </figure>
  if(data.type==='chart'){
    const max=Math.max(...data.values.map(x=>x[1]),1)
    return <figure className="exhibit-other"><figcaption>{data.title}</figcaption>
      {data.values.map(([key,num])=><div key={key} className="exhibit-bar">
        <span>{key}</span><div><i style={{width:100*num/max+'%'}}/></div><b>{num} {data.unit}</b>
      </div>)}</figure>
  }
  return null
}

export function ChoiceInput({q,row,onAnswer,disabled,showKey=false}) {
  const {answer:selection,order}=row
  const required=q.correct.length
  if(q.kind==='match') return <div className="stack tight">
    <p>Match each prompt to a different option. Choosing an option twice swaps the assignments.</p>
    {!disabled&&<details className="pair-options">
      <summary>Read all {order.length} options</summary>
      <ol type="A">{order.map(n=><li key={n}><Inline>{q.options[n].label}</Inline></li>)}</ol>
    </details>}
    {q.rows.map((text,i)=>{
      const result=selection[i]
      return <div className="pair-row" key={i}>
        <label><Inline>{text}</Inline>
          {!disabled&&<select value={result??''} onChange={e=>onAnswer(setChoice(q,selection,e.target.value===''?null:Number(e.target.value),i))}>
            <option value="">Select an option</option>
            {order.map((n,j)=><option key={n} value={n}>{letter(j)}. {q.options[n].label.replaceAll(String.fromCharCode(96),'')}</option>)}
          </select>}
        </label>
        {Number.isInteger(result)?<p className="pair-value"><strong>{letter(order.indexOf(result))}. </strong><Inline>{q.options[result].label}</Inline></p>:
          disabled&&<p>No selection</p>}
        {showKey&&<small className={result===q.correct[i]?'accent':'danger'}>{result===q.correct[i]?'Correct':<>Expected {letter(order.indexOf(q.correct[i]))}. <Inline>{q.options[q.correct[i]].label}</Inline></>}</small>}
      </div>
    })}</div>
  if(q.kind==='sequence') {
    function move(index,by){
      const next=selection.slice()
      next.splice(index+by,0,...next.splice(index,1))
      onAnswer(next)
    }
    return <div className="stack tight">
      <p>Choose all {required} steps in order. Select a step again to remove it.</p>
      {!disabled&&<div className="stack tight">
        {order.map((n,i)=><button className="pick" key={n} aria-pressed={selection.includes(n)}
          onClick={()=>onAnswer(setChoice(q,selection,n))}>
          <span className="alpha">{letter(i)}</span><span><Inline>{q.options[n].label}</Inline></span>
          {selection.includes(n)&&<strong className="ordering">{selection.indexOf(n)+1}</strong>}</button>)}
      </div>}
      <div className="split"><strong>Your order</strong>
        {!disabled&&<button className="link" onClick={()=>onAnswer([])} disabled={!selection.length}><RotateCcw size={14}/>Clear order</button>}</div>
      {!selection.length&&<small>No steps chosen</small>}
      <ol className="sort-answer">
        {selection.map((n,i)=><li key={n} className={showKey&&q.correct[i]!==n?'wrong':''}>
          <span><b>{i+1}.</b> <Inline>{q.options[n].label}</Inline></span>
          {!disabled&&<><IconButton label={'Move step '+(i+1)+' up'} disabled={!i} onClick={()=>move(i,-1)}><ArrowUp size={16}/></IconButton>
            <IconButton label={'Move step '+(i+1)+' down'} disabled={i===selection.length-1} onClick={()=>move(i,1)}><ArrowDown size={16}/></IconButton></>}
        </li>)}
      </ol>
      {showKey&&!row.right&&<div><strong>Correct order</strong>
        <ol>{q.correct.map(n=><li key={n}><Inline>{q.options[n].label}</Inline></li>)}</ol>
      </div>}
    </div>
  }
  return <fieldset className="choice-set">
    <legend>{required===1?'Choose one answer':'Choose '+required+' answers'}</legend>
    {order.map((n,i)=>{
      const picked=selection.includes(n)
      const right=q.correct.includes(n)
      const full=q.kind==='multiple'&&!picked&&selection.length===required
      return <button className={markChoice(showKey&&right,showKey&&picked&&!right)}
        key={n} onClick={()=>onAnswer(setChoice(q,selection,n))} aria-pressed={picked}
        disabled={disabled||full}>
        <span className="alpha">{letter(i)}</span>
        <span className="flex literal"><Inline>{q.options[n].label}</Inline>
          {showKey&&(picked||right)&&<small>{picked?'Your answer':'Correct answer'}</small>}
        </span>
        {showKey?right?<Check aria-label="Correct option" size={18}/>:picked?<X aria-label="Incorrect option" size={18}/>:null:
          q.kind==='multiple'?picked?<Check size={18}/>:<Square size={17}/>:null}
      </button>
    })}
    {q.kind==='multiple'&&!disabled&&<small role="status">{selection.length} of {required} selected{selection.length===required?'. Deselect one to change it.':''}</small>}
  </fieldset>
}
export function Feedback({row,notes=true}){
  const q=questions[row.id]
  const tip=coaching(row.id)
  const wrong=row.answer.filter(n=>Number.isInteger(n)&&!q.correct.includes(n))
  const selected=row.order.filter(n=>wrong.includes(n)&&q.options[n].feedback)
  const reference=q.source
  return <div className="feedback stack tight" tabIndex={-1} role="group" aria-label="Answer feedback">
    <Note type={row.right?'good':'bad'} title={row.right?'Correct':row.blank?'Incomplete':'Not quite'}>
      <Inline>{q.rule}</Inline>
    </Note>
    {selected.map(n=><p key={n} className="feedback-note"><strong>Why {letter(row.order.indexOf(n))} falls short</strong> <Inline>{q.options[n].feedback}</Inline></p>)}
    {(q.form||q.original)&&<details><summary>Compare all options</summary>
      <div className="stack tight">{row.order.map((n,i)=><p key={n}>
        <strong>{letter(i)}. {q.correct.includes(n)?'Correct. ':''}</strong><Inline>{q.options[n].feedback}</Inline>
      </p>)}</div></details>}
    {row.right&&row.confidence!=null&&row.confidence<2&&<small>Counted as correct. Marked for another look because you weren’t sure.</small>}
    {tip?.check&&<details className="transfer-card" key={row.id}><summary>What changes if…?</summary>
      <div className="stack tight">
        <p><Inline>{tip.check.prompt}</Inline></p>
        <details><summary>Check my reasoning</summary><p><Inline>{tip.check.answer}</Inline></p></details>
        <a className="link" href={tip.url}>{tip.action} <ArrowRight size={16}/></a>
      </div>
    </details>}
    <div className="wrap">
      <Speech q={q} row={row} explain/>
      <Source {...reference}/>
    </div>
    {notes&&<RuleNote id={q.id}/>}
  </div>
}
export function Confidence({row,update}){
  return <div className="confidence">
    <span>How sure are you?</span>
    <div role="group" aria-label="Confidence">
      {ratingNames.map((name,i)=><button key={i} aria-pressed={row.confidence===i}
        onClick={()=>update({confidence:i})}>{name}</button>)}
    </div>
  </div>
}
export function QuestionBody({row,update,answered,hideFeedback=false,locked=false,hideConfidence=false}) {
  const q=questions[row.id]
  return <div className={'question-body'+(q.exhibit||q.context?' has-data':'')}>
    {(q.exhibit||q.context)&&<aside className="question-evidence stack">
      {q.context&&<div className="case-context stack tight"><h3>{q.caseTitle}</h3><p><Inline>{q.context}</Inline></p></div>}
      <Exhibit data={q.exhibit}/>
    </aside>}
    <div className="question-input stack">
      <h2 className="question-stem" tabIndex={-1}><Inline>{q.prompt}</Inline></h2>
      <ChoiceInput q={q} row={row} disabled={answered||locked} showKey={answered&&!hideFeedback} onAnswer={answer=>update({answer})}/>
      {!answered&&!locked&&!hideConfidence&&<Confidence row={row} update={update}/>}
      {answered&&!hideFeedback&&<Feedback row={row}/>}
    </div>
  </div>
}
