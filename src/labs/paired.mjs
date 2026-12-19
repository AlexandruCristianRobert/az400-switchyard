import {setDraft,mark} from '../core/state.mjs'
const dev='https://learn.microsoft.com/en-us/azure/devops/pipelines/'
const github='https://docs.github.com/en/actions/'
export const traceSources=[
  {label:'Azure Repos PR policies',url:dev+'repos/azure-repos-git?view=azure-devops'},
  {label:'Azure build variables and refs',url:dev+'build/variables?view=azure-devops'},
  {label:'Azure Pipelines conditions',url:dev+'process/conditions?view=azure-devops'},
  {label:'GitHub Actions workflow contexts',url:github+'reference/workflows-and-actions/contexts'},
  {label:'GitHub status checks',url:github+'reference/workflows-and-actions/expressions'}
]
export const events=[
  ['main','Push to main','refs/heads/main'],
  ['branch','Push to feature/fare','refs/heads/feature/fare'],
  ['pr','Open PR to main','refs/pull/42/merge'],
  ['manual','Manual run on release/7','refs/heads/release/7']
]
export const guards=[
  ['success','Success only'],
  ['branch','Main only'],
  ['both','Success and main']
]
export const platforms=['Azure Pipelines','GitHub Actions']
export const outputNames=['No run','Ship skipped','Ship runs']
export const sample={event:'main',pass:false,policy:true,guard:'branch'}
export const scenarios=[
  {...sample,event:'pr',pass:true,policy:false,guard:'success',
    title:'Review a fare change',ask:'An engineer opens a pull request from feature/fare to main. Azure Repos has no build validation policy. If tests run they will pass. Which jobs run?',
    rule:'In Azure Repos Git, build validation on the target branch queues PR checks. A push trigger alone cannot replace that policy. GitHub has a matching pull_request event here.'},
  {...sample,event:'pr',pass:true,guard:'both',
    title:'Test the merged result',ask:'Now Azure Repos also validates PRs. Both tests would pass. Does targeting main make the current ref equal to main?',
    rule:'The target filter selects this PR, then both systems test a merge ref. A comparison with refs/heads/main fails inside either run.'},
  {...sample,title:'A failed test on main',ask:'Tests fail after a push to main. Both authors wrote only the branch expression. Predict the result of Ship.',
    rule:'In Azure, a custom condition replaces the default success check. On GitHub, an if with no status function still has an implicit success() requirement. A failed dependency therefore stops this GitHub job.'},
  {...sample,guard:'both',title:'Repair the gate',ask:'Keep the same failed push. Add an explicit success check to both branch conditions. What changes?',
    rule:'The Azure job now tests the dependency result as well as the ref. Both jobs correctly refuse to ship the failing version.'},
  {...sample,event:'manual',pass:true,guard:'success',title:'An unexpected manual release',ask:'An engineer runs both workflows manually on release/7. Only success is required. The push filters name main. Can the final job still run?',
    rule:'Push filters apply to push events. A separate manual queue or dispatch can run on a different ref. Require the right ref at the shipping job itself.'},
  {...sample,event:'branch',pass:true,guard:'success',title:'An ordinary feature push',ask:'An engineer pushes to feature/fare without a PR. Tests would pass. Does an eligible job make the workflow run?',
    rule:'No push event matches. Job conditions are evaluated only for an existing run. A passing test cannot create that run.'}
]
export function simulate(config,platform) {
  const azure=platform===0
  const {event,pass,guard,policy}=config
  const ref=events.find(x=>x[0]===event)[2]
  const queued=event==='main'||event==='manual'||event==='pr'&&(!azure||policy)
  const trigger=event==='pr'?azure?(policy?'Target policy validates the PR':'No target policy to create a PR run'):'PR base matches main':
    event==='manual'?azure?'Queued manually':'workflow_dispatch received':event==='main'?'Push matches main':'Push misses main filter'
  const test=queued?(pass?'Pass':'Fail'):'No job'
  const main=ref==='refs/heads/main'
  const checkRef=guard!=='success'
  const checkStatus=guard!=='branch'||!azure
  const implicit=!azure&&guard==='branch'
  const ships=queued&&(!checkStatus||pass)&&(!checkRef||main)
  const output=!queued?0:ships?2:1
  const status=azure?'succeeded()':'success()'
  const branch=azure?"eq(variables['Build.SourceBranch'], 'refs/heads/main')":"github.ref == 'refs/heads/main'"
  const condition=guard==='success'?status:guard==='branch'?branch:azure?'and('+status+', '+branch+')':status+' && '+branch
  const rows=[
    ['Event',trigger,queued],
    ['Test',test,queued?pass:null],
    ['Ref',!queued?'No run':checkRef?ref+(main?' · match':' · different'):'No branch check',queued&&checkRef?main:null],
    ['Status',!queued?'No run':checkStatus?status+(implicit?' · implicit':'')+' = '+String(pass):'Default check replaced',queued&&checkStatus?pass:null]
  ]
  const yaml=azure?
    'trigger:\n  branches:\n    include: [main]\n\njobs:\n- job: Test\n  steps:\n  - script: npm test\n- job: Ship\n  dependsOn: Test\n  condition: '+condition+'\n  steps:\n  - script: echo "Ship"':
    'on:\n  push:\n    branches: [main]\n  pull_request:\n    branches: [main]\n  workflow_dispatch:\n\njobs:\n  Test:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v7\n      - run: npm test\n  Ship:\n    needs: Test\n    if: '+condition+'\n    runs-on: ubuntu-latest\n    steps:\n      - run: echo "Ship"'
  return {platform,azure,ref,queued,trigger,test,main,checkStatus,checkRef,implicit,ships,output,rows,condition,yaml}
}
export const newTrace=()=>({step:0,predictions:[null,null],submitted:[],mode:'guided',config:{...sample}})
export function traceScore(d) {
  return d.submitted.reduce((hits,row,i)=>hits+Number(row.every((n,j)=>simulate(scenarios[i],j).output===n)),0)
}
export function updateTrace(s,action) {
  const key='paired'
  const d=s.drafts[key]||newTrace()
  const {type}=action
  const i=d.step
  const finished=d.submitted.length===scenarios.length
  const seen=d.submitted.length>i
  let next=d
  if(type==='mode'&&['guided','free'].includes(action.mode)) next={...d,mode:action.mode}
  if(type==='experiment') {
    const c=scenarios[i]
    next={...d,mode:'free',config:{event:c.event,pass:c.pass,policy:c.policy,guard:c.guard}}
  }
  if(type==='config'&&d.mode==='free') next={...d,config:{...d.config,...action.patch}}
  if(d.mode==='guided') {
    if(type==='pick'&&!seen&&[0,1].includes(action.platform)&&[0,1,2].includes(action.index))
      next={...d,predictions:d.predictions.map((n,j)=>j===action.platform?action.index:n)}
    if(type==='submit'&&!seen&&d.predictions.every(Number.isInteger)) {
      next={...d,submitted:[...d.submitted,d.predictions]}
      if(next.submitted.length===scenarios.length) {
        const hits=traceScore(next)
        s=mark(s,key,{topic:'3.4',count:scenarios.length,hits,firstHits:s.done[key]?.firstHits??hits})
      }
    }
    if(type==='next'&&seen&&!finished) next={...d,step:i+1,predictions:[null,null]}
    if(type==='replay'&&finished) next=newTrace()
  }
  if(next===d) return s
  return setDraft(s,key,next,{title:'Trace two pipeline runs',url:'#/trace'},type==='replay')
}
