import {topics,lessonBy,questions} from '../core/questions.mjs'
import {questions as catalogQuestions} from '../core/planner.mjs'
import {catalog,challenges} from '../core/catalog.mjs'
import activities from '../data/activities.json' with {type:'json'}
import {workshops} from '../author/menu.mjs'
import {designs} from '../designer/draft.mjs'
import {library} from '../reference/library.mjs'

import {objectives} from '../assessment/objectives.mjs'
import {glossary} from '../incidents/glossary.mjs'
import {termSlug} from '../learn/term-links.mjs'
import itinerary from '../data/itinerary.json' with {type:'json'}

const shorthand={
  'gh-join':'needs dependency deploy join github actions',
  'gh-token':'GITHUB_TOKEN permissions contents read github actions',
  'gh-call':'github actions workflow_call reusable inputs secrets',
  template:'Azure pipelines templates parameters extends include',
  pool:'agent demand self-hosted microsoft-hosted capabilities',
  groups:'variable groups library azure key vault',
  upstream:'artifacts version source feed resource pipeline',
  download:'download current resource pipeline artifact',
  environment:'environment approvals checks deployment job',
  rolling:'strategy preDeploy postRouteTraffic maxParallel'
}
const keywords={
  'lab/gh-needs':['needs','github actions jobs','job dependency','job dependencies'],
  'lab/join':['dependsOn','depends on','job dependencies'],
  'write/gh-join':['github actions yaml','runner labels'],
  'write/download':['download','download current'],
  'lab/gh-token':['workflow permissions','permissions'],
  'lab/gh-oidc':['oidc','azure login','id-token'],
  'lab/gh-env':['GITHUB_ENV'],
  'lab/gh-output':['GITHUB_OUTPUT','outputs','needs outputs'],
  'lab/gh-filters':['paths','paths-ignore','paths ignore','branch filters'],
  'lab/signal':['stageDependencies'],
  'lab/parallel':['parallel jobs'],
  'lab/approval':['approvals','checks','deployment approvals'],
  'practice/item/cp-matrix-finish':['fail-fast','failfast','strategy.fail-fast','matrix failure'],
  'timing':['macro syntax','variable evaluation','variable expansion','compile time','runtime'],
  'slot':['deployment slot','slot swap','staging slot'],
  'rollout':['canary','canary deployment','traffic split','traffic percentage'],
  'release/refunds':['rollback simulation','deployment simulation'],
  'learn/terms/term-continuous-integration':['ci/cd']
}
const courses=[
    ...topics.map(t=>['guide/'+t.id,t.name,'Lesson '+t.id,[lessonBy[t.id].title,lessonBy[t.id].intro,lessonBy[t.id].trap].join(' ')]),
    ...Object.values(catalog.stories).map(st=>['investigate/'+st.id,st.title,'Investigation '+st.id,st.brief+' '+st.stakes]),
    ...challenges.map(c=>['lab/'+c.id,c.title,'YAML lab '+c.topic,c.brief+' '+c.objective+' '+c.starter]),
    ...workshops.map(x=>['write/'+x.id,x.title,'Write YAML '+x.topic,x.id+' '+x.platform+' guided blank file from memory syntax '+shorthand[x.id]]),
    ['labs/write','Write YAML from memory','Labs','guided independent Workshop editor from scratch templates'],
    ['designer/free','Pipeline designer','Lab','graph dependencies free design visual YAML builder run simulations job timeline parallel slots'],
    ...designs.map(x=>['designer/'+x.id,x.title,'Lab · Designer '+x.topic,'pipeline designer dependencies graph jobs YAML '+x.id]),
    ['labs/syntax','YAML pairs','Labs','compare Azure Pipelines GitHub Actions reference side by side translate syntax keys'],
    ...itinerary.syntax.map(x=>['syntax/see/'+x.id,x.title,'YAML pair '+x.topic,
      'compare '+x.group+' Azure Pipelines GitHub Actions syntax', [...x.azure,...x.github]]),
    ...Object.entries(activities.brief).map(([id,x])=>['brief/'+id,x.title,'Short lesson '+x.topic,id]),
    ...Object.entries(activities.peer).map(([id,x])=>['review/peer/'+id,x.title,'Peer review '+x.topic,id]),
    ...Object.entries(activities.compare).map(([id,x])=>['compare/'+id,x.title,'Compare '+x.topic,id]),
    ...Object.entries(activities.assemble).map(([id,x])=>['build/'+id,x.title,'Rebuild '+x.topic,id]),
    ['learn/terms','Glossary','Learn','term definition reference vocabulary alias'],
    ['objectives','Exam objectives','Learn','coverage checklist syllabus skills AZ-400 Microsoft'],
    ['briefs','Short lessons','Learn','worked examples filters telemetries CalVer git fat permissions releases Classic task groups'],
    ['review/peer','Review a teammate’s proposal','Practice','explain advice decisions rationale'],
    ['trace','Compare two pipelines','Lab','GitHub Actions Azure Pipelines YAML jobs dependencies'],
    ['timing','Variable timing','Lab','YAML runtime macro expressions compile template environment variables'],
    ['labs/build','Rebuild a workflow','Lab','fragments order pipeline KQL Bicep Git slot swap'],
    ['labs/compare','Compare two decisions','Lab','condition deploy metrics duration failure Git authentication'],
    ['rollout','Control a canary release','Lab','percentage of traffic rollback deployments error budget'],
    ['slot','Swap the booking service','Lab','App Service deployment slot swap staging production sticky settings rollback preview'],
    ['release/refunds','Refund a cancelled train','Release simulation','End to end YAML Azure release pipeline PR job artifact approval telemetry KQL canary project'],
    ['release/exchange','Change a return ticket','Release simulation','End to end deployment gates project identity new version validation pipeline risk release'],
    ['practice','Practise by topic','Practice','questions quiz errors study'],
    ['practice/reference','Reference drills','Practice','look up exam Microsoft Learn search save time Ctrl+F'],
    ...library.map(x=>['practice/reference/'+x.id,x.title,'Practice · Reference '+x.topic,'reference drills Microsoft Learn '+x.page]),
    ['history/activities','Completed activities','Review','results labs simulations designer investigations latest attempt find saved history'],
    ['paper/a','Rehearsal A','Practice','mock test exam timed'],
    ['paper/b','Rehearsal B','Practice','mock test exam timed'],
    ['practice/rehearsals','Rehearsal review','Practice','compare rehearsal papers pacing pace time scores results mistakes error patterns self reflection'],
    ['review','Your review queue','Review','missed questions guessed unsure confidence notes mistakes'],
    ['recap','Personal recap','Review','summary study sheet printable take away final oral flashcards daily review'],
    ['settings','Settings and backups','Preferences','profile export import CloudPrep progress transfer'],
    ['route','Your study plan','Schedule','calendar study deadlines date hours'],
    ['route/skills','Study plan by skill','Schedule','calendar schedule time minutes topics by day by skill optional'],
    ['progress','Your progress','Review','confidence evidence practice track assessment mastery coverage'],
    ['notes','My rules','Review','rules notebook notes my memory'],
    ['history','Results','Review','score history paper rehearsal review reports'],
    ['bookmarks','Saved questions','Review','bookmarks questions saved favourites'],
    ['learn/terms/saved','Saved terms','Review','bookmarks glossary flashcards'],
    ['objectives/pinned','Pinned objectives','Review','saved skills practice tomorrow'],
    ['objectives/open','Skills without practice','Review','untested skills gaps left missing'],
    ['recall/due','Cards due for review','Review','flashcards oral speak practice delayed quiz'],
    ...topics.map(t=>['recall/'+t.id,'Recall · '+t.name,'Recall '+t.id,'oral cards audio listen flashcards '+lessonBy[t.id].title]),
    ...itinerary.clips.map(x=>['video/'+x.id,x.title,'Video '+x.theme,x.description+' transcript captions watch']),
    ...objectives.map(x=>['objectives/'+x.id,x.title,'Objective '+x.id,[x.topic,x.lesson,x.source.label].join(' '),[x.id]]),
    ...glossary.map(x=>['learn/terms/'+termSlug(x.term),x.term,'Term '+x.topic,x.definition,x.aliases]),
    ...Object.values(catalogQuestions).filter(q=>q.group==='library').map(q=>{
      const {skill,prompt,context,exhibit}=questions[q.id]
      return ['practice/item/'+q.id,q.concept,'Question '+q.topic,[skill,context,prompt,exhibit?.text,exhibit?.label,q.id].join(' ')]
    })
]
function fold(text){
  const raw=String(text??'').trim()
  // Punctuation alone identifies the three Azure variable syntaxes.
  if(raw.startsWith('$'+'{{')&&raw.endsWith('}}'))return 'template expression'
  if(raw.startsWith('$[')&&raw.endsWith(']'))return 'runtime expression'
  if(raw.startsWith('$(')&&raw.endsWith(')'))return 'macro syntax'
  return raw.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
}
const compact=s=>s.replaceAll(' ','')
const groupFor=category=>category.startsWith('Term ')?'Terms':category.startsWith('Objective ')?'Skills':
  /^(?:Lab|Write YAML|YAML lab|YAML pair|Compare|Rebuild|Release simulation)/.test(category)?'Labs':
  /^(?:Practice|Peer review|Recall|Question)/.test(category)?'Practice':
  /^(?:Review|Preferences|Schedule)/.test(category)?'Review':'Learn'
