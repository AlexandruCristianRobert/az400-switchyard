import {setDraft,mark} from '../core/state.mjs'
export const canarySources=[
  {label:'Safe deployment practices',url:'https://learn.microsoft.com/en-us/azure/well-architected/operational-excellence/safe-deployments'},
  {label:'Canary releases and control groups',url:'https://sre.google/workbook/canarying-releases/'},
  {label:'Azure Pipelines canary strategy',url:'https://learn.microsoft.com/en-us/azure/devops/pipelines/yaml-schema/jobs-deployment-strategy-canary?view=azure-pipelines'}
]
export const targets=[5,25,50,100]
export const policies=[
  {key:'short',title:'Too few requests',rule:'Hold until both groups have at least 500 requests in the current window.'},
  {key:'shared',title:'Baseline unhealthy',rule:'If the baseline error rate is above 1%, pause expansion and investigate the shared service.'},
  {key:'errors',title:'Candidate errors',rule:'Roll back if candidate errors are more than 0.5 percentage points above a healthy baseline.'},
  {key:'slow',title:'Candidate latency',rule:'Roll back if candidate p95 is more than 20% higher than a healthy baseline.'},
  {key:'clear',title:'All checks pass',rule:'Otherwise advance one step. At 50%, the next step completes the release.'}
]
export const decisions=[
  {key:'hold',title:'Hold traffic',help:'Collect another window or investigate.'},
  {key:'advance',title:'Advance',help:'Increase traffic by one step.'},
  {key:'reverse',title:'Roll back',help:'Return all traffic to the stable version.'}
]
export const canaryWindows=[
  {version:42,percent:5,requests:4000,baseline:[19,200],candidate:[1,210],
    note:'The station is opening. Both trains are on time and only a few passengers have bought a ticket.',
    explain:'One failure in 200 requests is 0.5%. The rate looks fine, but a tiny sample can hide a regression. Hold at 5% and collect enough evidence.'},
  {version:42,percent:5,requests:20000,baseline:[95,200],candidate:[40,210],
    note:'More passengers are arriving. The service-wide error indicator is still below 1%.',
    explain:'The stable version fails 0.5% of requests. The candidate fails 4%. The gap is 3.5 percentage points, even though the combined rate is just 0.675%. Rolling back limits further exposure.'},
  {version:43,percent:5,requests:20000,baseline:[95,200],candidate:[7,213],
    note:'A corrected build is ready. It has passed the same preproduction checks and begins a fresh rollout at 5%.',
    explain:'The error gap is 0.2 percentage points and p95 is 6.5% higher. Both are within policy. Advance to 25%.'},
  {version:43,percent:25,requests:12000,baseline:[180,310],candidate:[62,315],
    note:'Both versions use the same payment service. Support reports failures on several routes.',
    explain:'Baseline errors reached 2%. Treat this as a possible shared incident. Freeze rollout and investigate before attributing the failures to the new version.'},
  {version:43,percent:25,requests:12000,baseline:[45,200],candidate:[15,260],
    note:'The payment incident is resolved. Error counts have returned to normal. Inspect the slower end of the distribution.',
    explain:'Both error rates are 0.5%. The candidate p95 has moved from 200 to 260 ms relative to baseline, a 30% increase. That breaches the latency condition, so roll back.'},
  {version:44,percent:5,requests:20000,baseline:[76,200],candidate:[9,240],
    note:'A build with a new query plan enters the first cohort. Read the exact threshold wording.',
    explain:'The difference is exactly 0.5 percentage points. The p95 increase is exactly 20%. Neither exceeds the stated limits. The sample is complete, so advance to 25%.'},
  {version:44,percent:25,requests:12000,baseline:[45,220],candidate:[9,215],
    note:'A new observation window is complete. Compare proportions before comparing raw counts.',
    explain:'The stable rate is 0.5% and the candidate rate is 0.3%. The candidate is also slightly faster at p95. Advance to 50%.'},
  {version:44,percent:50,requests:10000,baseline:[25,206],candidate:[26,217],
    note:'Half of new requests now go to the candidate. A full window has passed during peak ticket sales.',
    explain:'The error rate difference is 0.02 percentage points. The p95 increase is about 5.3%. The last gate passes. Promote the candidate and continue monitoring after rollout.'}
]
const rate=group=>100*group.errors/group.total
export function evaluate(w) {
  const size=Math.round(w.requests*w.percent/100)
  const cohort=(pair,total)=>{
    const row={total,errors:pair[0],latency:pair[1]}
    return {...row,rate:rate(row)}
  }
  const b=cohort(w.baseline,w.requests-size)
  const c=cohort(w.candidate,size)
  const errorGap=c.rate-b.rate
  const p95=100*(c.latency-b.latency)/b.latency
  const combined=100*(c.errors+b.errors)/w.requests
  // Compare integer quantities to keep decimal boundaries exact.
  const reason=Math.min(c.total,b.total)<500?'short':b.errors*100>b.total?'shared':
    (c.errors*b.total-b.errors*c.total)*200>c.total*b.total?'errors':
      5*c.latency>6*b.latency?'slow':'clear'
  const action=['shared','short'].includes(reason)?'hold':reason==='clear'?'advance':'reverse'
  const next=action==='hold'?w.percent:action==='reverse'?0:targets[targets.indexOf(w.percent)+1]
  return {b,c,errorGap,p95,combined,reason,action,next}
}
export const blend=(share,base,canary)=>((100-share)*base+share*canary)/100
export const newCanary=()=>({index:0,log:[],action:null,reason:null,tried:false})
export const firstPass=d=>d.log.filter(x=>x.correct).length
export function updateCanary(s,action) {
  const key='rollout'
  const d=s.drafts[key]||newCanary()
  const w=canaryWindows[d.index]
  const current=w&&evaluate(w)
  const {type,value}=action
  let next=d
  if(type==='reset'&&!w) next=newCanary()
  if(w&&!d.tried) {
    if(type==='action'&&decisions.some(x=>x.key===value)) next={...d,action:value}
    if(type==='reason'&&policies.some(x=>x.key===value)) next={...d,reason:value}
    if(type==='check'&&d.action&&d.reason) {
      const first={action:d.action,reason:d.reason,correct:current.action===d.action&&current.reason===d.reason}
      const log=d.log[d.index]?d.log:[...d.log,first]
      next={...d,log,tried:true}
    }
  } else if(w&&d.tried) {
    const right=current.action===d.action&&current.reason===d.reason
    if(type==='retry'&&!right) next={...d,tried:false,action:null,reason:null}
    if(type==='next'&&right) {
      next={...d,index:d.index+1,action:null,reason:null,tried:false}
      if(next.index===canaryWindows.length) {
        const hits=firstPass(next)
        s=mark(s,key,{topic:'3.5',count:next.index,hits,firstHits:s.done[key]?.firstHits??hits})
      }
    }
  }
  return d===next?s:setDraft(s,key,next,{title:'Control a canary release',url:'#/rollout'},type==='reset')
}
