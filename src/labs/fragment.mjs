import {setDraft,mark} from '../core/state.mjs'
import {shuffled} from '../core/questions.mjs'
import {builds,buildBy} from './builds.mjs'
import {comparisons,comparisonBy} from './comparisons.mjs'

export {builds,buildBy,comparisons,comparisonBy}
export const puzzleKey=x=>(x.pieces?'assemble/':'compare/')+x.id
const topicUrl=x=>'#/'+(x.pieces?'build/':'compare/')+x.id
const valid=(n,len)=>Number.isInteger(n)&&n>=0&&n<len
export function openPuzzle(x,rng=Math.random) {
  const count=x.pieces?x.pieces.length:x.options.length
  const indices=Array.from({length:count},(_,i)=>i)
  const order=shuffled(indices,rng)
  if(x.pieces&&order.slice(0,-1).every((n,i)=>n===i)) order.unshift(order.pop())
  return {order,answers:x.pieces?[]:[null,null,null],checked:false,hints:false,attempts:0,first:null}
}
export const marks=(x,answers)=>x.pieces?x.slots.map((_,i)=>answers[i]===i):
  [...x.cases.map((c,i)=>c[1]===answers[i]),answers[2]===x.clue]
export const allowed=(x,d)=>d.answers.length===(x.pieces?x.slots.length:3)&&d.answers.every(Number.isInteger)
export const solvedPuzzle=(x,d)=>d.checked&&marks(x,d.answers).every(Boolean)
export function playPuzzle(x,d,a) {
  if(a.type==='restart'&&d.checked) return openPuzzle(x)
  if(d.checked) {
    if(a.type!=='retry'||solvedPuzzle(x,d)) return d
    return {...d,checked:false}
  }
  const {index}=a
  const answers=d.answers.slice()
  if(x.pieces) {
    if(a.type==='toggle'&&valid(index,x.pieces.length)) {
      if(answers.includes(index)) answers.splice(answers.indexOf(index),1)
      else if(answers.length<x.slots.length) answers.push(index)
      else return d
      return {...d,answers}
    }
    if(a.type==='move'&&valid(index,answers.length)&&[-1,1].includes(a.direction)&&valid(index+a.direction,answers.length)) {
      answers.splice(index+a.direction,0,...answers.splice(index,1))
      return {...d,answers}
    }
    if(a.type==='hints') return {...d,hints:true}
    if(a.type==='clear') return {...d,answers:[]}
  } else if(a.type==='pick'&&valid(a.group,3)&&valid(a.index,3)){
    answers[a.group]=a.index
    return {...d,answers}
  }
  if(a.type==='check'&&allowed(x,d)) {
    const score=marks(x,d.answers).filter(Boolean).length
    return {...d,checked:true,first:d.first??score,attempts:d.attempts+1}
  }
  return d
}
export function updatePuzzle(s,x,a) {
  const key=puzzleKey(x)
  const base=s.drafts[key]||openPuzzle(x)
  const d=playPuzzle(x,base,a)
  const result=setDraft(s,key,d,{title:x.title,url:topicUrl(x)},a.type==='restart'&&d!==base)
  if(a.type!=='check'||d===base||!d.checked||(x.pieces&&!solvedPuzzle(x,d))) return result
  const old=s.done[key]
  const hits=marks(x,d.answers).filter(Boolean).length
  return mark(result,key,{topic:x.topic,count:d.answers.length,hits,firstHits:old?.firstHits??d.first,
    assisted:d.hints||d.attempts>1,solvedBefore:!!old,attempts:d.attempts})
}
