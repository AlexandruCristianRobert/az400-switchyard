import React,{useState} from 'react'
import {Check,Equal,ArrowDown,SlidersHorizontal,Timer,X} from 'lucide-react'
import {worked,readScene} from './examples.mjs'
import './worked.css'

function Rows({result}) {
  const path=result.type==='path'
  return <dl className={path?'model-path':'model-list'}>
    {result.rows.map(([name,value,tone],i)=><div className={'model-line tone-'+tone} key={i}>
      <dt>{path&&<i aria-hidden="true">{i+1}</i>}{name}</dt>
      <dd>{value}</dd>
    </div>)}
  </dl>
}
function Bars({result:{rows,max,unit}}) {
  return <dl className="model-bars">
    {rows.map(([name,value,tone],i)=><div className={'tone-'+tone} key={i}>
      <dt>{name}</dt><dd>{value}{unit!=='count'?' '+unit:''}</dd>
      <div className="model-track" aria-hidden="true"><i style={{width:100*value/max+'%'}}/></div>
    </div>)}
  </dl>
}
function Batches({result:r}) {
  return <div className="model-batches">
    {r.teams.map((team,i)=><div key={i}>
      <div className="split"><span>Agent {i?'B':'A'} · {team.join(' + ')}</span><b>{r.totals[i]} min</b></div>
      <div className="model-track" aria-hidden="true">
        {team.map(t=><i style={{width:t*5+'%'}} key={t} className={'test-'+t}/>)}
        {r.totals[i]<r.minutes&&<i className="idle" style={{width:(r.minutes-r.totals[i])*5+'%'}}/>}
        <i className="finish" style={{left:r.minutes*5+'%'}}/>
      </div>
    </div>)}
    <div className="batch-axis" aria-hidden="true">{[0,5,10,15,20].map(n=><span key={n}>{n}</span>)}</div>
    <div className="batch-finish row"><Timer size={18}/><span>Suite finishes in <b>{r.minutes} min</b></span></div>
  </div>
}
function Version({result:r}) {
  return <div className="model-version">
    <div className="version-fields">{['Year','Month','Counter'].map(t=><span key={t}>{t}</span>)}</div>
    <div className="version-fields before"><span className="sr-only">Previous release</span>
      {r.old.map((v,i)=><span key={i}>{v}</span>)}</div>
    <div className="version-fields" aria-hidden="true">{r.next.map((v,i)=>
      <span className={v===r.old[i]?'':'fresh'} key={i}>{v===r.old[i]?<Equal size={18}/>:<ArrowDown size={18}/>}</span>)}</div>
    <div className="version-fields after"><span className="sr-only">Next release</span>
      {r.next.map((v,i)=><span key={i} className={v===r.old[i]?'':'fresh'}>{v}</span>)}</div>
    <code>{r.next.join('.')}</code>
  </div>
}
function Gates({result:r}) {
  return <table className="model-gates">
    <thead><tr><th scope="col">Gate</th>{r.columns.map(t=><th key={t} scope="col">{t}</th>)}</tr></thead>
    <tbody>{r.rows.map(([name,...values])=><tr key={name}>
      <th scope="row">{name}</th>
      {values.map((ok,i)=><td key={i} className={i>r.stop?'quiet':ok?'yes':'no'}>
        {i>r.stop?'–':ok?<Check size={18}/>:<X size={18}/>}
        <span className="sr-only">{i>r.stop?'Not sampled':ok?'Passed':'Failed'}</span>
      </td>)}
    </tr>)}
    <tr><th scope="row">Result</th>{r.columns.map((time,i)=><td key={time} className={i>r.stop?'quiet':i===r.stop?'yes':'no'}>
      {i>r.stop?'–':i===r.stop?'Go':'Wait'}
    </td>)}</tr></tbody>
  </table>
}

const displays={list:Rows,path:Rows,bars:Bars,gates:Gates,version:Version,batches:Batches}
export default function Worked({id}) {
  const scene=worked(id)
  const [values,set]=useState(()=>scene.controls.map(()=>0))
  const result=readScene(scene,values)
  const Chart=displays[result.type]
  return <section className="worked" aria-labelledby="change-input">
    <div className="worked-head">
      <small className="row"><SlidersHorizontal size={16}/>Interactive example</small>
      <h3 id="change-input">{scene.prompt}</h3>
      <p>{scene.context}</p>
    </div>
    <div className="worked-controls">
      {scene.controls.map((control,i)=><fieldset key={control.name}>
        <legend className={control.name==='Try a different input'?'sr-only':''}>{control.name}</legend>
        <div className="worked-choices">
          {control.options.map((label,j)=><button type="button" aria-pressed={values[i]===j} key={label}
            onClick={()=>set(current=>current.map((v,k)=>k===i?j:v))}>{label}</button>)}
        </div>
      </fieldset>)}
    </div>
    <div className="worked-chart">
      <Chart result={result}/>
    </div>
    <p className="worked-result" role="status" aria-atomic="true">{result.consequence}</p>
  </section>
}
