import {mark,setDraft} from '../core/state.mjs'
import {slotDraft,stepSlot,firstPass,slotSteps} from './model.mjs'

export function updateSlot(s,action,day) {
  const d=slotDraft(s.drafts.slot)
  const next=stepSlot(d,action)
  if(d===next) return s
  if(next.index===slotSteps.length) {
    const hits=firstPass(next)
    const prior=s.done.slot
    s=mark(s,'slot',{topic:'3.5',count:slotSteps.length,hits,firstHits:prior?.firstHits??prior?.hits??hits,
      solvedBefore:!!prior},day)
  }
  return setDraft(s,'slot',next,{title:'Swap the booking service',url:'#/slot'},action.type==='reset',day)
}
