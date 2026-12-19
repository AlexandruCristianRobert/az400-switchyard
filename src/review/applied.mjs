// Recaps import lesson data only. Writing a recall sheet never loads the
// YAML grader, compiles an editor or echoes text from a learner’s files.
import {bridgeTeams} from '../assessment/bridge-teams.mjs'
import {bridgePipelines} from '../assessment/bridge-pipelines.mjs'
import {bridgeOps} from '../assessment/bridge-ops.mjs'
import {peer} from '../assessment/peer.mjs'
import {builds} from '../labs/builds.mjs'
import {comparisons} from '../labs/comparisons.mjs'
import {exercises} from '../author/content.mjs'
import {blueprint,sources as designSources} from '../designer/lessons.mjs'
import {referenceFor} from '../reference/library.mjs'
import {scenarios,simulate as trace,traceSources} from '../labs/paired.mjs'
import {canaryWindows,canarySources} from '../labs/canary.mjs'
import {slotSteps,slotSources} from '../slots/mission.mjs'
import {timingSources,lessons,transfers} from '../timing/content.mjs'
import {simulate,validRun,missions,stages} from '../release/index.mjs'
import {sources} from '../release/material.mjs'
import {briefCues} from './applied-briefs.mjs'
import {peerCues} from './applied-peer.mjs'
import {assemblyCues,comparisonCues,writingCues} from './applied-labs.mjs'
import {pairedCues,slotCues,rolloutCues,timingCues,releaseCue} from './applied-simulations.mjs'

const byId=list=>new Map(list.map(x=>[x.id,x]))
const briefs=byId([...bridgeTeams,...bridgePipelines,...bridgeOps])
const proposals=byId(peer)
const assemblies=byId(builds)
const comparisonsById=byId(comparisons)
const workshops=byId(exercises)
const full=(list,count)=>Array.isArray(list)&&list.length===count
function card([prompt,answer,index=0],reference) {
  const source=Array.isArray(reference)?reference[index]:reference
  return {prompt,answer,source:{url:source.url,label:source.label}}
}
function puzzle(kind,id,d,record) {
  if(kind==='lookup'){
    const item=referenceFor(id)
    return item?card([item.recall,item.rule],{url:item.url,label:item.page}):null
  }
  if(kind==='designer'){
    const l=blueprint(id)
    return l?.solution?card([l.recall,l.rule],designSources[id==='capacity'?'capacity':d?.platform||l.platform]):null
  }
  if(kind==='brief'){
    const lesson=briefs.get(id)
    if(!lesson)return null
    const miss=d?.checked&&full(d.answers,2)?lesson.fields.findIndex((f,i)=>d.answers[i]!==f.correct):-1
    return card(briefCues[id][miss<0?0:miss],lesson.source)
  }
  if(kind==='peer'){
    const p=proposals.get(id)
    if(!p)return null
    const verdict=d?.checked?d.verdict===p.agreed:record?.verdict
    return card(peerCues[id][verdict===false?0:1],p.source)
  }
  if(kind==='compare'){
    const x=comparisonsById.get(id)
    if(!x)return null
    const miss=d?.checked&&full(d.answers,3)?x.cases.findIndex((c,i)=>d.answers[i]!==c[1]):-1
    return card(comparisonCues[id][miss<0?2:miss],x.sources)
  }
  if(kind==='assemble'){
    const x=assemblies.get(id)
    return x?card(assemblyCues[id][record?.assisted?0:1],x.source):null
  }
  if(kind==='write'){
    const x=workshops.get(id)
    return x?card(writingCues[id][record?.assisted?0:1],x.sources):null
  }
  return null
}

function paired(d) {
  const missed=full(d?.submitted,scenarios.length)?
    scenarios.findIndex((c,i)=>[0,1].some(p=>trace(c,p).output!==d.submitted[i]?.[p])):-1
  // The branch-only condition is the best cross-platform contrast when
  // there is no recorded error to address.
  return card(pairedCues[missed<0?2:missed],traceSources)
}
function timing(d) {
  if(d?.phase==='review'&&full(d.transfer,transfers.length)) {
    const missed=transfers.findIndex((x,i)=>d.transfer[i]!==x.correct)
    if(missed>=0)return card(timingCues[missed],timingSources)
    const steps=lessons.flatMap(l=>l.steps)
    const guided=full(d.answers,steps.length)?steps.findIndex((x,i)=>d.answers[i]!==x.correct):-1
    if(guided>=0)return card(timingCues[guided<lessons[0].steps.length?0:guided===lessons[0].steps.length?1:2],timingSources)
  }
  return card(timingCues[0],timingSources)
}
function rollout(d) {
  const missed=full(d?.log,canaryWindows.length)?d.log.findIndex(x=>x?.correct===false):-1
  return card(rolloutCues[missed<0?1:missed],canarySources)
}
function slot(d) {
  const i=full(d?.log,slotSteps.length)?d.log.findIndex(x=>x?.correct===false):-1
  if(i<0)return card(slotCues[1][1],slotSources)
  const answers=d.log[i].answers
  const field=slotSteps[i].fields.findIndex((f,j)=>f.correct!==answers?.[j])
  return card(slotCues[i][field<0?0:field],slotSources)
}
function release(id,d) {
  if(!missions.some(x=>x.id===id))return null
  if(!full(d?.picks,stages.length)||!validRun(id,d.picks))
    return card(releaseCue(id),sources.action)
  const run=simulate(id,d.picks)
  // Earlier rework can change the approver or the sample for a later miss.
  // Revisit that final decision with the evidence the learner actually saw.
  const missed=run.history.slice().reverse().find(x=>!x.right)
  if(missed)return card(releaseCue(id,missed),missed.source)
  return card(['Roll back above 1%, else advance. Baseline had 9,000 requests. '+run.summary.recall,run.summary.answer],sources.action)
}

export function appliedPrompt(s,item) {
  if(!item||typeof item.key!=='string')return null
  const [kind,id,other]=item.key.split('/')
  if(kind!==item.kind||other!==undefined||id==='')return null
  // During a retry the draft belongs to the new attempt. Use the completed
  // activity’s own cue until that new attempt has a submitted outcome.
  const d=item.active||s?.redo?.[item.key]?null:s?.drafts?.[item.key]
  if(id)return kind==='release'?release(id,d):puzzle(kind,id,d,item.record)
  switch(kind) {
    case 'timing':return timing(d)
    case 'slot':return slot(d)
    case 'rollout':return rollout(d)
    case 'paired':return paired(d)
    default:return null
  }
}
