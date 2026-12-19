import itinerary from '../data/itinerary.json' with {type:'json'}
import {validDay,plus} from '../core/dates.mjs'

export const decks=[
  {id:'jobs',name:'Jobs',topic:'3.4',title:'Join jobs and handle failures',intent:'Dependencies, runners, parallelism and conditions'},
  {id:'triggers',name:'Triggers',topic:'3.4',title:'Decide when to run',intent:'Branches, paths, pull requests, schedules and upstream builds'},
  {id:'delivery',name:'Delivery',topic:'3.6',title:'Deliver the tested build',intent:'Checkout, reuse, downloads, deployment checks and identity'},
  {id:'data',name:'Data',topic:'3.4',title:'Pass inputs and outputs',intent:'Parameters, secrets, outputs, workspaces and artifacts'},
  {id:'mix',name:'Mixed',topic:'',title:'Mix both platforms',intent:'Revisit missed or due phrases first, then try a less familiar one.'}
]
export const platforms={azure:'Azure Pipelines',github:'GitHub Actions'}
export const deckFor=id=>decks.find(d=>d.id===id)
export const entries=itinerary.syntax
export const itemFor=id=>entries.find(c=>c.id===id)
export const other=platform=>platform==='azure'?'github':'azure'
export const syntaxKey=deck=>'spelling/'+deck
export const resultKey=deck=>'syntax/'+deck
export const keyFor=(id,dest)=>id+'/'+dest
export const keys=entries.flatMap(({id})=>Object.keys(platforms).map(p=>keyFor(id,p)))
const validKeys=new Set(keys)

export function side(key){
  const [id,dest]=key.split('/')
  return {item:itemFor(id),id,dest,source:other(dest)}
}
export function accepts(key,text) {
  if(typeof text!=='string'||!validKeys.has(key))return false
  const {item,dest}=side(key)
  const word=text.trim()
  if(['emit/azure','secret/azure','workspace/azure'].includes(key)){
    return item[dest].some(x=>x.toLowerCase()===word.toLowerCase())
  }
  if(key==='secret/github')return item[dest].includes(word.replace(/proof_key/i,'PROOF_KEY'))
  return item[dest].includes(word)
}
export const independent=(key,step)=>!!step&&!step.help&&accepts(key,step.text)
export const correctCount=d=>d.steps.filter((step,i)=>independent(d.order[i],step)).length
export function syntaxSummary(s,date,deck='mix'){
  const group=keys.filter(k=>deck==='mix'||side(k).item.group===deck)
  const rated=group.map(k=>s.syntax?.[k]).filter(Boolean)
  const tried=rated.length
  const right=rated.filter(x=>x.right).length
  const retained=rated.filter(x=>x.retained>0).length
  const due=rated.filter(x=>x.due<=date).length
  return {total:group.length,tried,right,retained,due,missed:tried-right}
}
const lengths=[0,1,3,6,12,24]
export function spell(old,right,date){
  const later=right&&!!old?.right&&old.day<date&&old.due<=date
  const level=!right?0:later?Math.min(lengths.length-1,old.level+1):old?.level||1
  const due=right&&old?.right&&old.due>date?old.due:plus(date,lengths[level])
  return {day:date,due,level,right,tries:(old?.tries||0)+1,hits:(old?.hits||0)+Number(right),
    retained:right?(old?.retained||0)+Number(later):0}
}

export function newRound(s,deck,date){
  if(!deckFor(deck))throw Error('Choose a comparison set.')
  const record=k=>s.syntax?.[k]
  const priority=k=>{
    const r=record(k)
    if(deck==='mix')return !r?2:!r.right?0:r.due<=date?1:3
    if(!r)return 0
    if(!r.right)return 1
    return r.due<=date?3:4
  }
  const rank=(a,b)=>priority(a)-priority(b)||((record(a)?.tries||0)-(record(b)?.tries||0))||
    (record(a)?.day||'').localeCompare(record(b)?.day||'')
  // An ordinary round teaches the opposite direction on a second pass.
  // The mixed set favours recall after mistakes, including a same-day retry.
  const list=entries.filter(c=>deck==='mix'||c.group===deck)
  const order=list.map(({id},index)=>{
    const dest=index%2?'github':'azure'
    return [keyFor(id,dest),keyFor(id,other(dest))].sort(rank)[0]
  })
  if(deck==='mix'){
    const groups=decks.filter(d=>d.id!=='mix').map(d=>order.filter(k=>side(k).item.group===d.id))
    const seed=groups[0].flatMap((_,i)=>groups.map((group,j)=>group[(i+j)%group.length]))
    seed.sort(rank)
    order.splice(0,order.length,...seed.slice(0,6))
  }
  return {order,steps:[],index:0,text:'',hint:false}
}
export const checked=d=>d.steps.length>d.index
export const ended=d=>d.index===d.order.length
export function validSyntaxRecord(k,r){
  const valid=n=>Number.isSafeInteger(n)&&n>=0&&n<=1000000
  return validKeys.has(k)&&!!r&&validDay(r.day)&&validDay(r.due)&&r.day<=r.due&&
    typeof r.right==='boolean'&&valid(r.tries)&&r.tries>0&&valid(r.hits)&&r.hits<=r.tries&&
    valid(r.level)&&r.level<=5&&valid(r.retained)&&r.retained<=r.hits&&
    (r.right?r.hits>0&&r.level>0:r.level===0&&r.retained===0&&r.day===r.due)
}
export function validRound(deck,d){
  const word=x=>typeof x==='string'&&x.length<=88&&!/[\n\r]/.test(x)
  if(!deckFor(deck)||!Array.isArray(d?.order)||d.order.length!==6||
    !d.order.every(k=>validKeys.has(k)&&(deck==='mix'||side(k).item.group===deck))||
    new Set(d.order.map(k=>side(k).id)).size!==6)return false
  if(!Number.isInteger(d.index)||d.index<0||d.index>6||!Array.isArray(d.steps)||
    d.steps.length<d.index||d.steps.length>Math.min(6,d.index+1)||!word(d.text)||typeof d.hint!=='boolean')return false
  if(!d.steps.every(x=>x&&word(x.text)&&typeof x.help==='boolean'&&validDay(x.day)))return false
  return checked(d)||ended(d)?d.text===''&&!d.hint:true
}
