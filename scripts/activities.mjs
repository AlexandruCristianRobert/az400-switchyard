import {writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {shorts,objectives,objectiveLinks} from '../src/learn/objectives.mjs'
import {peer} from '../src/assessment/peer.mjs'
import {builds} from '../src/labs/builds.mjs'
import {comparisons} from '../src/labs/comparisons.mjs'

// A compact index lets the planner and search use real titles and skills
// without including every exercise, exhibit and answer in the opening screen.
const index=list=>Object.fromEntries(list.map(x=>[x.id,{title:x.subject||x.title,topic:x.topic}]))
export const summaries={brief:index(shorts),peer:index(peer),assemble:index(builds),compare:index(comparisons)}
export const pins=Object.fromEntries(objectives.map(o=>{
  const links=objectiveLinks(o)
  const exercises=links.filter(a=>!['question','guide','term'].includes(a.kind)).map(a=>a.kind==='sim'?a.id:a.kind+'/'+a.id)
  const ids=links.filter(a=>a.kind==='question').map(a=>a.id)
  return [o.id,{title:o.title,topic:o.topic,exercises,ids}]
}))
if(process.argv[1]===fileURLToPath(import.meta.url)) {
  await writeFile(new URL('../src/data/activities.json',import.meta.url),JSON.stringify(summaries,null,2)+'\n')
  await writeFile(new URL('../src/data/pins.json',import.meta.url),JSON.stringify(pins,null,2)+'\n')
}
