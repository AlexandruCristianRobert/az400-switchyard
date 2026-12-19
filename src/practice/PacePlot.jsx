import React from 'react'
import {Clock3} from 'lucide-react'
import {checkpoints,timeline,firstPass} from '../core/pacing.mjs'
import {clockText} from '../core/dates.mjs'

const label=form=>'Paper '+form.toUpperCase()
const toX=n=>100*n/80+'%'
const toY=n=>100-100*n/40+'%'
const stamp=m=>clockText(Math.round(m*60))

function Plot({series}) {
  return <div className="pace-graphic" aria-hidden="true">
    <div className="pace-plot">
      {[0,10,20,30,40].map(n=><div className="pace-level" key={n} style={{top:toY(n)}}><span>{n}</span></div>)}
      {[0,20,40,60,80].map(n=><span className="pace-tick" key={n} style={{left:toX(n)}}>{n}</span>)}
      <div className="pace-reserve" style={{left:toX(firstPass)}}/>
      <svg viewBox="0 0 80 40" preserveAspectRatio="none">
        <path className="pace-line guide" vectorEffect="non-scaling-stroke" d="M0 40L72 0L80 0"/>
        {series.map(({form,points})=><polyline key={form} className={'pace-line line-'+form}
          vectorEffect="non-scaling-stroke" points={points.map(p=>p.at+','+(40-p.n)).join(' ')}/>)}
      </svg>
      {series.map(({form,points})=>points.slice(1).map((p,i)=><i key={form+i}
        className={'pace-point point-'+form} style={{left:toX(p.at),top:toY(p.n)}}/>))}
    </div>
    <div className="plot-title">Minutes elapsed</div>
  </div>
}

function paceNote(p){
  const n=p.result.splits[7]
  const end=p.points.at(-1)
  if(n===undefined)return 'Submitted at '+stamp(end.at)+' with '+end.n+' complete.'
  const remaining=40-n
  return (remaining?remaining+' incomplete at minute 72':'All answered at minute 72')+
    (end.n===n?'.':' · '+end.n+' answered at submission.')
}
export default function PacePlot({papers}) {
  const series=papers.filter(p=>p.result?.splits).map(p=>({...p,points:timeline(p.result)}))
  if(!series.length)return <section className="panel stack"><h2>Answer pace</h2>
    <p>These attempts predate pace tracking. A new timed rehearsal will record a count every nine minutes.</p>
  </section>
  return <section className="panel stack pace-result">
    <div className="split wrap"><h2>Answer pace</h2><Clock3 size={21}/></div>
    <small>Each point counts complete answers at that moment, including incorrect ones. The dashed guide leaves the last eight minutes for review.</small>
    <div className="plot-key wrap">
      {series.map(p=><span key={p.form}><i className={'point-'+p.form}/>{label(p.form)}</span>)}
      <span><i className="guide-mark"/>Guide</span>
    </div>
    <Plot series={series}/>
    <div className="stack tight">
      {series.map(p=><p key={p.form}><strong>{p.form.toUpperCase()} · </strong>{paceNote(p)}</p>)}
    </div>
    <details className="pace-table">
      <summary>Counts at each checkpoint</summary>
      <table>
        <caption className="sr-only">Questions with a complete answer at each time in minutes</caption>
        <thead><tr><th scope="col">Min</th>{series.map(p=><th key={p.form} scope="col">{p.form.toUpperCase()}</th>)}<th scope="col">Guide</th></tr></thead>
        <tbody>
          {checkpoints.map((at,i)=><tr key={at}><th scope="row">{at}</th>
            {series.map(p=><td key={p.form}>{p.result.splits[i]??'—'}</td>)}
            <td>{(i+1)*5}</td>
          </tr>)}
          <tr><th scope="row">End</th>{series.map(p=><td key={p.form}>{p.points.at(-1).n}</td>)}<td>40</td></tr>
        </tbody>
      </table>
      <small>A dash means the paper was already submitted. Elapsed time includes time away. Removing an answer can lower a later count.</small>
    </details>
  </section>
}
