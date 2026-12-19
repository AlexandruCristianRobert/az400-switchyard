import {clock,evidence,option} from './material.mjs'

const contract=id=>id==='refunds'?
  'Count every unsuccessful request, including conflicts.':
  'Count only HTTP 5xx responses. A conflict is expected when a seat is taken.'
const stamp=(day,t)=>'datetime('+day+'T'+clock(t)+':00Z)'

export function signal(s) {
  const {day,operation,version}=s.spec
  const all=s.id==='refunds'
  const predicate=all?'Success == false':'ResultCode startswith "5"'
  const group='\n  by AppVersion'
  const weighted=test=>'| summarize Requests=sum(ItemCount),\n    Failures=sumif(ItemCount,\n      '+test+')'+group
  const unsuccessful=option('unsuccessful','Weight every unsuccessful request.',
    all?
      'Each failed request counts, including the 409 conflicts. The sum of ItemCount gives the represented requests in each version.':
      'This would include expected 409 conflicts. The analyst counts only HTTP 5xx responses in the numerator.',
    weighted('Success == false'))
  const server=option('server','Weight only server errors.',
    all?
      'This would hide refund conflicts. The analyst includes every request marked unsuccessful.':
      'The exchange contract excludes 409 conflicts. Only 5xx responses contribute to failures, with all represented requests in the denominator.',
    weighted('ResultCode startswith "5"'))
  const rows=option('rows','Use one vote per stored row.',
    'A row can stand for several requests. The analyst weights the numerator and denominator with ItemCount.',
    '| summarize Requests=count(),\n    Failures=countif(\n      '+predicate+')'+group)
  return {
    topic:'5.2',source:'signal',
    brief:'Version '+version+' is serving 10% of requests. The team needs estimates by version for this two-hour window. '+contract(s.id),
    exhibits:[
      evidence('Workspace query · UTC',
        'AppRequests\n'+
        '| where AppRoleName == "tickets"\n'+
        '| where Name == "'+operation+'"\n'+
        '| where TimeGenerated >= '+stamp(day,s.opened)+'\n'+
        '| where TimeGenerated < '+stamp(day,s.opened+120),'kql'),
      evidence('Three-digit HTTP codes · sample',
        'ResultCode   Success   ItemCount\n'+
        '200          true      5\n'+
        '409          false     3\n'+
        '503          false     1\n\n'+
        'Each row represents ItemCount requests.')
    ],
    question:'Which query ending estimates both failures and total requests per version?',
    correct:all?'unsuccessful':'server',
    options:all?[server,unsuccessful,rows]:[rows,unsuccessful,server],
    rule:'For sampled AppRequests, sum the represented items. Group by version and apply the service’s own failure definition to the numerator.'
  }
}

// Fictional output for a two-hour window. Versioned counts below are
// estimates after applying the sample weights, never exact user counts.
function windowFor(s) {
  const quiet=s.opened>=50
  const includeConflict=s.id==='refunds'
  function group(requests,conflicts,server) {
    const failures=server+(includeConflict?conflicts:0)
    return {requests,conflicts,server,failures}
  }
  const base=quiet?group(5400,12,9):group(9000,24,21)
  const next=quiet?group(600,3,2):group(1000,17,3)
  const decision=next.requests<900?'hold':next.failures*100>next.requests?'rollback':'advance'
  return {quiet,base,next,decision}
}
const ratetext=(n,d)=>(n*100/d).toFixed(2)+'%'
const showCount=n=>String(n).padStart(6)
const line=(version,x)=>version+'    '+showCount(x.requests)+'    '+showCount(x.failures)

export function action(s) {
  const {quiet,base,next,decision}=windowFor(s)
  const {live,version}=s.spec
  const rate=ratetext(next.failures,next.requests)
  const reason=decision==='hold'?
    'Only '+next.requests+' requests reached '+version+'. The minimum is 900. Keep it at 10% while you gather more evidence.':
    decision==='rollback'?
      version+' failed '+next.failures+' of '+next.requests+' requests ('+rate+'). Stop exposure and restore all traffic to '+live+'.':
      version+' failed '+next.failures+' of '+next.requests+' requests ('+rate+'). Advance one wave to 25% and keep observing.'
  const reverse=option('rollback','Route all traffic back to '+live+' and investigate.',
    decision==='rollback'?reason:'This would abandon the candidate without a threshold breach. '+reason)
  const advance=option('advance','Increase '+version+' to 25% and start the next observation window.',
    decision==='advance'?reason:'Expanding now would expose more passengers too soon. '+reason)
  const hold=option('hold','Keep '+version+' at 10% and collect another window.',
    decision==='hold'?reason:decision==='rollback'?
      'Waiting would keep exposing passengers to a known breach. '+reason:
      'All gates for the next wave have cleared. '+reason)
  return {
    topic:'3.5',source:'action',
    brief:'Two hours have passed. The baseline is healthy, rollback is safe and other checks are green. '+
      (quiet?'The delayed start missed the afternoon rush.':'This window included the afternoon rush.'),
    exhibits:[
      evidence('Estimated requests · '+clock(s.opened)+'–'+clock(s.t)+' UTC',
        'Version   Requests  Failures\n'+
        line(live,base)+'\n'+line(version,next)+'\n\n'+
        'Candidate     '+version+'\n'+
        'All versions  '+ratetext(next.failures+base.failures,next.requests+base.requests)+' failed'),
      evidence('Team rule · first match wins',
        contract(s.id)+'\n\n'+
        '1. Below 900 candidate requests, hold.\n'+
        '2. Above 1% candidate failures, roll back.\n'+
        '3. Otherwise advance one wave.','text')
    ],
    question:'Which action follows the release rule for the candidate?',
    correct:decision,
    options:[hold,advance,reverse],
    rule:'Check the amount of evidence first. Then divide candidate failures by candidate requests. A low combined rate can hide trouble in a small rollout.'
  }
}

export function recap(s) {
  const {base,next,decision}=windowFor(s)
  const {version,live}=s.spec
  const title=decision==='rollback'?'Traffic restored to '+live:
    decision==='hold'?'Release paused at 10%':version+' reaches 25%'
  const body='Commit '+s.merge+' produced '+version+' in run #'+s.run+'. The two-hour check found '+
    next.failures+' failures in '+next.requests+' candidate requests ('+ratetext(next.failures,next.requests)+'). '+
    (decision==='hold'?'Wait for enough evidence before changing traffic.':
      decision==='rollback'?'Investigate the regression before proposing a new build.':
      'The next wave needs its own observation window.')
  if(decision==='hold')return {
    title,body,
    recall:'If the same rate held over 1,200 candidate requests and every other check stayed green, what would change?',
    answer:'You would pass the 900-request floor. The rate would remain below 1%, so the team would move to 25% and check again.'
  }
  const alt=s.id==='refunds'?next.server:next.server+next.conflicts
  const recall='The candidate had '+next.conflicts+' conflicts and '+next.server+' server errors in '+next.requests+
    ' requests. What would change if the gate counted '+(s.id==='refunds'?'only 5xx errors?':'both kinds of failure?')
  const answer=alt+' of '+next.requests+' is '+ratetext(alt,next.requests)+'. '+
    (s.id==='refunds'?'The team would advance to 25%.':'That breaches the gate. The team would roll back.')+
    ' Divide by candidate requests alone. Both versions together served '+(base.requests+next.requests).toLocaleString('en-US')+' requests.'
  return {title,body,recall,answer}
}
