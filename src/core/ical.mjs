import {validDay,localDay} from './dates.mjs'

// RFC 5545, sections 3.1, 3.3.5 and 3.6.1. Use floating time so 18:00 is
// the learner's local evening. Each event covers study only, never the exam.
const encoder=new TextEncoder()
function line(text) {
  let out='',length=0
  for(const char of text) {
    const n=encoder.encode(char).length
    if(length+n>75) {out+='\r\n ';length=1}
    out+=char
    length+=n
  }
  return out+'\r\n'
}
const escaped=value=>String(value).replace(/[\\;,]/g,t=>'\\'+t).replace(/\r\n?|\n/g,'\\n')
const stamp=now=>new Date(now).toISOString().replace(/[-:]|\.\d{3}/g,'')
export const validStart=t=>typeof t==='string'&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(t)
export function calendarEvents(rows,{time,now=Date.now()}={}) {
  if(!validStart(time)) return []
  const events=[]
  for(const {day:d,plan:p} of rows) {
    if(!validDay(d.date)||['exam','past','rest'].includes(d.id)||!p.next||p.date!==d.date) continue
    const start=d.date+'T'+time
    if(new Date(start+':00').getTime()<=now) continue
    const groups=p.groups.filter(x=>!x.complete)
    const remaining=p.remaining+Math.max(0,groups.length-1)*5
    const reserve=['a','b'].includes(d.id)&&p.next.kind==='paper'?30:0
    // Future review, recall and debrief tasks depend on answers the learner
    // hasn't given yet. Hold the available window while it is still empty.
    // A session underway today or completed in part needs only the balance.
    const future=d.date>localDay(now)&&!p.finished
    const length=future?p.minutes:Math.min(p.minutes,Math.ceil((remaining+reserve)/5)*5)
    if(length<=0) continue
    events.push({date:d.date,start:start.replace(/[-:]/g,'')+'00',length,
      title:'AZ-400 · '+d.title,goal:d.goal,sections:groups.map(g=>g.title)})
  }
  return events
}

export function asCalendar(events,{href,alert=false,now=Date.now()}={}) {
  const base=new URL('./',href)
  if(!['http:','https:'].includes(base.protocol)||base.username||base.password) throw Error('Open Switchyard in a browser to export the calendar.')
  if(!events.length) throw Error('There are no upcoming sessions at this time.')
  const lines=['BEGIN:VCALENDAR','PRODID:-//Switchyard//AZ-400 study plan//EN','VERSION:2.0','CALSCALE:GREGORIAN']
  for(const e of events) {
    const url=new URL('#/day/'+e.date,base).href
    const description=[e.goal,'',...e.sections.map((x,i)=>(i+1)+'. '+x),'',url].join('\n')
    lines.push('BEGIN:VEVENT','UID:switchyard-az400-'+e.date+'@'+base.hostname,'DTSTAMP:'+stamp(now),
      'DTSTART:'+e.start,'DURATION:PT'+e.length+'M','SUMMARY:'+escaped(e.title),
      'DESCRIPTION:'+escaped(description),'URL:'+url,'CLASS:PRIVATE','TRANSP:OPAQUE')
    if(alert) lines.push('BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+escaped(e.title),'TRIGGER:-PT10M','END:VALARM')
    lines.push('END:VEVENT')
  }
  lines.push('END:VCALENDAR')
  return lines.map(line).join('')
}
