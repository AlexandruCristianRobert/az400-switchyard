import React,{useEffect,useMemo,useRef,useState} from 'react'
import {ArrowRight,ChevronDown,Search,BookOpen,Bookmark,Notebook,Shuffle,RotateCcw} from 'lucide-react'
import {glossary} from '../incidents/glossary.mjs'
import {termBySlug} from './term-links.mjs'
import {useApp,IconButton,Source,Button,Note,Empty,Dialog} from '../base/ui'
import {topicName} from '../core/catalog.mjs'
import {topicBy,domains} from '../core/questions.mjs'
import './glossary.css'

const normalize=t=>t.trim().toLocaleLowerCase('en-US')
function find(s,t,query,onlyPins=false) {
  const match=normalize(query)
  return glossary.filter(entry=>(!t||entry.topic===t||entry.topic.startsWith(t+'.'))&&
    (!onlyPins||s.terms?.includes(entry.term)))
    .map(entry=>{
      const names=[entry.term,...entry.aliases].map(normalize)
      const content=[entry.definition,entry.example,entry.contrast].join(' ').toLowerCase()
      const rank=!match?0:names.includes(match)?4:names.some(x=>x.startsWith(match))?3:names.some(x=>x.includes(match))?2:
        content.includes(match)?1:0
      return {entry,rank}
    }).filter(row=>!match||row.rank).sort((a,b)=>b.rank-a.rank||a.entry.term.localeCompare(b.entry.term))
    .map(row=>row.entry)
}
function Definition({entry,more=true}){
  const {s,change}=useApp()
  const pinned=s.terms?.includes(entry.term)
  const toggle=()=>change(prev=>({...prev,terms:prev.terms?.includes(entry.term)?
    prev.terms.filter(name=>name!==entry.term):[...(prev.terms||[]),entry.term]}))
  return <div className="definition stack tight">
    <p>{entry.definition}</p>
    <div className="usage"><strong>Example</strong><p>{entry.example}</p></div>
    <p>{entry.contrast}</p>
    <div className="row wrap">
      <button className="link" aria-pressed={!!pinned} onClick={toggle}>
        <Bookmark size={16} fill={pinned?'currentColor':'none'}/>{pinned?'Saved term':'Save term'}</button>
      {more&&<a className="link" href={'#/guide/'+entry.topic}>Guide {entry.topic}<ArrowRight size={14}/></a>}
    </div>
    <Source {...entry.source}/>
  </div>
}
function Terms({list,compact=false}) {
  if(!list.length) return <p className="dim">No matching terms. Try another word or clear your filters.</p>
  return <div className="term-list">
    {list.map(entry=><details key={entry.term} className="term" open={list.length===1||undefined}>
      <summary><span>{entry.term}</span><small>{entry.topic}{compact?'':' · '+topicName(entry.topic)}</small><ChevronDown size={17}/></summary>
      <Definition entry={entry} more={!compact}/>
    </details>)}
  </div>
}
export function Lookup({topic,query='',close}) {
  const {s}=useApp()
  const [text,search]=useState(query)
  const list=find(s,text?'':topic,text)
  return <Dialog title="Look up a term" close={close}>
    <input type="search" value={text} data-start="" onChange={e=>search(e.target.value)}
      placeholder="Search all terms" aria-label="Search all terms"/>
    {!text&&<small>Showing terms for {topicName(topic)}.</small>}
    <div className="look-up"><Terms key={text} list={list} compact/></div>
    <Button variant="secondary" onClick={close}>Back to my work</Button>
  </Dialog>
}
function Flash({list}){
  const [n,set]=useState(0)
  const [open,show]=useState(false)
  const item=list[n%list.length]
  return <div className="panel stack term-card">
    <small>Explain the term without looking · {n%list.length+1} of {list.length}</small>
    <h2>{item.term}</h2>
    {open?<Definition entry={item}/>:<p>Give an example. Which similar concept could you confuse it with?</p>}
    <div className="wrap">
      {!open?<Button onClick={()=>show(true)}>Show meaning</Button>:<Button onClick={()=>{show(false);set(n+1)}}>Next term <ArrowRight size={16}/></Button>}
      <Button variant="plain" onClick={()=>{set(n+1);show(false)}}>Skip</Button>
    </div>
  </div>
}
export default function Glossary(){
  const {s,detail}=useApp()
  const found=termBySlug.get(detail)
  const [topic,filter]=useState(Object.hasOwn(topicBy,detail)?detail:'')
  const [query,search]=useState(found?.term||'')
  const [saved,pin]=useState(detail==='saved')
  const [flash,cards]=useState(false)
  const exact=found&&!topic&&!saved&&query===found.term
  const list=exact?[found]:find(s,topic,query,saved)
  return <div className="glossary">
    <div className="learning-filters">
      <div className="filter-field"><Search size={18}/><input aria-label="Find a term" type="search" placeholder="Find a term or abbreviation" value={query} onChange={e=>search(e.target.value)}/></div>
      <select value={topic} onChange={e=>filter(e.target.value)} aria-label="Filter terms">
        <option value="">All topics</option>
        {domains.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}
        {Object.values(topicBy).map(x=><option key={x.id} value={x.id}>{x.id} · {x.name}</option>)}
      </select>
    </div>
    <div className="split wrap">
      {exact?<button className="link" onClick={()=>search('')}>Browse all {glossary.length} terms</button>:
        <small role="status">{list.length} of {glossary.length} terms</small>}
      <div className="wrap">
        <button className="link" aria-pressed={saved} onClick={()=>pin(!saved)}><Bookmark size={17} fill={saved?'currentColor':'none'}/>{saved?'Show all terms':'Saved terms'}</button>
        <Button variant="secondary" onClick={()=>cards(!flash)}>{flash?'View list':'Test yourself'}</Button>
      </div>
    </div>
    {flash&&list.length?<Flash key={query+topic+saved} list={list}/>:<Terms key={query+topic+saved} list={list}/>}
  </div>
}
