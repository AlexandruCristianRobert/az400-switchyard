import {route} from './route.mjs'
import {previewProfile} from './state.mjs'
import {budget,localDay} from './dates.mjs'

// A forecast describes time available to the route, not a promise that
// every minute will be filled. Tomorrow's review depends on today's answers.
export function forecast(s,changes,day=localDay()){
  const profile=previewProfile(s,changes,day)
  const calendar=route(profile,day)
  const days=calendar.days.filter(d=>d.date>=day&&!['exam','past'].includes(d.id))
  const study=days.filter(d=>d.id!=='rest')
  const rests=days.length-study.length
  const mins=d=>Math.min(budget(profile,d.date),d.id==='final'?45:Infinity)
  const available=study.reduce((sum,d)=>sum+mins(d),0)
  const combined=study.filter(d=>d.combined?.length).length
  const papers=study.filter(d=>['a','b'].includes(d.id)).map(d=>({
    date:d.date,id:d.id,name:'Rehearsal '+d.id.toUpperCase(),full:mins(d)>=80,minutes:mins(d)
  }))
  const final=study.findLast(d=>d.id==='final')?.date
  return {profile,calendar,days,study,rests,available,combined,papers,final}
}
