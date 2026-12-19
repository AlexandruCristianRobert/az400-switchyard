import {slotSteps,finalBoard} from './mission.mjs'
export {slotBrief,slotNotes,slotSources,slotSteps} from './mission.mjs'
export {newSandbox,sandboxView,stepSandbox} from './engine.mjs'

const option=n=>Number.isInteger(n)&&n>=0&&n<=2
const pair=(answers,allowBlank=false)=>Array.isArray(answers)&&answers.length===2&&
  [answers[0],answers[1]].every(n=>option(n)||(allowBlank&&n===null))
const solved=(step,answers)=>step.fields.every((field,i)=>field.correct===answers[i])
const record=(o,keys)=>o!=null&&typeof o==='object'&&!Array.isArray(o)&&
  Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k))

export const newSlot=()=>({index:0,answers:[null,null],checked:false,log:[]})
export const firstPass=d=>d.log.filter(x=>x.correct).length

// The saved history describes first attempts only. A correct first attempt can never be retried.
export function validSlotDraft(d) {
  if(!record(d,['index','answers','checked','log'])||typeof d.checked!=='boolean') return false
  const {index,log,checked,answers}=d
  if(!Number.isInteger(index)||index<0||index>slotSteps.length||!pair(answers,true)) return false
  if(!Array.isArray(log)||log.length<index||log.length>Math.min(index+1,slotSteps.length)) return false
  for(let i=0;i<log.length;i++) {
    const row=log[i]
    if(!record(row,['answers','correct'])||!pair(row.answers)||row.correct!==solved(slotSteps[i],row.answers)) return false
  }
  if(index===slotSteps.length) return !checked&&answers.every(n=>n===null)
  if(checked&&(!log[index]||!pair(answers))) return false
  if(log[index]?.correct&&(!checked||!solved(slotSteps[index],answers))) return false
  return true
}

export const slotDraft=value=>validSlotDraft(value)?value:newSlot()

export function stepSlot(d,action) {
  if(!action||action.index!==undefined&&action.index!==d.index) return d
  const step=slotSteps[d.index]
  if(!step) return action.type==='reset'?newSlot():d
  if(!d.checked) {
    if(action.type==='select'&&[0,1].includes(action.field)&&option(action.value)) {
      if(d.answers[action.field]===action.value) return d
      return {...d,answers:d.answers.map((v,i)=>action.field===i?action.value:v)}
    }
    if(action.type==='check'&&pair(d.answers)) {
      const first={answers:d.answers.slice(),correct:solved(step,d.answers)}
      return {...d,checked:true,log:d.log[d.index]?d.log:[...d.log,first]}
    }
    return d
  }
  const right=solved(step,d.answers)
  if((action.type==='retry'&&!right)||(action.type==='next'&&right))
    return {...d,index:d.index+Number(right),answers:[null,null],checked:false}
  return d
}

export function slotView(d) {
  const step=slotSteps[d.index]
  const right=!!step&&d.checked&&solved(step,d.answers)
  const feedback=!step||!d.checked?'':right?step.explain:
    step.fields.map((field,i)=>field.hints[d.answers[i]]).filter(Boolean).join(' ')
  return {board:step?.board||finalBoard,after:right?step.after:null,step,right,feedback}
}
