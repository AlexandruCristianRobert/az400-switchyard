import React,{useEffect,useRef,useState} from 'react'
import {ArrowRight,ArrowDown,ArrowUp,Plus,ChevronRight,Check,BookOpen,SquareCode,Shuffle,Blocks,Lightbulb,RotateCcw,X,GripVertical} from 'lucide-react'
import {useApp,Button,IconButton,LookupButton,RuleNote,Crumb,Time,Snippet,Note,Next,Source,Sources,Empty,jump,markChoice} from '../base/ui'
import {buildBy,comparisonBy,builds,comparisons,puzzleKey,openPuzzle,updatePuzzle,marks,allowed,solvedPuzzle} from './fragment.mjs'
import './puzzles.css'

export function Collection({build}) {
  const {s}=useApp()
  const items=build?builds:comparisons
  const Icon=build?Blocks:Shuffle
  return <section className="stack">
    <p>{build?'Reassemble the useful fragments and leave out one plausible mistake. Reveal step labels if you need a starting point.':
      'Two similar situations call for different answers. Choose both actions, then name the constraint that changed your decision.'}</p>
    <div className="puzzle-list">
      {items.map(x=>{
        const key=puzzleKey(x),done=s.done[key]
        return <a href={'#/'+(build?'build/':'compare/')+x.id} key={x.id} className="puzzle-entry">
          <div className="split">
            <div className="row"><Icon size={20}/><small>{x.topic}{build?' · '+x.file:''}</small></div>
            {done?<span className="tag"><Check size={14}/>{build?'Complete':done.hits+'/3'}</span>:
              s.drafts[key]?<span className="tag sky">Resume</span>:<Time value={build?6:5}/>}
          </div>
          <div className="split"><h2 className="minor-title">{x.title}</h2><ChevronRight size={18}/></div>
        </a>
      })}
    </div>
  </section>
}

function usePuzzle(x) {
  const {s,change}=useApp()
  const [initial]=useState(()=>openPuzzle(x))
  const key=puzzleKey(x)
  const d=s.drafts[key]||initial
  const fire=(type,data={})=>{
    change(prev=>updatePuzzle(prev.drafts[key]?prev:{...prev,drafts:{...prev.drafts,[key]:initial}},x,{type,...data}))
    if(type==='check') jump('.puzzle-result')
    if(type==='restart') window.scrollTo(0,0)
  }
  return {d,fire}
}
function Debrief({x,d,fire}) {
  const key=puzzleKey(x)
  const score=marks(x,d.answers)
  const total=score.filter(Boolean).length
  const clean=score.every(Boolean)
  const wrong=score.indexOf(false)
  const extra=x.pieces&&d.answers.includes(x.pieces.length-1)
  if(x.pieces&&!clean) return <div tabIndex={-1} className="stack puzzle-result">
    <Note type="hint" title={'Start with position '+(wrong+1)}>
      <p>{x.reasons[wrong]}</p>
      {extra&&<p>{x.wrong}</p>}
    </Note>
    <Button onClick={()=>{fire('retry');jump('.arrange-list')}}>Change my order <RotateCcw size={16}/></Button>
  </div>
  return <section className="stack puzzle-result" tabIndex={-1}>
    <Note type={clean?'good':'hint'} title={x.pieces?(d.attempts===1&&!d.hints?'Solved on the first attempt':'Rebuilt in '+d.attempts+' checks'):
      total+' of 3 decisions correct'}>{x.rule}</Note>
    {x.pieces&&<>
      <details>
        <summary>Trace the correct answer</summary>
        <ol>{x.reasons.map((item,i)=><li key={i}>{item}</li>)}</ol>
      </details>
      <div className="distractor">
        <h3>Why leave this out?</h3>
        <pre><code>{x.pieces.at(-1)}</code></pre>
        <p>{x.wrong}</p>
      </div>
    </>}
    <RuleNote id={key}/>
    <Sources list={x.pieces?[x.source]:x.sources}/>
    <div className="wrap">
      <Button variant="secondary" href={'#/guide/'+x.topic}><BookOpen size={16}/>Read the guide</Button>
      <button className="link" onClick={()=>fire('restart')}><RotateCcw size={16}/>Try again</button>
    </div>
    <Next current={key}/>
  </section>
}

