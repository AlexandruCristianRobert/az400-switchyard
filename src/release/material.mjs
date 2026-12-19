// Briefs, references and fictional build receipts. Times are minutes since
// 14:00 UTC on two independent release days.
export const missions=Object.freeze([
  Object.freeze({
    id:'refunds',title:'Refund a cancelled train',time:22,topic:'3.5',
    brief:'A snow closure has stranded passengers. Lead the release of a same-day refund fix from a pull request to a live traffic decision.',
    goal:'Prove which build reached passengers and decide how far it should go. A second reviewer catches unsafe choices. Corrections take time and can change what you see next.'
  }),
  Object.freeze({
    id:'exchange',title:'Change a return ticket',time:22,topic:'3.5',
    brief:'Passengers can switch to a later train. Lead a second release with a different review policy, pipeline layout and definition of failure.',
    goal:'Trace the exact version, find the right approver and explain your traffic decision. A second reviewer checks each choice. Rework can change the next decision.'
  })
])

export const stages=Object.freeze([
  ['policy','Protect the merge'],
  ['jobs','Gate the package'],
  ['artifact','Trace the build'],
  ['identity','Check access'],
  ['approval','Release the canary'],
  ['signal','Measure failures'],
  ['action','Decide on traffic']
].map(([id,title])=>Object.freeze({id,title})))

export const specs={
  refunds:{
    day:'2026-12-19',pr:418,tip:'3d914f8',live:'6.4.0',version:'6.4.1',
    pipeline:'Ticket promotion',operation:'POST /refunds',definition:32,
    receipts:[[7841,'ab91f2d'],[7853,'96edc1b'],[7860,'d27a216'],[7882,'167ad84']]
  },
  exchange:{
    day:'2026-12-21',pr:437,tip:'a8f4b77',live:'6.5.0',version:'6.5.1',
    pipeline:'Ticket delivery',operation:'POST /exchanges',definition:37,
    receipts:[[9021,'e1c7904'],[9033,'cb217a6'],[9040,'9ca49a8'],[9062,'4d96e8f']]
  }
}

const devops='https://learn.microsoft.com/en-us/azure/devops/'
const azure='https://learn.microsoft.com/en-us/azure/'
export const sources={
  policy:{label:'Azure Repos branch policies',url:devops+'repos/git/branch-policies?view=azure-devops'},
  jobs:{label:'Job status and output expressions',url:devops+'pipelines/process/expressions?view=azure-devops'},
  artifact:{label:'DownloadPipelineArtifact inputs',url:devops+'pipelines/tasks/reference/download-pipeline-artifact-v2?view=azure-pipelines'},
  connection:{label:'Authorizing a service connection',url:devops+'pipelines/library/connect-to-azure?view=azure-devops'},
  role:{label:'Azure role assignments and scope',url:azure+'role-based-access-control/overview'},
  approval:{label:'Approvals and checks',url:devops+'pipelines/process/approvals?view=azure-devops'},
  signal:{label:'AppRequests columns',url:azure+'azure-monitor/reference/tables/apprequests'},
  action:{label:'Safe deployment practices',url:azure+'well-architected/operational-excellence/safe-deployments'}
}

const two=n=>String(n).padStart(2,'0')
export const clock=t=>two(14+Math.floor(t/60))+':'+two(t%60)
export const evidence=(title,body,kind='log')=>({title,kind,body})
export const option=(id,label,feedback,code)=>({id,label,feedback,...(code?{code}:{})})
