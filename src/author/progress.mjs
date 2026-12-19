import {mark,setDraft} from '../core/state.mjs'
import {beginRetry} from '../core/practicals.mjs'
import {writingDraft,writingKey,blankFile,hasHelp} from './draft.mjs'
import {exercises} from './content.mjs'
import {check} from './check.mjs'

export const exerciseFor=id=>exercises.find(x=>x.id===id)

export function updateWriting(s,id,a,day){
  const lesson=exerciseFor(id)
  if(!lesson||!a)return s
  const key=writingKey(id)
  const d=writingDraft(s,id)
  const {step}=d
  if(step!==a.step)return s
  const f=d[step]
  const task=lesson[step]
  const save=(value,prior=s)=>setDraft(prior,key,value,{title:lesson.title,url:'#/'+key})
  if(step==='tour'){
    if(a.type==='line'&&Number.isInteger(a.index)&&a.index>=0&&a.index<lesson.example.walk.length)
      return save({...d,index:a.index})
    if(a.type==='start')return save({...d,step:'guided',guided:blankFile(lesson.guided.starter)})
    return s
  }
  if(step==='done'){
    if(a.type==='repeat'&&s.done[key])return save({...d,step:'independent',independent:blankFile()},beginRetry(s,key,day))
    return s
  }
  if(step==='guided'&&f.passed){
    if(a.type==='independent')return save({...d,step:'independent',independent:blankFile()})
    return s
  }
  const patch=changes=>save({...d,[step]:{...f,...changes}})
  if(a.type==='edit'&&typeof a.text==='string'&&a.text.length<=16000&&a.text!==f.text)
    return patch({text:a.text,checked:false})
  if(a.type==='restore')return patch({text:task.starter,checked:false})
  if(a.type==='hint'&&f.hints<task.hints.length)return patch({hints:f.hints+1})
  if(a.type==='reveal'&&!f.revealed)return patch({revealed:true})
  if(a.type==='pattern'&&!f.pattern)return patch({pattern:true})
  if(a.type!=='check'||f.checked||a.text!==f.text||!f.text.trim())return s
  const {passed}=check(id,step,f.text)
  const trial={...f,attempts:f.attempts+1,checked:true,passed}
  if(!passed||step==='guided')return save({...d,[step]:trial})

  const prior=s.done[key]
  const assisted=hasHelp(trial)
  const next=save({...d,step:'done',independent:trial})
  return mark(next,key,{topic:lesson.topic,hits:2,count:2,attempts:trial.attempts,hints:trial.hints,
    assisted,revealed:trial.revealed,pattern:trial.pattern,guidedHelp:hasHelp(d.guided),
    guidedAttempts:d.guided.attempts,firstAssisted:prior?.firstAssisted??assisted,
    firstAttempts:prior?.firstAttempts??trial.attempts,solvedBefore:!!prior},day)
}
