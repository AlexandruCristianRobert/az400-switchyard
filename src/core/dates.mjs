// Civil-day arithmetic is independent of DST, local UTC offset and time of day.
export const firstGoal = '2026-12-31'
export const lastGoal = '2027-01-31'
export const choices = [15,30,45,60,90,120,150,180,210,240]
const pad = n => String(n).padStart(2,'0')
export function localDay(time=Date.now()) {
  const d = new Date(time)
  return [d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-')
}
export const validDay = d => typeof d==='string' && /^20\d\d-\d\d-\d\d$/.test(d) && Number.isFinite(Date.parse(d)) && new Date(d).toISOString().slice(0,10)===d
export const distance = (from,to) => Math.round((Date.parse(to)-Date.parse(from))/86400000)
export const plus = (d,n) => new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10)
// The same four date styles appear throughout the calendar. Treat the
// input as a civil date even if the device changes time zones mid-session.
const formats=[]
export function formatDay(date,day=false,year=false) {
  const index=(day?1:0)+(year?2:0)
  const formatter=formats[index]??=new Intl.DateTimeFormat('en-GB',{timeZone:'UTC',
    weekday:day?'short':undefined,day:'numeric',month:'short',year:year?'numeric':undefined})
  const stamp=Date.parse(date+'T12:00:00Z')
  return Number.isFinite(stamp)?formatter.format(stamp):'Invalid Date'
}
export const duration = n=> n<60?n+' min':Math.floor(n/60)+'h'+(n%60?' '+n%60+'m':'')
export const clockText = seconds => pad(Math.floor(seconds/60))+':'+pad(seconds%60)
export function newProfile(day=localDay()) {
  return {since:day,goal:day<=firstGoal&&day>='2026-11-01'?firstGoal:'',minutes:180,overrides:{},priority:'pipelines',rate:1}
}
export const budget = (p,day) => p.overrides?.[day] ?? p.minutes
export function updateProfile(profile,changes,today=localDay()) {
  const p={...profile,...changes}
  if(!choices.includes(p.minutes)) throw Error('Choose a study length from the list.')
  if(p.goal!==profile.goal) {
    if(p.goal && (!validDay(p.goal)||p.goal<today||p.goal>lastGoal))
      throw Error('Choose a date from today through 31 January 2027, or study without a target.')
    p.since=today
  }
  if(p.priority!==profile.priority) p.since=today
  return p
}