function Rebuild({x}) {
  const {d,fire}=usePuzzle(x)
  const n=d.answers.length
  const slots=x.slots.length
  const code=x.language!=='steps'
  const solved=solvedPuzzle(x,d)
  const alpha=i=>String.fromCharCode(65+d.order.indexOf(i))
  function rearrange(index,direction) {
    fire('move',{index,direction})
    jump('[data-position="'+(index+direction)+'"]')
  }
  const move=(index,direction)=><IconButton label={'Move fragment '+alpha(d.answers[index])+(direction<0?' up':' down')}
    onClick={()=>rearrange(index,direction)} disabled={index+direction<0||index+direction>=n}>
      {direction<0?<ArrowUp size={16}/>:<ArrowDown size={16}/>}</IconButton>
  return <>
    <Crumb href="#/labs/build" parent="Rebuild" end={<div className="wrap"><LookupButton topic={x.topic}/><Time value={6}/></div>}>{x.topic}</Crumb>
    <div className="puzzle-intro stack tight"><h1>{x.title}</h1><p>{x.brief}</p></div>
    {!solved?<div className="arrange grid-2">
      <section className="stack">
        <div className="split"><h2>Fragments</h2><span className="tag neutral">Leave one out</span></div>
        <p>Choose {slots} pieces in order. Select a piece again to remove it.</p>
        <div className="stack tight">
          {d.order.map((i,j)=>{
            const used=d.answers.includes(i)
            return <button className={'piece'+(code?' code-piece':'')} key={i} aria-pressed={used}
              onClick={()=>fire('toggle',{index:i})} disabled={d.checked||(!used&&n===slots)}>
              <span className="alpha">{alpha(i)}</span>
              {code?<code>{x.pieces[i]}</code>:<span>{x.pieces[i]}</span>}
              {used?<span className="pick-order">{d.answers.indexOf(i)+1}</span>:<Plus size={16}/>}
            </button>
          })}
        </div>
        <small aria-live="polite">{n} of {slots} picked{n===slots?'. Remove a piece before adding another.':''}</small>
      </section>
      <section className="stack">
        <div className="split"><h2>Your order</h2>
          <button className="link" disabled={!n||d.checked} onClick={()=>fire('clear')}><RotateCcw size={15}/> Clear</button>
        </div>
        {x.before&&<Snippet label={x.file+' · Starting point'} text={x.before}/>}
        <ol className="arrange-list" tabIndex={-1} aria-label="Your assembled fragments">
          {x.slots.map((label,i)=>{
            const index=d.answers[i]
            const used=index!=null
            const right=d.checked&&index===i
            return <li key={i} data-position={i} tabIndex={-1} className={(used?'filled':'open')+(d.checked?right?' right':' wrong':'')}>
              <div className="split"><small>{i+1}{d.hints?' · '+label:''}{d.checked?(right?' · Correct':' · Check this step'):''}</small>
                {used&&!d.checked&&<div className="row">
                  {move(i,-1)}{move(i,1)}
                  <IconButton label={'Remove fragment '+alpha(index)} onClick={()=>fire('toggle',{index})}><X size={15}/></IconButton>
                </div>}
              </div>
              {used?<div className="row start"><span className="alpha">{alpha(index)}</span>
                {code?<code>{x.pieces[index]}</code>:<span>{x.pieces[index]}</span>}</div>:
                !d.hints&&<span className="dim">Choose a fragment</span>}
            </li>
          })}
        </ol>
        {!d.checked?<div className="split wrap">
          <Button disabled={!allowed(x,d)} onClick={()=>fire('check')}>Check order</Button>
          {!d.hints&&<button className="link" onClick={()=>fire('hints')}><Lightbulb size={16}/>Show step labels</button>}
        </div>:<Debrief x={x} d={d} fire={fire}/>}
      </section>
    </div>:<div className="grid-2">
      {code?<Snippet label={x.file+' · Complete'} text={[x.before,...d.answers.map(i=>x.pieces[i])].filter(Boolean).join('\n')} lines/>:
        <article className="panel stack"><h2>{x.file}</h2><ol className="rebuild-final">
          {d.answers.map(i=><li key={i}>{x.pieces[i]}</li>)}
        </ol></article>}
      <Debrief x={x} d={d} fire={fire}/>
    </div>}
  </>
}
function PickList({x,d,group,fire}) {
  const clue=group===2
  const options=clue?x.clues:x.options
  const correct=clue?x.clue:x.cases[group][1]
  return <fieldset className="stack tight">
    <legend>{clue?'Which fact changes the answer?':x.question}</legend>
    {options.map((text,i)=>{
      const picked=d.answers[group]===i
      return <button className={markChoice(d.checked&&i===correct,d.checked&&picked&&i!==correct)} key={i}
        disabled={d.checked} aria-pressed={picked} onClick={()=>fire('pick',{group,index:i})}>
        <span className="alpha">{String.fromCharCode(65+i)}</span>
        <span className="flex">{text}{d.checked&&picked&&<small>Your answer</small>}</span>
        {d.checked&&i===correct&&<Check size={18} aria-label="Correct"/>}
      </button>
    })}
  </fieldset>
}
function Compare({x}) {
  const {d,fire}=usePuzzle(x)
  const decisions=d.answers.slice(0,2).every(Number.isInteger)
  return <>
    <Crumb href="#/labs/compare" parent="Compare" end={<div className="wrap"><LookupButton topic={x.topic}/><Time value={5}/></div>}>{x.topic}</Crumb>
    <div className="puzzle-intro stack tight"><h1>{x.title}</h1><p>{x.common}</p></div>
    <div className="contrast-pair grid-2">
      {x.cases.map(([prompt,correct,explain],i)=><article key={i} className="panel stack">
        <span className={'tag'+(i?' sky':'')}>Situation {i?'B':'A'}</span>
        <h2>{prompt}</h2>
        <PickList x={x} d={d} group={i} fire={fire}/>
        {d.checked&&<Note type={d.answers[i]===correct?'good':'hint'}>{explain}</Note>}
      </article>)}
    </div>
    <section className="clue-pick stack">
      {decisions?<><PickList x={x} d={d} group={2} fire={fire}/>
        {d.checked?<Debrief x={x} d={d} fire={fire}/>:
          <Button disabled={!allowed(x,d)} onClick={()=>fire('check')}>Check both decisions <ArrowRight size={17}/></Button>}</>:
        <small role="status">Choose an answer for each situation to unlock the final question.</small>}
    </section>
  </>
}
export function Puzzle(){
  const {section,id}=useApp()
  const build=section==='build'
  const dict=build?buildBy:comparisonBy
  if(!Object.hasOwn(dict,id)) return <Empty title="We couldn’t find that exercise" to="#/labs" action="Choose a lab"/>
  return build?<Rebuild x={buildBy[id]}/>:<Compare x={comparisonBy[id]}/>
}
