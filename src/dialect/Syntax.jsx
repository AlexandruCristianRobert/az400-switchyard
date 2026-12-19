import React,{useState} from 'react'
import {ArrowRight,ArrowLeftRight,Check,ChevronRight,GitBranch,Lightbulb,Repeat2,Shuffle,Terminal} from 'lucide-react'
import {Button,Heading,Source,Meter,Crumb,Empty,Time,Note,Inline,Next,useApp,jump} from '../base/ui'
import {contrasts} from './examples.mjs'
import {accepts,independent,correctCount,deckFor,decks,checked,side,ended,syntaxSummary,syntaxKey,resultKey,platforms} from './model.mjs'
import {draftFor,updateRound} from './progress.mjs'
import './syntax.css'

const byId=new Map(contrasts.map(c=>[c.id,c]))
const path=key=>'#/syntax/'+key
function Code({item,name,gap=false,hot=false}){
  const pair=item[name]
  const [before,after]=pair.snippet.split('‹‹'+pair.answer+'››')
  const Icon=name==='azure'?Terminal:GitBranch
  return <section className={'dialect-file '+name+(hot?' active':'')} aria-label={platforms[name]}>
    <div className="split wrap">
      <strong><Icon size={17}/> {platforms[name]}</strong>
      {hot&&<small>{gap?'Complete this side':'Your side'}</small>}
    </div>
    <pre><code>{before}{gap?<span className="yaml-hole" aria-label="Blank" role="img">____</span>:<mark>{pair.answer}</mark>}{after}</code></pre>
  </section>
}

