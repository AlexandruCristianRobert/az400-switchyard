// An optional study aid. It is local to this tab and has no path into
// assessment deadlines, scores or the day’s completion records.
export const paceKey='switchyard.az400.pace.1'
export const shortWindows=[15,25,45]
export const breakWindow={mode:'break',minutes:5,keys:[],title:'Take a break'}
export const scopeFor=(plan,profile)=>[plan.date,profile.since,profile.goal,profile.priority,plan.minutes].join('|')
const study=t=>!t.completed&&!t.preview&&!['paper','outside'].includes(t.kind)
export function windowFor(plan,minutes=null) {
  if(plan.next?.kind==='paper'||!plan.next)return null
  const group=plan.groups.find(g=>g.items.includes(plan.next))
  const whole=minutes==null
  if(!whole&&!shortWindows.includes(minutes))return null
  const considered=whole?(group?.items||[]):plan.tasks
  let used=0
  const tasks=[]
  for(const item of considered) {
    if(!study(item))continue
    if(!whole&&used+item.time>minutes)continue
    tasks.push(item)
    used+=item.time
    if(whole)continue
    // Once a block supplies enough work, leave the last few minutes for a
    // rule in the learner’s own words instead of starting another subject.
    if(minutes-used<4)break
  }
  if(!tasks.length)return null
  return {mode:'work',minutes:whole?used:minutes,used,tasks,keys:tasks.map(t=>t.key),
    title:whole?group.title:'Short session'}
}
export function startClock(scope,choice,now=Date.now()) {
  const full=choice.minutes*60*1000
  return {scope,title:choice.title,mode:choice.mode,keys:choice.keys.slice(),full,end:now+full,left:null}
}
export const remainingMs=(clock,now=Date.now())=>clock?
  Math.max(0,Math.min(clock.full,clock.left??clock.end-now)):0
export const remainingSeconds=(clock,now=Date.now())=>Math.ceil(remainingMs(clock,now)/1000)
export function switchClock(clock,now=Date.now()) {
  if(!clock||remainingMs(clock,now)===0)return clock
  return clock.left!=null?{...clock,end:now+clock.left,left:null}:{...clock,left:remainingMs(clock,now),end:null}
}
export function readClock(text,scope) {
  let clock
  try {clock=JSON.parse(text)}catch{return null}
  if(!clock||clock.scope!==scope||!['work','break'].includes(clock.mode)||
    typeof clock.title!=='string'||clock.title.length>140||
    !Number.isSafeInteger(clock.full)||clock.full<60000||clock.full>4*3600000||
    !Array.isArray(clock.keys)||clock.keys.length>65||!clock.keys.every(k=>typeof k==='string'&&k.length<160))return null
  if(clock.mode==='break'&&(clock.full!==300000||clock.keys.length))return null
  if(clock.mode==='work'&&!clock.keys.length)return null
  if(clock.end===null&&Number.isSafeInteger(clock.left)&&clock.left>0&&clock.left<=clock.full)return clock
  return clock.left===null&&Number.isSafeInteger(clock.end)&&clock.end>0?clock:null
}
export function pacedTasks(clock,plan) {
  if(clock?.mode!=='work')return []
  const byKey=new Map(plan.tasks.map(t=>[t.key,t]))
  return clock.keys.map(k=>byKey.get(k)).filter(Boolean)
}
