// Tiny deterministic experiments. The assumptions and numerical inputs in
// each worked example belong to that example, not to an Azure subscription.
const row=(label,text,tone='neutral')=>[label,text,tone]
const state=(label,yes,positive,negative)=>row(label,yes?positive:negative,yes?'active':'warn')
const path=(rows,consequence)=>({type:'path',rows,consequence})
const list=(rows,consequence)=>({type:'list',rows,consequence})
const scene=(prompt,context,controls,simulate)=>({prompt,context,controls,simulate})
const select=(name,...options)=>({name,options})
const pass=(label,test)=>state(label,test,'Passed','Failed')
const duration=times=>times.reduce((sum,n)=>sum+n,0)

export function batches(partner,available) {
  const remaining=[8,2,1].filter(t=>t!==partner)
  const teams=available===1?[[9,partner,...remaining]]:[[9,partner],remaining]
  const totals=teams.map(duration)
  const minutes=Math.max(...totals)
  const idle=available*minutes-duration(totals)
  const consequence=available===1?
    'One agent runs all four tests in sequence. Reordering alone cannot reduce the 20-minute total.':
    (idle?'The faster agent waits '+idle+' minutes. ':'Both agents finish together. ')+
      (minutes===17?'The two slowest tests share one agent.':(17-minutes)+' minutes saved compared with grouping 9 and 8.')
  return {type:'batches',teams,minutes,totals,idle,consequence}
}
export const pipelineScenes={
  '3.1-01':scene('Change the restore request','An authenticated job uses a single Azure Artifacts feed with a public upstream.',[
    select('Identity role','Feed Reader','Collaborator'),
    select('Requested version','New to the feed','Already saved')
  ],(collaborator,cached)=>path([
    row('Restore identity',collaborator?'Collaborator':'Reader'),
    row('Local lookup',cached?'Version found':'No saved copy',cached?'active':'quiet'),
    row('Upstream',cached?'Not needed':collaborator?'Save a copy':'No save permission',cached?'quiet':collaborator?'active':'warn'),
    state('Restore',cached||collaborator,'Available','Blocked')
  ],cached?'Either role can read the saved version. No upstream copy is needed.':
    collaborator?'The job may save this first copy. A Reader can restore the same version afterwards.':'The new version must first be saved from upstream. Grant that ability to the identity doing the restore.')),
  '3.1-04':scene('Cut one more release','The previous tag was 2025.08.2. The team resets its zero-based counter at the start of each month.',[
    select('Next release','Aug 31','Sep 1','Jan 1, 2026')
  ],date=>({
    type:'version',old:['2025','08','2'],next:[['2025','08','3'],['2025','09','0'],['2026','01','0']][date],
    consequence:date===0?'Same month. Counter 3 marks the fourth release of August.':
      date===1?'September starts a new counter. Keep the two-digit month field.':'The year and month both change. The counter resets with the month.'
  })),
  '3.2-01':scene('Look for a shared pass','The release checks both gates every five minutes. Latency fails once, then recovers.',[
    select('Error rate at 12:05','Healthy','Above limit')
  ],bad=>({
    type:'gates',columns:['12:00','12:05','12:10'],rows:[['Errors',true,!bad,true],['Latency',false,true,true]],
    stop:bad?2:1,consequence:bad?'Hold until 12:10. Combining the good error sample at noon with a later latency sample would release too early.':
      'Release at 12:05. Both gates pass together, so no later poll is needed.'
  })),
  '3.2-04':scene('Move the tests between agents','Each agent runs one test at a time. Tests take 9, 8, 2 and 1 minutes. Ignore setup time.',[
    select('Pair the 9-minute test with','8 min','2 min','1 min'),
    select('Parallel capacity','2 agents','1 agent')
  ],(partner,capped)=>batches([8,2,1][partner],capped?1:2)),
  '3.3-01':scene('Follow the approved release path','Both platforms can read this GitHub repo. This team must use its single approved private worker and its existing owner approval.',[
    select('Team’s approved setup','Azure Pipelines','GitHub Actions'),
    select('Proposed workflow','GitHub Actions','Azure Pipelines')
  ],(approved,proposal)=>{
    const fits=approved!==proposal
    return path([
      row('Source','GitHub','active'),
      state('Private access',fits,approved?'Approved runner':'Approved agent','No approved route'),
      state('Owner check',fits,approved?'Environment review':'Resource approval','No enrolled check'),
      state('Release path',fits,'Meets both rules','Needs onboarding')
    ],fits?'The proposed workflow can use both existing controls. The repository location did not settle the choice.':
      'The workflow can fetch the code. To ship from here, first establish a private worker and approval process this team accepts.')
  }),
  '3.3-03':scene('Route a pull request','The GitHub App is installed. There are no path exclusions or other filters. The branch requires a successful check.',[
    select('Pull request','fix/tax → stable','fix/tax → main'),
    select('PR include filter','fix/tax','stable','main')
  ],(target,rule)=>{
    const allowed=rule===target+1
    return path([
      row('Source','fix/tax'),
      row('Target',target?'main':'stable'),
      state('PR trigger',allowed,'Target matched','No match'),
      row('Required check',allowed?'Validating merge':'Still missing',allowed?'active':'warn')
    ],allowed?'Validation starts on the proposed merge. A matching trigger starts the check. It still has to pass.':
      'Compare the include filter with the branch receiving the changes. Without a matching trigger the required result is missing.')
  }),
  '3.3-04':scene('Inspect the next job','A private scale set VM has a test runtime baked into its image. A job writes a debug file on its OS disk outside the checkout.',[
    select('Between jobs','Clean checkout','Reimage VM')
  ],fresh=>list([
    row('Test runtime','In base image','active'),
    row('Repository changes','Removed','active'),
    row('Debug file',fresh?'Removed':'Still present',fresh?'active':'warn'),
    row('Private network','Reachable','active')
  ],fresh?'A fresh OS image removes the job’s local edits. Allow time for the machine to be provisioned again.':
    'Cleaning tracked and untracked changes in the checkout leaves the extra file elsewhere on this VM.')),
  '3.4-07':scene('Grant access to billing','Both invoice pipelines reference the billing group in YAML. A demo pipeline also requests the group. It has no business need.',[
    select('Group permissions','Invoice A only','A and B','Open access')
  ],scope=>list([
    row('Invoice A','Authorized','active'),
    state('Invoice B',scope>0,'Authorized','Blocked'),
    row('Demo pipeline',scope===2?'Authorized':'Blocked',scope===2?'warn':'quiet')
  ],scope===0?'Invoice B has the reference but lacks a grant. Authorize the second pipeline on the group.':
    scope===1?'Both invoice pipelines can use the shared group. The demo remains outside its permissions.':
      'Open access also authorizes the demo. Limit this secret-bearing group to the two consumers.')),
  '3.4-08':scene('Reuse upload and verify','A Classic task group exposes BucketName as an input. The YAML team mirrors both steps in a parameterized template.',[
    select('Definition','Classic','YAML'),
    select('Consumer','Invoice','Refund')
  ],(yaml,refund)=>{
    const id=refund?'refunds':'invoices'
    return path([
      row('Reusable unit',yaml?'Steps template':'Task group'),
      row('BucketName',id),
      row('Upload',id+'/receipt','active'),
      row('Verify',id+'/receipt','active')
    ],yaml?'A template parameter selects the destination for both YAML steps at expansion.':
      'Each Classic consumer supplies an input to the same group. Shared tasks stay together when the destination changes.')
  }),
  '3.5-06':scene('Port the receipt fix','A reviewed fix is already on main. Both supported release lines are affected and need their own passing test run.',[
    select('Backport to','Neither','v2 only','v1 and v2'),
    select('v1 retest','Fails','Passes')
  ],(ported,passes)=>list([
    row('main','Fix merged','active'),
    row('release/v2',ported?'Retest passed':'Missing patch',ported?'active':'warn'),
    row('release/v1',ported<2?'Missing patch':passes?'Retest passed':'Retest failed',ported<2||!passes?'warn':'active'),
    state('Both candidates',ported===2&&passes,'Ready for approval','Not ready')
  ],ported<2?'A commit on main does not update older branches. Each missing port still needs a review and retest.':
    passes?'The two candidates have independent evidence. The owner can review them with the previous artifacts available for recovery.':
      'A passing v2 candidate cannot clear a failing v1 candidate. Hold v1 and investigate on that baseline.')),
  '3.6-02':scene('Resolve the image reference','The fare API passed at digest A. The manifest references the same repository. A and B stand for different full SHA-256 digests.',[
    select('Image reference','fares:stable','fares@digest A'),
    select('Registry tag','Still points to A','Moved to B')
  ],(pinned,moved)=>{
    const match=pinned||!moved
    return path([
      row('Tested image','Digest A','active'),
      row('stable now',moved?'Digest B':'Digest A'),
      row('Deployment input',pinned?'Digest A':'Tag stable'),
      state('Resolved image',match,'Digest A · tested','Digest B · untested')
    ],pinned?'The digest still identifies the original image, regardless of where stable points.':
      moved?'The tag resolves to another build. Supply the tested repository and digest to the containers input.':
        'This tag resolves correctly today. Move it and compare with a digest-pinned deployment.')
  }),
  '3.6-03':scene('Choose where to probe','Production serves v41. The new artifact is v42. The team requires HTTP 200 and a v42 marker from staging before a swap.',[
    select('Probe endpoint','Production','Staging'),
    select('Staging response','200 · v42','200 · v41','503')
  ],(staging,response)=>{
    const observed=staging?response:1
    const code=observed===2?'503':'200'
    return path([
      row('Host',staging?'Staging':'Production',staging?'active':'warn'),
      row('HTTP status',code,code==='200'?'active':'warn'),
      row('Release marker',['v42','v41','No marker'][observed],observed?'warn':'active'),
      state('Swap check',observed===0,'Passed','Hold')
    ],!staging?'Production still runs v41. Its healthy response says nothing about the candidate in staging.':
      observed===0?'The staging endpoint identifies the expected build and responds successfully. Both conditions now hold.':
        observed===1?'The host is healthy but serves v41. Check the artifact selected for deployment.':'Investigate staging before exposing the new build to traffic.')
  }),
  '3.6-04':scene('Apply the schema first','The old app accepts a new nullable column. The candidate requires it. This release gate requires a successful publish and a schema check.',[
    select('DACPAC publish','Failed','Succeeded'),
    select('Column check','Present','Missing')
  ],(published,missing)=>path([
    pass('Publish',published),
    published?pass('Schema check',!missing):row('Schema check','Skipped','quiet'),
    state('Candidate',published&&!missing,'May deploy','Held'),
    row('Old app','Compatible','active')
  ],!published?'Stop the dependent job. Investigate the target database after a failed publish before you retry.':
    missing?'A successful task alone is insufficient. Verify the target and the column before deploying the app.':
      'The application can depend on the verified column. The previous binary can still run against this expanded schema.')),
  '3.7-04':scene('Trace an audit policy','A VM has the Machine Configuration prerequisites. Its current setting differs from the baseline. This policy only audits.',[
    select('Migration step','Publish package','Assign policy','Evaluate VM')
  ],step=>path([
    row('Tested package','Available','active'),
    row('VM assignment',step?'In scope':'None',step?'active':'quiet'),
    row('Reported state',step===2?'Noncompliant':'No result yet',step===2?'warn':'quiet'),
    row('Guest setting','Unchanged','neutral')
  ],['The package is available, but nothing targets this machine.','The policy now targets the VM. Wait for assignment and evaluation before inferring compliance.','The evaluated setting differs. An audit records the issue. Correction requires an appropriate remediation strategy.'][step])),
  '3.7-05':scene('Inventory the old deployment','The Team A project has two environment types. Both use the same catalog definition. Record what a replacement must preserve.',[
    select('Project environment type','Dev','Test')
  ],test=>list([
    row('Catalog definition','web-sandbox'),
    row('Project','Team A'),
    row('Subscription',test?'quality-lab':'dev-lab','active'),
    row('Deployment identity',test?'team-a-test':'team-a-dev','active')
  ],'The same definition can land in a different subscription under a different identity. Capture both bindings for '+(test?'Test.':'Dev.'))),
  '3.8-05':scene('Run a retention check','An old version is outside the feed’s version limit. The policy protects versions downloaded in the last seven days.',[
    select('Last download','Yesterday','14 days ago'),
    select('Promotion','No promotion','In a view')
  ],(old,promoted)=>list([
    row('Above version limit','Yes','neutral'),
    row('Recent download',old?'No':'Yes',old?'quiet':'active'),
    row('Promoted',promoted?'Yes':'No',promoted?'active':'quiet'),
    row('Retention decision',promoted||!old?'Keep':'Eligible for cleanup',promoted||!old?'active':'warn')
  ],promoted?'Promotion to a view protects the version from automatic retention, even after the download window.':
    old?'Neither protection applies. The policy may remove this version when it runs.':'The recent download protects this version even though it falls beyond the count limit.')),
  '3.8-06':scene('Switch release publishers','Classic and YAML have produced matching candidate files. The next tag triggers both builds. Each enabled publisher attempts one release.',[
    select('Classic publisher','Enabled','Off'),
    select('YAML publisher','Off','Enabled')
  ],(oldOff,newOn)=>{
    const copies=1-oldOff+newOn
    return list([
      row('Classic',oldOff?'Compare only':'Publish',oldOff?'quiet':'neutral'),
      row('YAML',newOn?'Publish':'Compare only',newOn?'neutral':'quiet'),
      row('Publish attempts',String(copies),copies===1?'active':'warn')
    ],['No publisher would ship this tag. Keep release triggers paused during the handoff.',
      newOn?'One YAML publisher remains. Monitor its first real run and keep the prior release available.':'One Classic publisher remains. The YAML path can still be checked without publishing.',
      'Both paths would try to ship. Disable the old publisher before enabling the new one.'][copies])
  })
}
