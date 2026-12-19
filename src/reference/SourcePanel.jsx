import React,{useEffect,useRef,useState} from 'react'
import {ArrowLeft,ArrowRight,BookOpen,ChevronRight,Lightbulb,Search,X} from 'lucide-react'
import {Button,IconButton,Source,jump} from '../base/ui'
import {learnHome,learnSearch,library} from './library.mjs'
import {searchLibrary} from './search.mjs'

export function SearchPath({item}){
  return <div className="lookup-path">
    <div>
      <small>Search Microsoft Learn</small>
      <strong>{item.query}</strong>
    </div>
    <div>
      <small>Find on the page</small>
      <strong>{item.find}</strong>
    </div>
  </div>
}

export function PageNote({item}){
  return <div className="stack tight page-note">
    <small>Study note · {item.page}</small>
    {item.heading!==item.page&&<h3>{item.heading}</h3>}
    <p>{item.summary}</p>
    <Source url={item.url}>Open Microsoft Learn article</Source>
  </div>
}

export default function SourcePanel({item,clue,ask,close,choose}){
  const [query,search]=useState('')
  const [page,show]=useState(null)
  const [limit,extend]=useState(5)
  const list=searchLibrary(query)
  const source=useRef(null)
  useEffect(()=>{
    if(page)jump('.reference-detail')
    else jump(source)
  },[page])
  function filter(text){
    extend(5)
    search(text)
  }
  return <aside className="reference-panel panel stack" tabIndex={-1} aria-label="Reference notes" ref={source}>
    <div className="split">
      <h2 className="minor-title"><BookOpen size={20}/> Reference notes</h2>
      <IconButton label="Close references" onClick={close}><X size={18}/></IconButton>
    </div>
    {page?<div className="reference-detail stack" tabIndex={-1}>
      <button type="button" className="link" onClick={()=>show(null)}><ArrowLeft size={16}/>Back to sources</button>
      <PageNote item={page}/>
      <Button onClick={choose}>Return to the decision <ArrowRight size={16}/></Button>
    </div>:<>
      <div className="stack tight">
        <label>Search {library.length} study notes
          <input type="search" value={query} maxLength={120} placeholder="Product and one clue…" onChange={e=>filter(e.target.value)}
            onKeyDown={e=>{if(e.key==='Enter'&&list.length&&!e.nativeEvent.isComposing){e.preventDefault();show(list[0])}}}/>
        </label>
        <small>These notes work offline. For live practice, <Source url={learnHome}>search Microsoft Learn</Source></small>
        {!clue?<button type="button" className="link" onClick={ask}><Lightbulb size={16}/>Suggest a search</button>:
          <div className="stack tight query-clue">
            <SearchPath item={item}/>
            <div className="wrap">
              <button type="button" className="link" onClick={()=>filter(item.query)}><Search size={16}/>Try these words</button>
              <Source url={learnSearch(item.query)}>Run this Learn search</Source>
            </div>
          </div>}
      </div>
      <div>
        <small role="status">{list.length?Math.min(limit,list.length)+' of '+list.length+' matching sources':'No matching sources. Try a shorter search.'}</small>
        {list.slice(0,limit).map(x=><button type="button" className="list-item" key={x.id} onClick={()=>show(x)}>
          <span>{x.page}</span><ChevronRight size={17}/>
        </button>)}
        {limit<list.length&&<button type="button" className="link" onClick={()=>extend(library.length)}>Show all matches</button>}
        {!list.length&&<button type="button" className="link" onClick={()=>filter('')}>Clear search</button>}
      </div>
      <button type="button" className="link" onClick={choose}>Return to the decision <ArrowRight size={16}/></button>
    </>}
    <small>The clock continues while you look things up. Each full article opens in a new tab and needs a connection.</small>
  </aside>
}
