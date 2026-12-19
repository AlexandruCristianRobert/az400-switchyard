import {systems} from './systems.mjs'
import {pipelineScenes} from './pipelines.mjs'

const examples={...pipelineScenes}
for(const [id,{prompt,context,options}] of Object.entries(systems)) {
  examples[id]={
    prompt,context,
    controls:[{name:'Try a different input',options:options.map(x=>x.label)}],
    simulate:choice=>options[choice]
  }
}

export function worked(id){return Object.hasOwn(examples,id)?examples[id]:null}
export function readScene(scene,selections) {
  const values=scene.controls.map((c,i)=>{
    const choice=selections?.[i]
    return Number.isInteger(choice)&&choice>=0&&choice<c.options.length?choice:0
  })
  return scene.simulate(...values)
}
export function combinations(scene){
  return scene.controls.reduce((prev,control)=>prev.flatMap(row=>control.options.map((_,i)=>[...row,i])),[[]])
}
