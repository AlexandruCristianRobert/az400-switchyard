import React,{useState} from 'react'
import {ArrowRight,ChevronRight,GitCompareArrows,RotateCcw} from 'lucide-react'
import {Button,Segments,RuleNote,Next,Note,useApp,jump} from '../base/ui'
import {alternate,releaseKey} from './progress.mjs'
import {missions,stages} from './index.mjs'

const modes=[['mine','My decisions'],['best','No corrections'],['delay','Extra reviews']]
function Receipt({run,title}) {
  const b=run.board
  return <section className="r-receipt">
    <small>{title}</small>
    <h3>{run.summary.title}</h3>
    <dl>
      <div><dt>Build</dt><dd>{b.run} · {b.commit}</dd></div>
      <div><dt>Review work</dt><dd>{b.delay} min</dd></div>
      <div><dt>Canary opened</dt><dd>{run.history[4].board.clock} UTC</dd></div>
      <div><dt>Final decision</dt><dd>{b.clock} UTC</dd></div>
    </dl>
    <p>{run.summary.body}</p>
  </section>
}

function Alternative({run,d,Explanation}){
  const [mode,preset]=useState(run.board.traffic===10?'best':'delay')
  const [edits,edit]=useState({})
  const [index,focus]=useState(4)
  const {run:trial,path,replaced}=alternate(run.mission.id,d.picks,edits,mode)
  const entry=trial.history[index],initial=run.history[index]
  const diff=run.history.filter((x,i)=>x.step.correct!==trial.history[i].step.correct)
  const changed=Object.keys(edits).length>0
  function choose(mode) {
    preset(mode)
    edit({})
  }
  return <section className="release-alt panel stack" aria-labelledby="what-if">
    <div className="stack tight">
      <h2 className="row" id="what-if"><GitCompareArrows size={25}/>What if you changed the timing?</h2>
      <p>Compare the same release with a different set of recommendations. Try changing the package gate and check who approves the canary. Experiments leave your score alone.</p>
    </div>
    <div className="split wrap">
      <Segments label="Starting decisions" options={modes} value={mode} onChange={choose}/>
      {changed&&<button className="link" onClick={()=>edit({})}><RotateCcw size={16}/>Undo edits</button>}
    </div>
    <small>
      {mode==='mine'?'Start with the decisions you submitted.':mode==='best'?'Start with every recommendation approved.':'Start with a correction at each of the first five steps. Use the resulting evidence to measure failures and route traffic.'}
      {' '}Even when a recommendation stays the same, new evidence can change whether it is right.
    </small>
    <div role="status" className="r-pair">
      <Receipt run={run} title="Your release"/>
      <Receipt run={trial} title={changed?'Edited release':modes.find(x=>x[0]===mode)[1]}/>
    </div>
    <div className="r-outcome stack tight">
      <strong>{diff.length?'New evidence changes the right answer in '+diff.map(x=>'“'+x.step.title+'”').join(' and ')+'.':'Both releases call for the same decisions.'}</strong>
      <p>{run.board.traffic!==trial.board.traffic?
        'Opening the canary at a different time changes which requests it sees. Test the sample size before applying the error gate.':
        'Review work can overlap a waiting period. A few extra minutes of work may leave the opening time unchanged.'}</p>
      {replaced.length>0&&<p>The original option no longer exists for {replaced.map(i=>stages[i].title).join(', ')}. The approved option is shown instead.</p>}
    </div>
    <div className="r-select">
      <label>Inspect a decision
        <select value={index} onChange={e=>focus(+e.target.value)}>
          {stages.map((x,i)=><option value={i} key={x.id}>{i+1}. {x.title}</option>)}
        </select>
      </label>
      <label>Try a different recommendation
        <select value={path[index]} onChange={e=>edit({...edits,[index]:e.target.value})}>
          {entry.step.options.map(x=><option key={x.id} value={x.id}>{x.label}</option>)}
        </select>
      </label>
    </div>
    <div className="r-alternative stack">
      <div className="stack tight">
        <small>Edited release · Decision {index+1}</small>
        <h3>{entry.step.question}</h3>
        <p>{entry.step.brief}</p>
        <small>In your run, the approved choice was “{initial.step.options.find(x=>x.id===initial.step.correct).label}”</small>
      </div>
      <Explanation entry={entry} detail/>
    </div>
  </section>
}

export default function Debrief({d,run,send,Explanation}) {
  const {s,modal}=useApp()
  const key=releaseKey(run.mission.id)
  const other=missions.find(x=>x.id!==run.mission.id)
  const {summary}=run
  const retry=()=>modal({title:'Repeat the release?',message:'Start again at the pull request. The latest decision log and written answer will be replaced. Your first score and saved rule stay in Review.',action:'Start again',ok:()=>send('reset')})
  return <div className="stack loose release-summary">
    <section className="panel stack">
      <div className="wrap">
        <span className="tag">{run.hits} of 7 approved on first choice</span>
        {s.done[key]?.solvedBefore&&<span className="tag neutral">First run · {s.done[key].firstHits} of 7</span>}
        <span className="tag sky">{run.board.delay} min of review</span>
      </div>
      <h2 tabIndex={-1} className="release-focus">{summary.title}</h2>
      <p>{summary.body}</p>
      <hr/>
      <h3>Change the release rule</h3>
      <p>{summary.recall}</p>
      {!d.reveal?<div className="stack tight">
        <label>Explain it aloud or write your reasoning
          <textarea maxLength={1500} rows={3} value={d.text} onChange={e=>send('write',{text:e.target.value})}/>
        </label>
        <Button variant="secondary" onClick={()=>{send('reveal');jump('.r-model')}}>Compare my reasoning</Button>
      </div>:<div className="stack tight r-model" tabIndex={-1}>
        {d.text&&<blockquote className="r-exhibit">{d.text}</blockquote>}
        <Note type="good" title="Worked answer">{summary.answer}</Note>
      </div>}
      <RuleNote id={key}/>
    </section>
    <Next current={key}/>
    <Alternative run={run} d={d} Explanation={Explanation}/>
    <section className="panel stack">
      <h2>Decision log</h2>
      <p>Open any step to revisit the evidence or check the source.</p>
      <div className="release-past">
        {run.history.map((entry,i)=><details key={entry.step.id}>
          <summary>{i+1}. {entry.step.title} · {entry.right?'Approved':'Corrected'} · {entry.board.clock} UTC</summary>
          <div className="stack tight"><p>{entry.step.brief}</p><strong>{entry.step.question}</strong>
            <Explanation entry={entry} detail/>
            <a className="link" href={'#/guide/'+entry.step.topic}>Study topic {entry.step.topic}<ChevronRight size={16}/></a>
          </div>
        </details>)}
      </div>
      <div className="split wrap">
        <Button href={'#/release/'+other.id} variant="secondary">{other.title}<ArrowRight size={17}/></Button>
        <button className="link" onClick={retry}><RotateCcw size={16}/>Repeat this release</button>
      </div>
    </section>
  </div>
}
