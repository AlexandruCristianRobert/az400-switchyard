import {mark,setDraft} from '../core/state.mjs'
import {timingDraft,timingScore,timingTransition} from './model.mjs'

const key='timing'
const meta={url:'#/timing',title:'Variable timing'}

export function updateTiming(s,action,day) {
  const before=timingDraft(s.drafts[key])
  const after=timingTransition(before,action)
  if(after===before) return s
  const next=setDraft(s,key,after,meta,action.type==='replay',day)
  if(after.phase!=='review') return next
  const {hits,count}=timingScore(after)
  const prior=s.done[key]
  return mark(next,key,{topic:'3.4',count,hits,firstHits:prior?.firstHits??prior?.hits??hits,
    solvedBefore:!!prior},day)
}
