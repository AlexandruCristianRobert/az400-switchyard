import placement from './placement.mjs'
import rehearsalA from './rehearsal-a.mjs'
import rehearsalB from './rehearsal-b.mjs'
import processes from './processes.mjs'
import source from './source.mjs'
import builds from './builds.mjs'
import releases from './releases.mjs'
import infra from './infrastructure.mjs'
import security from './security.mjs'
import monitoring from './monitoring.mjs'
import {extensions,tips,followUps} from '../extensions/index.mjs'

// The authoring tables name the exact destination. Keys match the app's completion records.
const destinations={
  timing:['timing','Trace the variables'],
  rollout:['rollout','Run the canary'],
  slot:['slot','Try the slot swap'],
  trace:['paired','Trace both runs'],
  investigate:['incident','Investigate the case'],
  brief:['brief','Try the short lesson'],
  build:['assemble','Rebuild the steps'],
  compare:['compare','Compare decisions'],
  review:['peer','Review a proposal'],
  guide:['guide','Read the guide step'],
  lab:['lab','Open the YAML lab']
}

const collections=[
  placement,rehearsalA,rehearsalB,
  processes,source,builds,releases,infra,security,monitoring
]
const entries=new Map()
function activity(path) {
  const [section,part,detail]=path.split('/')
  const [kind,action]=destinations[section]
  const target=kind==='peer'?detail:part
  const key=kind+(target?'/'+target:'')
  return {kind,key,url:'#/'+path,action}
}
for(const rows of collections) for(const [id,topic,concept,path,advice,candidates,prompt,answer] of rows) {
  const check=Object.freeze({prompt,answer})
  const card=Object.freeze({id,topic,concept,advice,...activity(path),check})
  if(entries.has(id)) throw Error('Repeated coaching entry '+id)
  entries.set(id,{card,candidates:[...candidates,...(followUps.get(id)||[])]})
}

// A change of constraints can make a different exercise more useful than
// the original lesson. These activities directly teach the follow-up skill.
const paths={
  'xr-b34-2':'lab/artifact',
  'xr-a37-2':'guide/5.2/2',
  'xt-cp-range-read':'brief/1.3-04'
}
for(const {id,topic,original} of extensions) {
  const {concept,advice,prompt,answer}=tips.get(id)
  const parent=entries.get(original).card
  const check=Object.freeze({prompt,answer})
  const card=Object.freeze({...parent,...(paths[id]?activity(paths[id]):{}),id,topic,concept,advice,check})
  // A pair attached to a held-out assessment can point only to its sibling.
  const siblings=followUps.get(original).filter(q=>q!==id)
  const candidates=siblings.length?siblings:original.startsWith('cp-')?[original]:[]
  if(entries.has(id)) throw Error('Repeated coaching entry '+id)
  entries.set(id,{card,candidates})
}

export const coaching=id=>entries.get(id)?.card??null

// Each list contains only hand-matched, stand-alone practice. Never backfill by broad topic.
export function related(id,{exclude=[],records={},limit=3}={}) {
  const pool=entries.get(id)?.candidates||[]
  const omitted=new Set(exclude)
  const n=Number.isInteger(limit)&&limit>0?limit:0
  return pool.filter(q=>!omitted.has(q))
    .sort((a,b)=>Number(!!records[a])-Number(!!records[b])||
      (records[a]?.day||'').localeCompare(records[b]?.day||'')||
      (records[a]?.tries||0)-(records[b]?.tries||0))
    .slice(0,n)
}

// Make a short set of never-attempted examples, one per difficult decision.
// The original question has its own recall schedule. A transfer attempt must
// never make a missed original "correct" or postpone its next review.
export function newSituations(s,{limit=5,rows}={}) {
  if(!Number.isInteger(limit)||limit<1)return []
  const excluded=new Set([...(s.active?.rows||[]),...(rows||[])].map(r=>r.id))
  const wanted=rows&&new Set(rows.map(r=>r.id))
  const ranking=r=>!r.right?r.confidence===2?6:5:r.uncertain?4:r.corrected&&!r.retained?2:0
  const candidates=Object.entries(s.records)
    .filter(([id,r])=>(!wanted||wanted.has(id))&&coaching(id)&&!r.blank&&ranking(r)>0)
    .sort(([x,a],[y,b])=>ranking(b)-ranking(a)||b.day.localeCompare(a.day)||
      Number(coaching(y).topic.startsWith('3.'))-Number(coaching(x).topic.startsWith('3.')))
  const result=[]
  for(const [id] of candidates) {
    const pick=related(id,{limit:100}).find(q=>!s.records[q]&&!excluded.has(q))
    if(!pick)continue
    result.push({from:id,id:pick})
    excluded.add(pick)
    if(result.length>=limit)break
  }
  return result
}

function priority(row) {
  if(row.blank) return 3
  if(!row.right) return row.confidence===2?6:5
  if(row.confidence!=null&&row.confidence<2) return 4
  return row.flag?1:0
}

// Choose one decision within the report's target topic, preserving paper order for ties.
export function coachRow(result,topicId) {
  let best=null,score=0
  for(const row of result?.rows||[]) {
    const card=coaching(row?.id)
    if(!card||typeof row.right!=='boolean'||topicId&&card.topic!==topicId) continue
    const rank=priority(row)
    if(rank>score) {
      best=row
      score=rank
    }
  }
  return best
}
