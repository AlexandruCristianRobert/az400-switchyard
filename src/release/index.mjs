// The only saved inputs are a mission ID and option IDs. Replay derives the
// evidence, correction time, score and final routing from those inputs.
import {missions,stages,specs,sources,clock} from './material.mjs'
import {policy,jobs,artifact} from './build.mjs'
import {identity,approval} from './access.mjs'
import {signal,action,recap} from './observe.mjs'

export {missions,stages}

const decisions=[policy,jobs,artifact,identity,approval,signal,action]
const minutes=[6,8,6,8,6,6,4]

function board(s) {
  const exposed=s.opened!=null
  const traffic=({rollback:0,advance:25,hold:10})[s.action]??(exposed?10:0)
  return {
    clock:clock(s.t),branch:s.run?'main':'pr/'+s.id,commit:s.merge??s.spec.tip,
    run:s.run?'#'+s.run:'Pending',artifact:s.run?s.spec.version:'Pending',
    live:s.spec.live,candidate:traffic?s.spec.version:'None',traffic,
    health:s.action==='rollback'?'Restored':s.action==='advance'?'Healthy':
      s.action==='hold'?'More data needed':s.observed?'Ready to review':exposed?'Observing':'Stable',
    delay:s.delay
  }
}

// Corrections happen during peer review. The previous answer is preserved,
// and the release uses the verified action. All time deltas are fictional.
function apply(s,id,answer,cost) {
  const next={...s,delay:s.delay+cost}
  switch(id) {
    case 'policy':
      next.t+=5+cost
      next.revised=cost>0
      break
    case 'jobs': {
      const slot=Number(s.revised)+2*Number(cost>0)
      const [run,merge]=s.spec.receipts[slot]
      next.t+=11+cost
      next.run=run
      next.merge=merge
      break
    }
    case 'artifact':
      next.t+=4+cost
      break
    case 'identity':
      next.check=s.t+3+cost
      // The exchange team reviews the list after the shift handoff.
      next.t=next.check+(s.id==='exchange'?9:0)
      break
    case 'approval':
      next.opened=Math.max(30,s.t+cost)+2
      next.t=next.opened
      break
    case 'signal':
      // An analyst can correct the query during the observation window.
      next.t+=120
      next.observed=true
      break
    case 'action':
      next.action=answer
      next.t+=1+cost
      break
  }
  return next
}

function visibleOption({id,label,code}) {
  return code?{id,label,code}:{id,label}
}

export function simulate(id,picks=[]) {
  const selected=missions.find(m=>m.id===id)
  const count=stages.length
  if(!selected||!Array.isArray(picks)||picks.length>count)
    throw new TypeError('Invalid release mission or decision list.')
  const mission={...selected}
  const history=[]
  let s={id,spec:specs[id],t:0,delay:0}
  let hits=0,step=null
  for(let i=0;i<count;i++) {
    const {source,options,rule,...content}=decisions[i](s)
    const current={...stages[i],...content,options:options.map(visibleOption)}
    if(i===picks.length) {
      step=current
      break
    }
    const selectedOption=Object.hasOwn(picks,i)&&options.find(x=>x.id===picks[i])
    if(!selectedOption)throw new TypeError('Invalid choice for '+current.id+'.')
    const pick=selectedOption.id
    const right=current.correct===pick
    const cost=right?0:minutes[i]
    hits+=Number(right)
    s=apply(s,current.id,current.correct,cost)
    const feedback=selectedOption.feedback+(right?'':' Review adds '+cost+' minutes of rework.')
    history.push({step:current,pick,right,feedback,rule,source:{...sources[source]},board:board(s)})
  }
  const complete=history.length===count
  return {mission,board:board(s),step,history,complete,hits,count,summary:complete?recap(s):null}
}

export function validRun(id,picks) {
  if(!Array.isArray(picks))return false
  try {
    simulate(id,picks)
    return true
  } catch {
    return false
  }
}
