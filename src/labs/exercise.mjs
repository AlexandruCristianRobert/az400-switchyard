import {assess} from '../pipeline/index.mjs'
import {mark,setDraft} from '../core/state.mjs'
export const labKey=c=>'lab/'+c.id
export function labState(s,c) {
  return s.drafts[labKey(c)]||{text:c.starter,ran:c.starter,attempts:0,hints:0,revealed:false,run:0,opened:false}
}
export const labMode=d=>d.revealed?'Worked example':d.hints?'With hints':'Unaided'
export function updateLab(s,c,action) {
  const key=labKey(c)
  let d=labState(s,c)
  const {type}=action
  switch(type) {
    case 'edit':
      if(typeof action.text!=='string'||action.text.length>16000||d.text===action.text) return s
      d={...d,text:action.text}
      // Undoing a tentative change restores the passed run, without
      // recording a second attempt or a spurious unfinished retry.
      if(s.redo?.[key]&&d.opened&&d.text===d.ran&&assess(c.id,d.ran).passed) {
        const redo={...s.redo}
        delete redo[key]
        return {...s,redo,drafts:{...s.drafts,[key]:d},last:s.last?.key===key?null:s.last}
      }
      break
    case 'run': {
      const result=assess(c.id,d.text)
      const first=result.runs.findIndex(r=>!r.passed)
      d={...d,attempts:d.attempts+1,ran:d.text,opened:true,run:Math.max(0,first)}
      if(result.passed) {
        const previous=s.done[key]
        // A replay after opening the answer must remain distinct from a first independent solution.
        const assisted=d.revealed||d.hints>0
        s=mark(s,key,{topic:c.topic,count:c.cases,hits:c.cases,attempts:d.attempts,hints:d.hints,
          revealed:d.revealed,assisted,firstAssisted:previous?.firstAssisted??assisted,
          firstRevealed:previous?.firstRevealed??d.revealed,firstAttempts:previous?.firstAttempts??d.attempts,
          solvedBefore:!!previous})
      }
      break
    }
    case 'select':
      if(!Number.isInteger(action.index)||action.index<0||action.index>=c.cases) return s
      d={...d,run:action.index,opened:true}
      break
    case 'hint':
      d={...d,hints:Math.min(d.hints+1,c.hints.length)}
      break
    case 'solution':
      d={...d,revealed:true}
      break
    case 'reset':
      d={...d,text:c.starter,ran:c.starter,run:0,opened:false}
      break
    case 'open':
      d={...d,opened:true}
      break
    default: return s
  }
  return setDraft(s,key,d,{title:c.title,url:'#/lab/'+c.id},type==='reset'||type==='edit')
}
export function lineDiff(left,right) {
  // Longest unchanged subsequence. The small exercise texts are bounded, but
  // fall back to a two-block view if a user pastes several thousand lines.
  const a=left.trimEnd().split('\n'),b=right.trimEnd().split('\n')
  if(a.length*b.length>100000||a.length+b.length>380) return null
  const m=Array.from({length:a.length+1},()=>new Uint16Array(b.length+1))
  for(let i=a.length-1;i>=0;i--)
    for(let j=b.length-1;j>=0;j--)
      m[i][j]=a[i]===b[j]?m[i+1][j+1]+1:Math.max(m[i+1][j],m[i][j+1])
  const lines=[]
  let i=0,j=0
  while(i<a.length||j<b.length) {
    if(i<a.length&&j<b.length&&a[i]===b[j]) {
      lines.push({text:a[i],kind:'same',from:++i,to:++j})
    } else if(j===b.length||(i<a.length&&m[i+1][j]>=m[i][j+1])) {
      lines.push({text:a[i],kind:'removed',from:++i})
    } else {
      lines.push({text:b[j],kind:'added',to:++j})
    }
  }
  return lines
}
export function durationOf(jobs) {
  return Math.max(0,...jobs.map(j=>Number.isFinite(j.end)?j.end:0))
}
export function gateOf(job,stages=[]) {
  const record=job.gate?job:stages.find(x=>x.name===job.stage&&x.gate)
  return record&&record.wait>0?{from:record.start-record.wait,to:record.start,result:record.gate}:null
}
export function frame(job,at,stages=[]) {
  const {start,end,status}=job
  const gate=gateOf(job,stages)
  if(at!=null&&gate&&at>=gate.from&&at<gate.to) return 'approval'
  if(at!=null&&start!=null&&at<start) return 'waiting'
  if(at!=null&&end!=null&&at<end&&status!=='skipped') return 'running'
  return job.result==='SucceededWithIssues'?'warning':status
}
export const position=(t,total)=>100*Math.min(1,Math.max(0,t/Math.max(1,total)))+'%'
