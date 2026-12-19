import {localDay} from '../core/dates.mjs'
import {mark,setDraft} from '../core/state.mjs'
import {newRound,correctCount,independent,deckFor,checked,ended,validRound,syntaxKey,resultKey,spell} from './model.mjs'

export const draftFor=(s,deck,date)=>s.drafts[syntaxKey(deck)]||newRound(s,deck,date)
export function updateRound(s,deck,action,date=localDay()) {
  const name=deckFor(deck)
  if(!name||!action)return s
  const key=syntaxKey(deck)
  const d=draftFor(s,deck,date)
  const meta={title:name.title,url:'#/syntax/'+deck}
  const save=(value,state=s)=>setDraft(state,key,value,meta)
  if(ended(d)){
    if(action.type==='again')return save(newRound(s,deck,date))
    return s
  }
  const k=d.order[d.index]
  if(action.key!==k||action.index!==d.index)return s
  if(checked(d)){
    if(action.type!=='next')return s
    const next={...d,index:d.index+1}
    if(!ended(next))return save(next)
    const result=resultKey(deck)
    const prior=s.done[result]
    const hits=correctCount(d)
    const state=setDraft(s,key,next)
    return mark({...state,last:state.last?.key===key?null:state.last},result,{count:6,hits,
      rounds:(prior?.rounds||0)+1,firstHits:prior?.firstHits??hits,topic:name.topic},date)
  }
  if(action.type==='edit'){
    const next={...d,text:action.text}
    return validRound(deck,next)&&d.text!==action.text?save(next):s
  }
  if(action.type==='hint')return d.hint?s:save({...d,hint:true})
  const reveal=action.type==='reveal'
  if(!reveal&&(action.type!=='check'||action.text!==d.text||!d.text.trim()))return s
  const step={text:d.text,help:d.hint||reveal,day:date}
  const scored=independent(k,step)
  const syntax={...s.syntax,[k]:spell(s.syntax?.[k],scored,date)}
  return save({...d,steps:[...d.steps,step],hint:false,text:''},{...s,syntax})
}