function Files({item,dest,gap=false}){
  const order=dest?[dest==='azure'?'github':'azure',dest]:['azure','github']
  return <div className="dialect-files grid-2">
    {order.map(p=><Code key={p} name={p} item={item} gap={p===dest&&gap} hot={p===dest}/>)}
  </div>
}
function Guide({item,level:Title='h3'}){
  return <div className="stack dialect-guide">
    <section className="stack tight">
      <Title className="minor-title">How the two work</Title>
      <p><Inline>{item.rule}</Inline></p>
    </section>
    <Note type="hint" title="Watch for this"><Inline>{item.caution}</Inline></Note>
    <div className="wrap">
      <Source {...item.azure.source}/><Source {...item.github.source}/>
    </div>
  </div>
}
const scoreText=(s,key,d)=>{
  if(d&&!ended(d))return 'Continue · '+(d.index+1)+'/6'
  const result=s.done[resultKey(key)]
  return result?'Review · '+result.hits+'/6':'Start six'
}
function Ledger({stats}){
  return <div className="stack tight">
    <div className="split wrap"><strong>{stats.right} of {stats.total} correct without help</strong><small>{stats.tried} tried</small></div>
    <Meter value={stats.right} total={stats.total} label="YAML entries correct without help"/>
    <small>{stats.retained} recalled on a later day · {stats.due} due for practice</small>
  </div>
}
export function SyntaxMenu(){
  const {s,day}=useApp()
  const [query,search]=useState('')
  const stats=syntaxSummary(s,day)
  const list=contrasts.filter(x=>[x.title,x.group,x.topic,x.intent,x.azure.answer,x.github.answer,
    ...x.azure.accept,...x.github.accept].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  const mixed=s.drafts[syntaxKey('mix')]
  const next=decks.find(d=>s.drafts[syntaxKey(d.id)]&&!ended(s.drafts[syntaxKey(d.id)]))||
    decks.find(d=>!s.done[resultKey(d.id)])||deckFor('mix')
  return <section className="stack loose">
    <div className="dialect-lead">
      <div className="stack">
        <span className="row"><ArrowLeftRight size={19}/>Azure Pipelines · GitHub Actions</span>
        <h2>Same task, different YAML</h2>
        <p>Read one pipeline and type the missing piece in the other. The second round asks for the other side of each pair.</p>
        <div className="wrap">
          <Button href={path(next.id)}><ArrowRight size={17}/>{next.name} · {scoreText(s,next.id,s.drafts[syntaxKey(next.id)])}</Button>
          <Time value={6}/>
        </div>
      </div>
      <div className="dialect-sample" aria-hidden="true">
        <div><small>Azure Pipelines</small><code>{'steps:\n  - '}<mark>script</mark>: echo ready</code></div>
        <div><small>GitHub Actions</small><code>{'steps:\n  - '}<span className="yaml-hole">___</span>: echo ready</code></div>
      </div>
    </div>
    <div className="stack">
      <div className="split wrap"><h2>Practise one area</h2><small>6 decisions per round · 2 directions</small></div>
      <div className="grid-2">
        {decks.slice(0,4).map(deck=>{
          const x=syntaxSummary(s,day,deck.id)
          return <a className="panel stack syntax-deck" href={path(deck.id)} key={deck.id}>
            <div className="split wrap"><span className="tag neutral">{deck.name}</span><small>{x.tried}/{x.total} tried</small></div>
            <div className="stack tight"><h3>{deck.title}</h3><p>{deck.intent}</p></div>
            <span className="link">{scoreText(s,deck.id,s.drafts[syntaxKey(deck.id)])}<ArrowRight size={16}/></span>
          </a>
        })}
      </div>
      <div className="panel grid-2 syntax-mix">
        <div className="stack tight">
          <h3>Mix both platforms</h3>
          <p>Missed entries come first, followed by checks due from earlier days.</p>
          <a className="link" href={path('mix')}><Shuffle size={16}/>{scoreText(s,'mix',mixed)}</a>
        </div>
        <Ledger stats={stats}/>
      </div>
    </div>
    <section className="stack">
      <div className="split wrap">
        <h2>Side-by-side reference</h2>
        <input aria-label="Find a YAML pair" type="search" value={query} onChange={e=>search(e.target.value)} placeholder="Find a key or task…"/>
      </div>
      <div className="dialect-entries">
        {list.map(x=><a href={path('see/'+x.id)} key={x.id} className="list-item">
          <span><small>{x.group} · {x.topic}</small>{x.title}</span><ChevronRight size={16}/>
        </a>)}
      </div>
      {!list.length&&<p>No matching pairs. Try a key such as <code>needs</code>.</p>}
    </section>
  </section>
}
function Reference({item}){
  const members=contrasts.filter(x=>x.group===item.group)
  const index=members.indexOf(item)
  const next=members[(index+1)%members.length]
  return <>
    <Crumb href="#/labs/syntax" parent="YAML pairs">{item.group} · {index+1}/{members.length}</Crumb>
    <Heading title={item.title} description={item.intent}/>
    <Files item={item}/>
    <div className="panel stack">
      <Guide item={item} level="h2"/>
      <div className="wrap">
        <Button href={path(item.group.toLowerCase())}>Practise {item.group.toLowerCase()} <ArrowRight size={16}/></Button>
        <a className="link" href={path('see/'+next.id)}>Next example · {next.title}<ChevronRight size={16}/></a>
      </div>
    </div>
    <small>Each example is a fragment. A complete workflow also needs its surrounding structure.</small>
  </>
}
function RoundEnd({deck,d,send}){
  const {s,day}=useApp()
  const result=s.done[resultKey(deck.id)]
  const hits=correctCount(d)
  const stats=syntaxSummary(s,day,deck.id)
  return <>
    <Crumb href="#/labs/syntax" parent="YAML pairs">{deck.name} · Round complete</Crumb>
    <Heading title={hits+' of 6 without help'} description={hits===6?'Check the other direction, or come back tomorrow for a delayed review.':
      'Open any pair to compare both versions. Mixed practice starts with your misses.'}/>
    <div className="wide-narrow">
      <section className="panel stack">
        <h2>What you typed</h2>
        {d.order.map((key,i)=>{
          const {item,id,dest}=side(key)
          const right=independent(key,d.steps[i])
          return <a className="syntax-record" href={path('see/'+id)} key={key}>
            <span className={'tag '+(right?'':'warm')}>{right?'Correct':d.steps[i].help?'With help':'Revisit'}</span>
            <span className="stack tight"><small>{platforms[dest]} · {item.title}</small>
              <span>{!right&&d.steps[i].text&&<><code>{d.steps[i].text}</code> → </>}<code>{item[dest][0]}</code></span>
            </span>
            <ChevronRight size={17}/>
          </a>
        })}
      </section>
      <aside className="panel stack">
        <h2>{deck.name} progress</h2>
        <Ledger stats={stats}/>
        <p>Each direction has its own review date. Repeating a correct answer today will not count as a later recall.</p>
        {result?.rounds>1&&<small>First round · {result.firstHits}/6 · {result.rounds} rounds in total</small>}
        <Button onClick={()=>send('again')}><Repeat2 size={17}/>{deck.id==='mix'?'Another six':'Practise another round'}</Button>
        {deck.id!=='mix'&&<a className="link" href={path('mix')}>Mixed practice <Shuffle size={16}/></a>}
        <a className="link" href="#/labs/write">Write a file from memory <ArrowRight size={16}/></a>
      </aside>
    </div>
    <Next current={resultKey(deck.id)}/>
  </>
}

function Response({item,dest,source,step,k,advance,last}){
  const matches=accepts(k,step.text)
  const right=independent(k,step)
  const confusion=step.text.trim()===item[source].answer&&!matches
  const hint=matches&&step.help?'You used help on this entry. Try again in mixed practice.':
    confusion?'That is the '+platforms[source]+' spelling.':
    step.text.trim().toLowerCase()===item[dest].answer.toLowerCase()&&!matches?'Check the capitalization of this key.':
    matches?'Both examples now show the completed fragments.':'Compare the highlighted words above.'
  return <section className="panel stack">
    <div className="split wrap">
      <h2 className="spelling-feedback" tabIndex={-1}>{right?'Correct without help':matches?'Correct with help':'Compare the two versions'}</h2>
      <Button onClick={advance}>{last?'See round results':'Next pair'} <ArrowRight size={17}/></Button>
    </div>
    <div className={'syntax-verdict '+(right?'passed':'')}>
      <span>{step.text?<>{'You entered '}<code>{step.text}</code>. </>:null}{hint}</span>
      <span>{platforms[dest]} · <code>{item[dest].answer}</code></span>
      {item[dest].accept.length>0&&<small>Also accepted · {item[dest].accept.map(t=><code key={t}>{t} </code>)}</small>}
    </div>
    <Guide item={item}/>
  </section>
}
function Round({deck}){
  const {s,day,change}=useApp()
  const d=draftFor(s,deck.id,day)
  const k=d.order[d.index]
  const send=(type,text)=>{
    const after=change(prev=>updateRound(prev,deck.id,{type,text,key:k,index:d.index},day))
    if(type==='next'||type==='again')jump(ended(draftFor(after,deck.id,day))?'main':'.syntax-prompt')
    else if(type==='check'||type==='reveal')jump('.spelling-feedback')
  }
  if(ended(d))return <RoundEnd deck={deck} d={d} send={send}/>
  const {id,dest,source}=side(k)
  const item=byId.get(id)
  const show=checked(d)
  const a=item[dest].answer
  return <section className="stack loose syntax-round">
    <Crumb href="#/labs/syntax" parent="YAML pairs" end={<span>{deck.name} · {d.index+1} of 6</span>}>Practise</Crumb>
    <div className="stack tight">
      <div className="split wrap">
        <h1 className="syntax-prompt" tabIndex={-1}>{item.title}</h1>
        <span className="tag sky">{platforms[dest]}</span>
      </div>
      <p><Inline>{item.intent}</Inline></p>
      <Meter value={d.steps.length} total={6} label="Pairs checked"/>
    </div>
    <Files item={item} dest={dest} gap={!show}/>
    {show?<Response k={k} item={item} dest={dest} source={source} step={d.steps[d.index]} advance={()=>send('next')} last={d.index===5}/>:
      <form className="panel stack syntax-entry" onSubmit={e=>{e.preventDefault();if(d.text.trim())send('check',d.text)}}>
        <div className="stack tight">
          <h2>Complete the {platforms[dest]} fragment</h2>
          <label htmlFor="missing"><Inline>{item[dest].cue}</Inline></label>
        </div>
        <div className="syntax-input">
          <input key={k} id="missing" type="text" autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false} value={d.text}
            aria-describedby="spelling-help" placeholder="Type the missing piece" maxLength={88} onChange={e=>send('edit',e.target.value)}/>
          <Button type="submit" disabled={!d.text.trim()}>Check answer <Check size={17}/></Button>
        </div>
        <div className="split wrap">
          <small id="spelling-help">Use the example’s spelling and case. A hint counts as help.</small>
          <div className="wrap">
            {a.length>1&&!d.hint&&<button type="button" className="link" onClick={()=>send('hint')}><Lightbulb size={16}/>First character</button>}
            <button type="button" className="link" onClick={()=>send('reveal')}>Show me</button>
          </div>
        </div>
        {d.hint&&<Note type="hint" title="Hint">The example starts with <code>{a[0]}</code> and has {a.length} characters.</Note>}
      </form>}
  </section>
}
export default function Syntax(){
  const {id,detail}=useApp()
  const deck=deckFor(id)
  if(id==='see'&&byId.has(detail))return <Reference item={byId.get(detail)}/>
  if(!deck)return <Empty title="No such YAML pair" action="Choose a set" to="#/labs/syntax"/>
  return <Round deck={deck}/>
}
