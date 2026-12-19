import {setDraft,mark} from '../core/state.mjs'
import {beginRetry} from '../core/practicals.mjs'
import {localDay} from '../core/dates.mjs'
import {library,emptyLookup,validLookup,lookupURL,lookupKey,elapsedMs,referenceFor} from './library.mjs'

function transition(current,event,now){
  if(event.type==='start'&&['ready','paused','held'].includes(current.phase))
    return {...current,phase:'open',started:now}
  if(current.phase!=='open')return current
  switch(event.type){
    case 'pick':return {...current,selected:event.choice}
    case 'reference':return current.used?current:{...current,used:true}
    case 'hint':return {...current,used:true,clue:true}
    case 'check':case 'hold':case 'pause':{
      const phase=event.type==='check'?'checked':event.type==='hold'?'held':'paused'
      return {...current,phase,elapsed:elapsedMs(current,now),started:null}
    }
    default:return current
  }
}

// Opening a new lookup pauses any earlier stopwatch. Reading a Microsoft
// Learn tab, switching windows or refreshing keeps the original start time.
export function updateLookup(s,id,event,day=localDay(),now=Date.now()){
  const item=referenceFor(id)
  if(!item||!event||!Number.isSafeInteger(now)||now<0)return s
  const key=lookupKey(id)
  const d=s.drafts[key]||emptyLookup()
  if(event.phase!==d.phase)return s
  if(event.type==='retry')return d.phase==='checked'?beginRetry(s,key,day):s
  if(event.type==='check'&&event.choice!==d.selected)return s
  const next=transition(d,event,now)
  if(next===d||!validLookup(id,next))return s
  if(event.type==='start'){
    for(const entry of library){
      const k=lookupKey(entry.id)
      const other=s.drafts[k]
      if(k!==key&&other?.phase==='open'){
        s=setDraft(s,k,transition(other,{type:'pause'},now))
      }
    }
  }
  let out=setDraft(s,key,next,{title:item.title,url:lookupURL(id)})
  if(next.phase!=='checked')return out
  const prior=s.done[key]
  const hits=Number(next.selected===item.correct)
  return mark(out,key,{topic:item.topic,count:1,hits,used:next.used,clue:next.clue,elapsed:next.elapsed,
    firstHits:prior?.firstHits??hits,firstUsed:prior?.firstUsed??next.used,firstElapsed:prior?.firstElapsed??next.elapsed},day)
}
