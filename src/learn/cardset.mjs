import {dueCards,rated} from '../core/memory.mjs'
import {mark,setDraft} from '../core/state.mjs'
import {lessonBy} from '../core/questions.mjs'
import {validDay} from '../core/dates.mjs'

export function promptFor(key) {
  const [topic,i]=key.split('-')
  const index=Number(i)
  const card=lessonBy[topic]?.recall[index]
  return card?{topic,index,...card}:null
}
export function batch(s,day,target='') {
  const extra=typeof target==='string'&&target.startsWith('extra-')?target.slice(6):''
  const saved=validDay(extra)&&s.drafts['cardset/'+extra]?extra:''
  const requested=validDay(target)&&(s.plans[target]?.cards?.length||s.drafts['cards/'+target])?target:''
  const scheduled=saved?'':requested||(s.plans[day]?.cards?.length&&!s.done['cards/'+day]?day:'')
  const key=scheduled?'cards/'+scheduled:'cardset/'+(saved||day)
  const draft=s.drafts[key]
  const order=draft?.order||(scheduled?s.plans[scheduled].cards:dueCards(s.oral,day).slice(0,6))
  const url='#/recall/due/'+(scheduled||'extra-'+(saved||day))
  return {key,url,order,scheduled,draft:draft||{order,index:0,result:[],text:'',revealed:false}}
}
export function updateCards(s,day,target,action) {
  const {key,url,draft:d}=batch(s,day,target)
  const card=d.order[d.index]
  if(!card||card!==action.card||action.index!==d.index) return s
  const save=(prev,patch)=>setDraft(prev,key,{...d,...patch},{title:'Recall earlier cards',url})
  if(!d.revealed&&action.type==='text') return save(s,{text:action.value.slice(0,1500)})
  if(!d.revealed&&action.type==='show') return save(s,{revealed:true})
  if(d.revealed&&action.type==='rate'&&typeof action.right==='boolean') {
    const next=rated(s,card,action.right,day)
    const result=[...d.result,action.right]
    const after=save(next,{index:d.index+1,result,text:'',revealed:false})
    if(result.length===d.order.length) return mark(after,key,{hits:result.filter(Boolean).length,count:result.length},day)
    return after
  }
  return s
}
export function anotherBatch(s,day) {
  // A new optional round leaves the scheduled day's result available.
  const active=s.drafts['cardset/'+day]
  if(active&&active.index<active.order.length) return s
  return setDraft(s,'cardset/'+day,null)
}
