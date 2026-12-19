import {inspectJobs} from './shape.mjs'

export const designs=[
  {id:'join',title:'Protect the package',topic:'3.4',minutes:5},
  {id:'parallel',title:'Run tests together',topic:'3.4',minutes:6},
  {id:'capacity',title:'Choose the smallest pool',topic:'3.3',minutes:5},
  {id:'cleanup',title:'Keep the failure report',topic:'3.2',minutes:6},
  {id:'create',title:'Build a release graph',topic:'3.5',minutes:10}
]
export const designFor=id=>designs.find(x=>x.id===id)
export const designKey=id=>'designer/'+id
const bounded=(x,low,high)=>Number.isInteger(x)&&x>=low&&x<=high
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
const exact=(d,fields)=>obj(d)&&Object.keys(d).every(k=>fields.includes(k))&&fields.every(k=>Object.hasOwn(d,k))
export function validDesign(id,d){
  if(!(designFor(id)||id==='free')||!exact(d,['jobs','minutes','slots','platform','fail','checked','attempts','help','answer']))return false
  if(!['github','azure'].includes(d.platform)||!bounded(d.slots,1,4)||!Array.isArray(d.jobs)||
    !d.jobs.every(j=>exact(j,['id','needs','always'])&&typeof j.always==='boolean'&&Array.isArray(j.needs))||
    !inspectJobs(d.jobs).ok||!obj(d.minutes)||Object.keys(d.minutes).length!==d.jobs.length||
    d.jobs.some(j=>!Object.hasOwn(d.minutes,j.id)||!bounded(d.minutes[j.id],1,20)))return false
  if(d.fail!==null&&!d.jobs.some(j=>j.id===d.fail))return false
  if(typeof d.checked!=='boolean'||!bounded(d.attempts,0,1e6)||!bounded(d.help,0,2)||d.checked&&d.attempts===0)return false
  if(id==='free')return d.answer===null&&!d.checked&&d.attempts===0&&!d.help
  return d.answer===null||bounded(d.answer,0,2)&&d.checked
}
