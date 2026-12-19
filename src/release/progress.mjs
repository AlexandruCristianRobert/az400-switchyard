import {missions,simulate,validRun} from './index.mjs'
import {mark,setDraft} from '../core/state.mjs'

export const releaseKey=id=>'release/'+id
export const missionFor=id=>missions.find(x=>x.id===id)
const fresh=()=>({picks:[],pending:null,feedback:false,text:'',reveal:false})
export const releaseDraft=(s,id)=>s.drafts[releaseKey(id)]||fresh()
export function validReleaseDraft(id,d){
  if(!d||!validRun(id,d.picks)||typeof d.feedback!=='boolean'||typeof d.reveal!=='boolean'||
    typeof d.text!=='string'||d.text.length>1500)return false
  const run=simulate(id,d.picks)
  if(d.feedback&&!d.picks.length)return false
  if((d.feedback||!run.complete)&&(d.reveal||d.text))return false
  return d.pending===null||!d.feedback&&!!run.step?.options.some(o=>o.id===d.pending)
}

export function updateRelease(s,id,a,day){
  const task=missionFor(id)
  if(!task||!a)return s
  const key=releaseKey(id),d=releaseDraft(s,id)
  const run=simulate(id,d.picks)
  if(a.seen!==run.history.length)return s
  let next=d
  if(d.feedback){
    if(a.type!=='continue')return s
    next={...d,feedback:false}
  }else if(!run.complete){
    if(a.type==='pick'&&run.step.options.some(x=>x.id===a.id))next={...d,pending:a.id}
    if(a.type==='commit'&&d.pending&&a.id===d.pending)
      next={...d,picks:[...d.picks,d.pending],pending:null,feedback:true}
  }else{
    if(a.type==='reset')next=fresh()
    if(a.type==='write'&&!d.reveal&&typeof a.text==='string')next={...d,text:a.text.slice(0,1500)}
    if(a.type==='reveal')next={...d,reveal:true}
  }
  if(next===d)return s
  const meta={title:task.title,url:'#/'+key}
  const out=setDraft(s,key,next,meta,a.type==='reset',day)
  if(a.type!=='continue'||!run.complete)return out
  const prior=s.done[key]
  return mark(out,key,{topic:task.topic,hits:run.hits,count:run.count,delay:run.board.delay,
    firstHits:prior?.firstHits??run.hits,solvedBefore:!!prior},day)
}

// The comparison starts from the submitted run. A different amount of
// rework may change an approver or the sample available at a later step.
// Preserve the learner's recommendations if they still appear on screen.
export function alternate(id,picks,edits={},mode='mine') {
  const submitted=simulate(id,picks)
  if(!submitted.complete)throw Error('Finish the release before comparing decisions.')
  let run=simulate(id)
  const path=[]
  const replaced=[]
  for(const [i,previous] of picks.entries()) {
    const {correct,options}=run.step
    const base=mode==='best'?correct:mode==='delay'&&i<5?options.find(o=>o.id!==correct).id:mode==='delay'?correct:previous
    let choice=edits[i]??base
    if(!options.some(o=>o.id===choice)){
      replaced.push(i)
      choice=correct
    }
    path.push(choice)
    run=simulate(id,path)
  }
  return {run,path,replaced}
}
