import {mark,setDraft} from '../core/state.mjs'
import {localDay} from '../core/dates.mjs'

export function openStory(story) {
  return {phase:'brief',step:0,log:[],file:story.evidence[0].id,cited:null,pick:null,
    checked:false,explanation:'',revealed:false,rubric:[],transfer:null,transferChecked:false,assisted:false}
}
export const storyKey=story=>'incident/'+story.id
export const firstTry=d=>d.log.filter(x=>x.correct&&!x.hint&&x.attempts===1).length
export function transition(story,d,a) {
  const phase=d.phase
  const step=story.steps[d.step]
  const current=d.log[d.step]||{hint:false,attempts:0,correct:false}
  const line=patch=>{
    const log=d.log.slice()
    log[d.step]={...current,...patch}
    return {...d,log}
  }
  if(a.type==='restart'&&phase==='solved') return {...openStory(story),repeat:true}
  if(a.type==='open'&&phase==='brief') return {...d,phase:'inspect'}
  if(phase==='inspect'){
    if(a.type==='read'&&story.evidence.some(x=>x.id===a.id)) return {...d,file:a.id}
    if(a.type==='cite'&&!d.checked) return {...d,cited:d.file}
    if(a.type==='pick'&&!d.checked&&step.choices[a.index]) return {...d,pick:a.index}
    if(a.type==='hint'&&!d.checked) return {...line({hint:true}),assisted:true}
    if(a.type==='check'&&!d.checked&&d.cited!=null&&d.pick!=null) {
      const correct=d.pick===step.correct&&d.cited===step.evidence
      const result=line({attempts:current.attempts+1,first:current.first||{pick:d.pick,evidence:d.cited},correct})
      return {...result,checked:true}
    }
    if(d.checked&&!current.correct&&a.type==='retry') {
      return {...d,checked:false,pick:d.pick===step.correct?d.pick:null,cited:d.cited===step.evidence?d.cited:null}
    }
    if(d.checked&&current.correct&&a.type==='next') {
      if(d.step===story.steps.length-1) return {...d,phase:'explain'}
      return {...d,step:d.step+1,pick:null,cited:null,checked:false}
    }
  }
  if(phase==='explain') {
    if(a.type==='explanation'&&!d.revealed) return {...d,explanation:a.text.slice(0,2000)}
    if(a.type==='reveal') return {...d,revealed:true}
    if(d.revealed&&a.type==='rubric'&&story.recall.points[a.index])
      return {...d,rubric:d.rubric.includes(a.index)?d.rubric.filter(i=>i!==a.index):[...d.rubric,a.index]}
    if(d.revealed&&a.type==='transfer') return {...d,phase:'transfer'}
  }
  if(phase==='transfer') {
    if(a.type==='pick'&&!d.transferChecked&&story.transfer.choices[a.index]) return {...d,transfer:a.index}
    if(a.type==='finish'&&d.transfer!=null) return {...d,transferChecked:true,phase:'solved'}
  }
  return d
}
export function updateStory(s,story,action,day=localDay()) {
  const key=storyKey(story)
  const before=s.drafts[key]||openStory(story)
  const d=transition(story,before,action)
  if(d===before) return s
  const state=setDraft(s,key,d,{url:'#/investigate/'+story.id,title:story.title},action.type==='restart',day)
  if(d.phase!=='solved') return state
  const passed=d.transfer===story.transfer.correct
  const result={count:story.steps.length,hits:firstTry(d),transfer:passed,points:d.rubric.length,assisted:d.assisted}
  const old=s.done[key]
  return mark(state,key,{...result,firstTransfer:old?.firstTransfer??passed,firstHits:old?.firstHits??result.hits,
    solvedBefore:!!old},day)
}
