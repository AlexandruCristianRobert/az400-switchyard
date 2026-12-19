// The route and the timer need the grading keys when a timed practice
// expires in the background. Exhibits, choices and feedback load on demand.
import {writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {incidents,challenges} from '../src/core/catalog.mjs'
import {canaryWindows,policies,decisions} from '../src/labs/canary.mjs'
import {scenarios,guards,events} from '../src/labs/paired.mjs'
import {glossary} from '../src/incidents/glossary.mjs'
import {questions,forms,topics,domains,cases,extra,lessonBy} from '../src/core/questions.mjs'
import {coaching,related} from '../src/coach/index.mjs'
import clips from '../public/media/clips.json' with {type:'json'}
import {contrasts} from '../src/dialect/examples.mjs'
const list=new Set(extra.filter(q=>!q.caseId).map(q=>q.id))
const stories=Object.fromEntries(incidents.map(x=>[x.id,{title:x.title,id:x.id,files:x.evidence.map(e=>e.id)}]))
const labs=Object.fromEntries(challenges.map(({id,title,topic,objective,minutes,cases,hints})=>[id,{id,title,topic,objective,minutes,cases,hintCount:hints.length}]))
export const itinerary={
  // Validate a returning learner's saved drafts without loading the examples.
  lessons:Object.fromEntries(Object.values(lessonBy).map(x=>[x.theme,{steps:x.steps.length,recall:x.recall.length}])),
  glossary:glossary.map(x=>x.term),
  clips:clips.map(({id,title,theme,description})=>({id,title,theme,description})),
  syntax:contrasts.map(({id,group,topic,title,azure,github})=>({
    id,group:group.toLowerCase(),topic,title,azure:[azure.answer,...azure.accept],github:[github.answer,...github.accept]
  })),
  canary:{windows:canaryWindows.length,policies:policies.map(x=>x.key),decisions:decisions.map(x=>x.key)},
  trace:{scenarios:scenarios.length,guards:guards.map(([k])=>k),events:events.map(([k])=>k)},
  domains,topics,forms,cases:cases.map(({id,title,focus,ids})=>({id,title,focus,ids})),stories,labs,
  decisions:Object.values(questions).map(q=>[q.id,q.topic,q.kind,q.level||'core',q.options.length,q.correct,
    list.has(q.id)?'library':q.form?'paper':q.caseId?'case':'reserve',related(q.id,{limit:100}),coaching(q.id).concept])
}
if(process.argv[1]===fileURLToPath(import.meta.url)) {
  await writeFile(new URL('../src/data/itinerary.json',import.meta.url),JSON.stringify(itinerary)+'\n')
}
