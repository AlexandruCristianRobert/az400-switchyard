import React,{useEffect,useMemo,useRef,useState} from 'react'
import {ChevronRight,Search} from 'lucide-react'
import {Dialog,go} from './ui'
import {findActivities,groups} from './find.mjs'

const page=16
export default function SearchPanel({close}) {
  const [query,search]=useState('')
  const [group,pick]=useState('All')
  const [visible,count]=useState(page)
  const input=useRef(null)
  const list=useRef(null)
  const results=useMemo(()=>findActivities(query,group),[query,group])
  const quick=!query.trim()&&group==='All'
  useEffect(()=>{
    list.current.scrollTop=0
    count(page)
  },[group,query])
  const visit=index=>list.current.querySelectorAll('a')[index]?.focus()
  const choose=e=>{
    if(e.nativeEvent.isComposing)return
    if(e.key==='Enter'&&results.length){e.preventDefault();close();go(results[0].path)}
    if(e.key==='ArrowDown'&&results.length){e.preventDefault();visit(0)}
  }
  const browse=(e,i)=>{
    if(!['ArrowDown','ArrowUp'].includes(e.key))return
    e.preventDefault()
    const next=i+(e.key==='ArrowDown'?1:-1)
    if(next<0||next>=results.length)return input.current.focus()
    if(next>=visible){
      count(n=>n+page)
      requestAnimationFrame(()=>visit(next))
    }else visit(next)
  }
  return <Dialog title="Find an activity" close={close} wide>
    <div className="search-field">
      <Search size={18}/>
      <input type="search" data-start="" ref={input} value={query} maxLength={120} onChange={e=>search(e.target.value)}
        onKeyDown={choose} aria-label="Search activities" placeholder="Search YAML, OIDC, 3.4…"/>
    </div>
    <div className="search-scope" role="group" aria-label="Filter results">
      {groups.map(name=><button key={name} type="button" onClick={()=>pick(name)} aria-pressed={name===group}>{name}</button>)}
    </div>
    <div className="split wrap search-count">
      <small role="status">{quick?'Quick links':results.length+' result'+(results.length===1?'':'s')}</small>
      {(group!=='All'||query)&&<button type="button" className="link" onClick={()=>{pick('All');search('');input.current.focus()}}>Clear filters</button>}
    </div>
    <div className="search-results" ref={list}>
      {quick&&<div className="row wrap">{['YAML','Tokens','KQL','Canary','GitHub'].map(word=>
        <button className="tag" key={word} onClick={()=>{search(word);input.current.focus()}}>{word}</button>)}</div>}
      {!results.length&&<div className="stack tight">
        <h3>No matching results</h3>
        <p>Try a shorter phrase, a technical term or a lesson number.</p>
        {group!=='All'&&<button className="link" onClick={()=>{pick('All');input.current.focus()}}>Search all sections</button>}
      </div>}
      {results.slice(0,visible).map((r,i)=><a className="list-item" href={'#/'+r.path} key={r.path} onClick={close} onKeyDown={e=>browse(e,i)}>
        <span><small>{r.category}</small>{r.title}</span><ChevronRight size={17}/></a>)}
      {results.length>visible&&<button className="link more-results" type="button" onClick={()=>{
        count(visible+page);requestAnimationFrame(()=>visit(visible))
      }}>Show more results <ChevronRight size={17}/></button>}
    </div>
  </Dialog>
}
