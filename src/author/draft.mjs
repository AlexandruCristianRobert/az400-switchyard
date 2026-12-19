import {workshops} from './menu.mjs'

export const writingKey=id=>'write/'+id
export const workshopFor=id=>workshops.find(x=>x.id===id)
export const blankFile=(text='')=>({text,checked:false,passed:false,attempts:0,hints:0,revealed:false,pattern:false})
export const writingDraft=(s,id)=>s.drafts[writingKey(id)]||{step:'tour',index:0,guided:null,independent:null}
export const hasHelp=f=>!!(f?.hints||f?.revealed||f?.pattern)
const uint=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max
function validFile(f) {
  return f!==null&&typeof f==='object'&&typeof f.text==='string'&&f.text.length<=16000&&
    uint(f.attempts,1e6)&&uint(f.hints,2)&&[f.checked,f.passed,f.revealed,f.pattern].every(x=>typeof x==='boolean')&&
    (!f.checked||f.attempts>0)&&(!f.passed||f.checked&&!!f.text.trim())
}
// Only load this small schema at startup. The full parser, grading and
// lesson examples load on demand when a learner opens the editor.
export function validWritingDraft(id,d){
  if(!workshopFor(id)||!d||!uint(d.index,2))return false
  if(d.step==='tour')return d.guided===null&&d.independent===null
  if(!validFile(d.guided))return false
  if(d.step==='guided')return d.independent===null
  if(!d.guided.passed||!validFile(d.independent))return false
  return d.step==='independent'?!d.independent.passed:d.step==='done'&&d.independent.passed
}