export const groups=['All','Learn','Labs','Practice','Terms','Skills','Review']
function row([path,title,category,detail,aliases=[]]){
  const name=fold(title)
  const terms=[...aliases,...(keywords[path]||[])].map(fold)
  const tags=fold(category)
  const other=fold(detail)
  const all=[name,tags,...terms,other].join(' ')
  return {path,title,category,group:groupFor(category),name,tags,terms,other,all,short:compact(name),aliases:terms.map(compact)}
}
export const index=courses.map(row)
const quick=['labs/write','trace','slot','practice','review','objectives','recap','learn/terms','route','settings']
function score(item,phrase,joined,words,group) {
  const {name,tags,terms,other,all,short,aliases}=item
  const exact=name===phrase||short===joined
  const alias=terms.includes(phrase)||aliases.includes(joined)
  const subject=tags.replace(/^[a-z ]+/,'')===phrase
  if(exact)return group==='Terms'?610:600
  if(alias)return group==='Terms'?590:580
  if(subject)return 400+(tags.startsWith('lesson ')?40:0)
  if(name.startsWith(phrase+' '))return 300
  if(terms.some(x=>x.startsWith(phrase+' ')))return 280
  if(name.includes(phrase))return 250
  if(joined.length>=3&&short.includes(joined))return 230
  if(terms.some(x=>x.includes(phrase)))return 225
  let value=0
  for(const w of words){
    if(name.split(' ').includes(w))value+=14
    else if(name.includes(w))value+=10
    else if(terms.some(x=>x.includes(w)))value+=9
    else if(tags.includes(w)||group.toLowerCase()===w)value+=7
    else if(other.includes(w))value+=3
    else if(w.length>4&&w.endsWith('s')&&all.includes(w.slice(0,-1)))value+=2
    else return 0
  }
  return value
}
export function findActivities(query='',filter='All'){
  const phrase=fold(query.slice(0,120)).replace(/\bgh actions\b/g,'github actions')
  if(!phrase&&query.trim())return []
  const joined=compact(phrase)
  const code=/^\d[.]\d(?:-\d\d)?$/.test(query.trim())
  const words=[...new Set(phrase.split(' '))].filter(Boolean)
  const matches=[]
  for(const item of index){
    if(filter!=='All'&&item.group!==filter)continue
    const {path,title,category,group}=item
    if(code&&!(item.tags.endsWith(' '+phrase)||item.terms.includes(phrase)||item.tags.includes(' '+phrase+' ')))continue
    const rank=words.length?score(item,phrase,joined,words,group):filter!=='All'?1:
      quick.includes(path)?quick.length-quick.indexOf(path):0
    if(rank)matches.push({path,title,category,group,rank})
  }
  return matches.sort((a,b)=>b.rank-a.rank)
}
