import {lessons,transfers} from './content.mjs'

const predictions=lessons.flatMap(lesson=>lesson.steps)
const offsets=lessons.map((_,i)=>lessons.slice(0,i).reduce((n,l)=>n+l.steps.length,0))
const inRange=(n,length)=>Number.isInteger(n)&&n>=0&&n<length
const canPick=(item,n)=>inRange(n,item.choices.length)

export function openTiming() {
  return {version:1,phase:'trace',lesson:0,step:0,pick:null,answers:[],variants:lessons.map(()=>0),transfer:[]}
}

export const predictionIndex=d=>offsets[d.lesson]+d.step
export const isRevealed=d=>d.phase==='trace'&&d.answers.length>predictionIndex(d)
export const timingPosition=d=>[d.phase,d.lesson,d.step,isRevealed(d)].join('/')

function validAnswers(list,items) {
  if(!Array.isArray(list)||list.length>items.length) return false
  for(let i=0;i<list.length;i++) if(!canPick(items[i],list[i])) return false
  return true
}

const keys=Object.keys(openTiming())
// Import only states that the lesson can reach. A missing prediction or untried
// comparison must not turn a partial draft into credit for independent work.
export function validTimingDraft(d) {
  if(!d||typeof d!=='object'||Array.isArray(d)||Object.keys(d).length!==keys.length||
      !keys.every(key=>Object.hasOwn(d,key))||d.version!==1||!inRange(d.lesson,lessons.length)) return false
  if(!Array.isArray(d.variants)||d.variants.length!==lessons.length||
      !validAnswers(d.answers,predictions)||!validAnswers(d.transfer,transfers)) return false
  for(const [i,l] of lessons.entries()) {
    const v=d.variants[i]
    if(!inRange(v,l.compare.variants.length+1)||i<d.lesson&&v===0||i>d.lesson&&v!==0) return false
  }
  const steps=lessons[d.lesson].steps
  if(d.phase==='trace') {
    if(!inRange(d.step,steps.length)||d.variants[d.lesson]!==0||d.transfer.length!==0) return false
    const n=predictionIndex(d)
    if(d.answers.length===n) return d.pick===null||canPick(steps[d.step],d.pick)
    return d.answers.length===n+1&&d.pick===null
  }
  if(d.pick!==null) return false
  if(d.phase==='compare') return d.step===steps.length-1&&d.transfer.length===0&&
    d.answers.length===offsets[d.lesson]+steps.length
  if(d.lesson!==lessons.length-1||d.variants.includes(0)||d.answers.length!==predictions.length) return false
  if(d.phase==='transfer') return inRange(d.step,transfers.length)&&d.transfer.length>=d.step
  return d.phase==='review'&&d.step===transfers.length-1&&d.transfer.length===transfers.length
}

export const timingDraft=value=>validTimingDraft(value)?value:openTiming()

export function timingTransition(d,action) {
  if(!action||action.at!=null&&action.at!==timingPosition(d)) return d
  const {type,index}=action
  const lesson=lessons[d.lesson]
  if(d.phase==='trace') {
    if(!isRevealed(d)) {
      if(type==='choose'&&canPick(lesson.steps[d.step],index)) return {...d,pick:index}
      if(type==='reveal'&&d.pick!==null) return {...d,answers:[...d.answers,d.pick],pick:null}
    } else if(type==='advance') {
      return d.step===lesson.steps.length-1?{...d,phase:'compare'}:{...d,step:d.step+1}
    }
  }
  if(d.phase==='compare') {
    if(type==='edit'&&inRange(index,lesson.compare.variants.length)) {
      const variants=d.variants.slice()
      variants[d.lesson]=index+1
      return {...d,variants}
    }
    if(type==='advance'&&d.variants[d.lesson]!==0) {
      return d.lesson<lessons.length-1?{...d,lesson:d.lesson+1,step:0,phase:'trace'}:
        {...d,step:0,phase:'transfer'}
    }
  }
  if(d.phase==='transfer') {
    if(type==='choose'&&canPick(transfers[d.step],index)) {
      const transfer=d.transfer.slice()
      transfer[d.step]=index
      return {...d,transfer}
    }
    if(type==='back'&&d.step>0) return {...d,step:d.step-1}
    if(type==='advance'&&d.step<transfers.length-1&&d.transfer.length>d.step) return {...d,step:d.step+1}
    if(type==='finish'&&d.step===transfers.length-1&&d.transfer.length===transfers.length)
      return {...d,phase:'review'}
  }
  if(d.phase==='review'&&type==='replay') return openTiming()
  return d
}

export function timingScore(d) {
  if(d?.phase!=='review'||!validTimingDraft(d)) return null
  return {
    hits:transfers.filter((item,i)=>d.transfer[i]===item.correct).length,
    count:transfers.length,
    guided:predictions.filter((item,i)=>d.answers[i]===item.correct).length,
    predictions:predictions.length
  }
}
