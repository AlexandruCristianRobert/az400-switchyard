import {evidence,option} from './material.mjs'

export function policy(s) {
  const branch='pr/'+s.id
  const files=evidence('Azure Repos Git · Booking',
    'PR '+s.spec.pr+'   '+branch+' → main\n'+
    'Tip      '+s.spec.tip+'\n'+
    'Status   Ready for review\n'+
    'Next     One more push to the PR')
  if(s.id==='refunds')return {
    topic:'2.1',source:'policy',
    brief:'The booking team is about to update the PR. Every push to a ready PR must start validation without a manual queue. A failed build must block the merge.',
    exhibits:[files,evidence('Current target branch policy',
      'Branch             main\n'+
      'Build validation   None\n'+
      'Pipeline ready     Ticket checks\n'+
      'Path exclusions    None\n'+
      'Bypass permission  None')],
    question:'Which build validation policy should the owner add on main?',
    correct:'automatic',
    options:[
      option('manual','Required with a manual trigger.',
        'A failed check would block the merge, but the next push would wait for someone to queue validation. The owner selects Automatic.'),
      option('automatic','Required with an automatic trigger.',
        'The next push will queue Ticket checks. The team must get a passing result before completing this PR.'),
      option('optional','Optional with an automatic trigger.',
        'Ticket checks would start, but the PR could still complete on a failure. The owner changes the policy to Required.')
    ],
    rule:'The trigger decides when validation starts. The requirement decides whether its result can block completion.'
  }
  return {
    topic:'2.1',source:'policy',
    brief:'Build validation is already required. On the next source push the team wants fresh approval votes from both reviewers. Keep any requests to wait or reject visible.',
    exhibits:[files,evidence('Minimum reviewer policy on main',
      'Minimum approvals   2\n'+
      'Votes on new push   Keep all\n\n'+
      'Alex                Approve\n'+
      'Mina                Approve\n'+
      'Rae                 Wait')],
    question:'Which new-push setting clears exactly the votes the team needs to renew?',
    correct:'positive',
    options:[
      option('everyone','Reset all code reviewer votes.',
        'This would also clear Rae’s request to wait. The owner chooses the option that resets approvals alone.'),
      option('last','Require an approval on the last iteration.',
        'A single approval on the latest revision could suffice alongside an older vote. The owner resets every approval instead.'),
      option('positive','Reset all approval votes.',
        'Alex and Mina must vote again to restore the two approvals. Rae’s request to wait survives the push.')
    ],
    rule:'An approval reset keeps wait and reject votes. A reset of all reviewer votes clears those objections too.'
  }
}

const verdict="eq(dependencies.Verify.outputs['signal.clear'], 'yes')"
const clean=option('strict','Require a clean result and the signal.',
  '',"condition: >-\n  and(not(canceled()),\n      eq(dependencies.Verify.result, 'Succeeded'),\n      "+verdict+')')
const success=option('status','Require success and the signal.',
  '',"condition: >-\n  and(succeeded(),\n      "+verdict+')')
const output=option('signal','Require the signal alone.',
  'A later failure can leave the earlier yes intact. The reviewer adds a status check so a failed run cannot publish.',
  'condition: >-\n  '+verdict)

export function jobs(s) {
  const strict=s.id==='refunds'
  const exact={...clean,feedback:strict?
    'Only Succeeded and a yes together can release the package. A warning, a later failure or a cancellation blocks it.':
    'The exact comparison drops an allowed SucceededWithIssues result. The reviewer keeps the signal and uses succeeded() for status.'}
  const partial={...success,feedback:strict?
    'A job that partially succeeds can pass succeeded(). The reviewer requires the exact Succeeded result for refunds.':
    'The status check accepts both clean and partial success. An absent or negative signal still keeps Bundle closed.'}
  return {
    topic:'3.4',source:'jobs',
    brief:'Verify emits clear before its audit can report partial success or failure. In the same stage, Bundle needs a yes and must stay closed on failure or cancellation.',
    exhibits:[
      evidence('Job excerpt · one agent pool',
        '- job: Verify\n'+
        '  steps:\n'+
        '  - bash: ./classify.sh\n'+
        '    name: signal\n'+
        '  - bash: ./audit.sh\n'+
        '- job: Bundle\n'+
        '  dependsOn: Verify\n'+
        '  # condition goes here\n'+
        '  steps:\n'+
        '  - bash: ./bundle.sh','yaml'),
      evidence('Required behavior · signal is yes',
        'Output   signal.clear   isOutput=true\n\n'+
        'Succeeded             Publish\n'+
        'SucceededWithIssues   '+(strict?'Block':'Publish')+'\n'+
        'Failed                Block\n'+
        'Skipped or canceled   Block\n\n'+
        'A no or missing signal always blocks.')
    ],
    question:'Which condition handles every row of the contract?',
    correct:strict?'strict':'status',
    options:strict?[partial,output,exact]:[partial,exact,output],
    rule:'A custom condition replaces the default success check. For a dependent job, succeeded() also admits partial success.'
  }
}

export function artifact(s) {
  const separate=s.id==='refunds'
  const {version,definition,pipeline}=s.spec
  const exactId=separate?s.run:s.run-1
  const common='buildType: specific\nproject: Switchyard\ndefinition: \''+definition+'\'\n'
  const file='artifactName: booking'
  const fixed=option('pinned','Specify the build ID.',
    separate?
      'Run #'+s.run+' produced booking from '+s.merge+'. The later build cannot replace it in this download.':
      'Run #'+exactId+' is the prior delivery. The reviewer selects the current run so the download follows the tested package.',
    common+'buildVersionToDownload: specific\npipelineId: \''+exactId+'\'\n'+file)
  const current=option('current','Use this pipeline run.',
    separate?
      'This separate promotion run produced no booking artifact. The reviewer pins the source to build #'+s.run+'.':
      'The earlier job in #'+s.run+' published the tested booking package. A later run on main cannot change this selection.',
    'buildType: current\n'+file)
  const latest=option('branch','Use the latest successful run on main.',
    'The newer run #'+(s.run+1)+' also passed on main. The reviewer switches to '+(separate?'the approved build ID.':'the current run.'),
    common+'buildVersionToDownload: latestFromBranch\nbranchName: refs/heads/main\n'+file)
  return {
    topic:'3.1',source:'artifact',
    brief:'The corrected PR passed review and merged. The merge build published booking '+version+'. Verify the DownloadPipelineArtifact@2 inputs before promotion.',
    exhibits:[
      evidence('Build ledger · Switchyard',
        'Definition    '+definition+'\n'+
        'Artifact      booking\n'+
        'Branch        main\n\n'+
        'Run ID   Commit    Build     Ticket\n'+
        String(s.run-1)+'     42be1c8   Passed    Older\n'+
        String(s.run)+'     '+s.merge+'   Passed    Approved\n'+
        String(s.run+1)+'     f76ad20   Passed    Newer\n\n'+
        'The newer run succeeded without deploying.'),
      evidence('Receiving job · '+pipeline,
        (separate?
          'Separate promotion run\nNo local artifact':
          'Later job in build #'+s.run+'\nBundle published booking here')+
        '\nApproved source   '+s.merge+'\nApproved run ID   '+s.run)
    ],
    question:'Which input block retrieves the approved artifact even as main moves?',
    correct:separate?'pinned':'current',
    options:separate?[fixed,current,latest]:[latest,current,fixed],
    rule:separate?
      'For a specific external run, definition identifies the build pipeline and pipelineId identifies its run. A branch alone can move.':
      'The current selector follows the run containing the download task. A later job can consume an artifact from earlier in that same run.'
  }
}
