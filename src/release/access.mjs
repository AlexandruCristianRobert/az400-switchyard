import {clock,evidence,option} from './material.mjs'

export function identity(s) {
  const grant=s.id==='refunds'
  const {pipeline,version}=s.spec
  const audit=evidence('Access review · booking-prod',
    'Pipeline        '+pipeline+'\n'+
    'Connection      rail-prod (Azure RM)\n'+
    'Identity        release-bot\n'+
    'Federation      Verified\n'+
    'Connection use  '+(grant?'Pipeline missing':'Authorized')+'\n'+
    'Azure access    '+(grant?'Booking publisher':'Read only')+'\n'+
    'Other grants    None')
  const role=option('role','Assign Booking publisher to release-bot on booking-prod.',
    grant?
      'The identity already has that Azure role. The owner adds '+pipeline+' to the connection’s pipeline permissions.':
      'The identity can now update just booking-prod. The connection and its existing federation stay in place.')
  const scope=option('grant','Authorize '+pipeline+' to use rail-prod in Azure DevOps.',
    grant?
      'Only '+pipeline+' gains access to this connection. The existing identity already has the required Azure permissions.':
      'The pipeline already has that permission. The Azure owner gives release-bot the scoped Booking publisher role.')
  const trust=option('trust','Replace the federated credential on release-bot.',
    'The trust check already passed. A new credential cannot provide the missing '+
      (grant?'permission to use rail-prod. The owner authorizes just this pipeline.':
        'Azure role. The owner assigns Booking publisher on booking-prod.'))
  return {
    topic:'4.1',source:grant?'connection':'role',
    brief:'Run #'+s.run+' is the verified source for '+version+'. The owner checks access before the stage that writes to Azure. Keep the existing secretless connection.',
    exhibits:[
      audit,
      evidence('Scope of the change',
        'Only the named pipeline may use rail-prod. The custom Azure role Booking publisher grants exactly the required operations on the target app. Read access alone cannot publish.','text')
    ],
    question:'Which single change resolves the missing permission?',
    correct:grant?'grant':'role',
    options:grant?[trust,scope,role]:[role,trust,scope],
    rule:'Pipeline permissions control use of a connection. Federation establishes identity. An Azure role at the target scope authorizes the operation.'
  }
}

function windowApproval(s) {
  const early=s.t<30
  const when=early?'14:30':'15:45'
  return {
    topic:'3.6',source:'approval',
    brief:'The only remaining check is the environment approval. The reviewer has verified #'+s.run+'. The app needs two minutes to warm up after the stage starts.',
    exhibits:[
      evidence('Opening the production stage · UTC',
        'Now                   '+clock(s.t)+'\n'+
        'Allowed stage start   14:30–16:00\n'+
        'Approval expires      16:00\n'+
        'Review slots          Now, then 16:15\n'+
        'Other checks          Passed\n'+
        'Agent                 Ready'),
      evidence('Release instruction',
        'Start at the earliest permitted time. Count only the start of this stage against the window. Keep the new version at 10% of traffic for its first two hours.','text')
    ],
    question:'What should the reviewer do with this pending approval?',
    correct:early?'defer':'approve',
    options:[
      option('approve','Approve with immediate effect.',
        early?
          'Immediate approval could start the stage before 14:30. The reviewer checks the clock again and keeps the stage closed until the window opens.':
          'The approval arrived inside the window. All other checks passed, so the stage can start now.'),
      option('later','Leave the approval pending until 16:15.',
        'The request would expire before the reviewer returns. The reviewer acts during this visit and respects the window.'),
      option('defer','Defer approval until '+when+' UTC.',
        early?
          'The reviewer can record the decision now and make it effective at 14:30. The stage waits until the window opens.':
          'A 15:45 start is allowed but wastes the open window. The reviewer approves now.')
    ],
    rule:'An environment approval can take effect in the future. If the window is already open and all checks pass, a deferral adds a wait.'
  }
}

function rosterApproval(s) {
  const first=s.check<30
  const chosen=first?'Iris':'Noah'
  return {
    topic:'3.6',source:'approval',
    brief:'Access is clear for #'+s.run+'. A shift handoff changed the environment approval settings. You need one authorized person to start the two-hour canary at 10%.',
    exhibits:[
      evidence('Environment log · UTC',
        '14:00   Iris is the sole approver\n'+
        (first?clock(s.check)+'   Checks start for this stage\n':'')+
        '14:30   Noah replaces Iris\n'+
        (first?'':clock(s.check)+'   Checks start for this stage\n')+
        clock(s.t)+'   Approval still pending'),
      evidence('On duty',
        'Iris and Noah are both reachable. Their names are configured individually. Vera leads operations but has never been on this approval list. No one has answered the request.','text')
    ],
    question:'Who can approve this running check without restarting it?',
    correct:first?'iris':'noah',
    options:[
      option('noah','Noah',first?
        'Noah joined after checks started. The release owner asks Iris, who was on the list at '+clock(s.check)+'.':
        'Noah had already replaced Iris when this run reached the environment. Noah signs the approval.'),
      option('iris','Iris',first?
        'This request started before the change. Iris can still approve the pending check.':
        'Iris had left the list before checks started. Noah was the sole approver at '+clock(s.check)+'.'),
      option('vera','Vera','The operations lead has no approval grant for this run. The owner contacts '+chosen+' instead.')
    ],
    rule:'Azure Pipelines fixes the reviewer list when approvals and checks begin. A later edit to that list affects future checks.'
  }
}

export const approval=s=>s.id==='refunds'?windowApproval(s):rosterApproval(s)
