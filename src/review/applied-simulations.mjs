// Event, swap and rollout checks follow the original decision order.
// Each tuple ends with the index of its supporting activity reference.
export const pairedCues=[
  ['An Azure Repos repository has a main push trigger only. An engineer opens a PR into main. What is missing if the team expects Azure to queue PR validation?',
   'Add a build validation policy on the target branch. A push trigger alone does not queue the Azure Repos PR validation run.',0],
  ['An open GitHub PR targets main. The unmerged pull_request event qualifies, yet a job checks that github.ref equals refs/heads/main. Why can it skip?',
   'The target selected the PR event. The current ref for this case is the PR merge ref, such as refs/pull/9/merge. The full main ref comparison fails.',3],
  ['Tests fail on main before Ship. Azure checks only the branch in a custom condition. GitHub checks only the branch in if. Why can their results differ?',
   'Azure replaces its default status check. GitHub still applies implicit success() without a status function. The branch match alone can admit Azure Ship.',4],
  ['A failed Azure test still allowed a dependent job through its branch-only condition. What guard should the author keep when testing the branch?',
   'Combine succeeded() and the branch comparison with and(). The custom condition must test both status and branch before the shipping job runs.',2],
  ['Both workflows allow a manual run on a release branch. Push filters name main only. Why could a success-only Ship still run after successful tests?',
   'Push filters govern pushes. The manual event already created a run. Require the intended branch at Ship as well as a successful dependency result.',1],
  ['A feature branch push matches neither workflow’s main-only push filter. No PR exists. Is a success-only Ship job skipped within a run?',
   'There is no run for this event. A job condition is considered only after a trigger has created a run.',0]
]

export const timingCues=[
  ['In an Azure job, label starts as A. A task sets it to B with task.setvariable and echoes $(label) in that script. The next task echoes the same macro. What prints?',
   'A, then B. The first script’s macro was expanded before the update. The next task gets a fresh expansion. A template expression would keep the plan-time value.',0],
  ['In one Azure job, a step named stamp publishes code with isOutput=true. Its display name is Tag release. How should a later task read this output?',
   'Use $(stamp.code). Reference the step’s name and the variable name together. Its display name is only the visible label.',2],
  ['Build sets version as an output in step tag. Ship depends on Build in the same Azure stage. How should Ship map the output into a variable called release?',
   'Set release to the entire runtime expression $[ dependencies.Build.outputs[\'tag.version\'] ]. Read $(release) in a later script of Ship.',3]
]

export const slotCues=[
  [
    ['An App Service database setting belongs to its environment and a mode setting must follow the app build. Which setting should be slot specific?',
     'Mark the database setting as a deployment slot setting. Keep the mode setting ordinary so it travels with the release.',0],
    ['Before an App Service swap neither slot’s database setting is sticky. The candidate uses the test database. Which database value could move into production?',
     'The test setting can move with the candidate. Mark the appropriate setting name as slot specific so the production slot retains its own saved configuration.',0]
  ],
  [
    ['You want to check an App Service candidate under production slot settings before moving customers. Which slot should be the source in a swap with preview?',
     'Start the preview from the staging slot containing the candidate. Use production as the target and pause before completing the swap.',0],
    ['A swap preview is paused. Which settings can staging see, and which version still serves production users?',
     'Staging can temporarily receive the target’s slot-specific app settings. The existing production version keeps its customer route until the swap completes.',0]
  ],
  [
    ['During a swap preview a fare update needs checking without creating a sale. Which endpoint and operation would you use?',
     'Probe the staging hostname with a read-only fare request and verify its expected result. The production hostname can still return the old version’s answer.',0],
    ['Staging gets zero routed visitors. Why could sending a real purchase directly to its hostname during swap preview still be risky?',
     'The candidate can use production slot settings during preview. A direct staging request can reach live data even when customer traffic still goes entirely to production.',0]
  ],
  [
    ['A validation fails while an App Service preview is pending. Which Azure CLI swap action cancels it?',
     'Use --action reset on the pending swap. This cancels the preview and restores the source slot’s own configuration.',1],
    ['The candidate was never promoted. A pending swap preview has been reset. Which version serves users and which saved slot settings return to staging?',
     'Users still reach the original production version. Staging resumes its own saved settings instead of the temporary target settings.',0]
  ],
  [
    ['The candidate passed its checks during an App Service preview. Which CLI action finishes that pending swap?',
     'Use --action swap with the same source and target. After the cutover, verify the expected version on the production route.',1],
    ['A swap brings v9 from staging to production. Each slot has a different system-assigned managed identity. Which identity does v9 get in production?',
     'It uses the production slot’s identity. The content moves and the managed identity assignment stays with its slot.',0]
  ],
  [
    ['The rollback rule is more than 2% checkout failures. The new build fails 21 of 600. Is the rule met?',
     'Yes. 21 divided by 600 is 3.5%. Stop further exposure and follow the tested recovery plan.',3],
    ['A completed App Service swap caused a regression. The previous compatible build remains in staging. What restores it?',
     'Swap that pair again and verify production. Reset applies only to a pending preview, while this release already completed its swap.',0]
  ],
  [
    ['The old version is live after a reverse swap. Policy requires fewer than 1% failed checkouts. A new live window shows 4 failures in 800. What does it establish?',
     'The new window has a 0.5% checkout failure rate, inside policy. Verify the serving version and keep monitoring production.',3],
    ['A rollback restored the previous app build. Customers made purchases on the faulty build. What should the finance team check separately?',
     'Reconcile the purchases in the live data store. Moving traffic back to an older app version cannot reverse business records already written.',3]
  ],
  [
    ['After a schema change the old App Service build cannot read current records. Why could a reverse swap worsen the incident?',
     'The old build could fail against the live data. Contain impact, restore compatibility or deploy a tested corrective release before redirecting traffic.',3],
    ['A release changes the shape of stored records. How can the team keep the previous application usable during its rollback window?',
     'Add a compatible shape first. Migrate data and clients while both versions can operate. Retire the older shape only after the rollback window closes.',3]
  ]
]

export const rolloutCues=[
  ['The policy holds any canary with fewer than 500 requests in either cohort. A candidate has 0 errors in 300 requests. What should you do?',
   'Hold traffic and collect more evidence. Zero observed errors is insufficient when the candidate falls below the stated sample floor.',0],
  ['A candidate fails 12 of 600 requests. The baseline fails 6 of 1,200. Roll back above a 0.5 percentage point gap. Which action fits?',
   'Roll back. The candidate is at 2% and the baseline at 0.5%. The 1.5 percentage point gap exceeds the limit, even if a combined rate looks better.',1],
  ['A canary sits at 5%. Its error gap is 0.2 percentage points against a 0.5 limit. Latency and sample checks pass. The next wave is 25%. What follows?',
   'Advance to 25% and observe that wave. The current evidence clears one step of the rollout. Later steps need their own checks.',0],
  ['Baseline failures are 1.4% and candidate failures 1.6%. The team freezes expansion whenever the baseline exceeds 1%. What comes before blaming the candidate?',
   'Hold the rollout and investigate the baseline or shared dependencies. Both cohorts may be affected, and the baseline rule already blocks expansion.',1],
  ['Rollback is required when candidate p95 is more than 20% above baseline. Baseline is 250 ms, candidate 310 ms, and other gates pass. What happens?',
   'Roll back. The increase is 60 ms over a 250 ms baseline, which is 24%. Passing the error gate cannot offset a latency breach.',0],
  ['A baseline fails 0.6% and a candidate fails 1.2%. The limit is a 0.5 percentage point increase over a healthy baseline. How should the team respond?',
   'The gap is 0.6 percentage points, so roll back. Compare differences in percentage points when that is how the rule is written.',1],
  ['A team rolls back only above a 0.5 percentage point error gap or above a 20% p95 increase. Both values equal their limits. Other checks pass. What follows?',
   'Advance one wave. Neither strict greater-than test fires at equality. Verify the exact comparison before changing exposure.',0],
  ['The current wave has 50% traffic. Every required check passes and the only remaining step is full traffic. What should happen after promotion?',
   'Move to the planned 100% step and continue monitoring the service. Promotion ends the rollout stages while operational checks still matter.',0]
]

// Release replays derive their evidence from the saved decisions. The fallback
// is a self-contained traffic question for backups without a completed draft.
const releaseCues={
  refunds:{
    policy:['A ready Azure Repos PR needs a fresh build on every source update. A failed build must also block completion. Which two policy settings matter?',
      'Use Automatic to queue validation on each update and Required to block completion without a successful result.'],
    jobs:['An Azure job must block packaging on SucceededWithIssues, even if an earlier step emitted yes. Why is succeeded() plus the signal too permissive?',
      'succeeded() also accepts partial success. Require the exact Succeeded dependency result, keep the output check and guard against cancellation.'],
    artifact:['A separate promotion pipeline must fetch one approved Azure pipeline artifact. Why would choosing latestFromBranch risk a different package?',
      'Another successful run may have arrived. Select the specific definition and approved build ID, then name its artifact.'],
    identity:['The Azure identity has its scoped role and federation works. The intended pipeline is absent from the service connection’s pipeline permissions. What should the owner change?',
      'Authorize only the intended pipeline on the Azure DevOps service connection. The existing identity and its Azure role already satisfy the other checks.'],
    approval:['An environment reviewer is available now, but production may start only after the window opens. How can Azure Pipelines record the decision now?',
      'Use a deferred approval that takes effect when the window opens. Check that the approval will remain valid and other resource checks can pass.'],
    signal:['The refund gate counts all unsuccessful AppRequests, including 409 conflicts. How would you count failures per version when rows have different sample weights?',
      'Group by AppVersion. Use sumif(ItemCount, Success == false) for failures and sum(ItemCount) for total requests. A 5xx-only test would omit conflicts.'],
    action:['Refunds count conflicts and server errors. There are 17 conflicts and 3 server errors among 1,000 candidate requests. Roll back above 1%. What follows?',
      'Roll back. The candidate failed 20 of 1,000 requests, or 2%. Comparing with the combined service rate could hide this breach.']
  },
  exchange:{
    policy:['Azure Repos needs two fresh approval votes after a push and must preserve wait and reject votes. Which reviewer setting fits?',
      'Reset all approval votes on a new source push. Resetting every code reviewer vote would also erase outstanding objections.'],
    jobs:['An Azure job should allow partial success when the output is yes, and block failure or cancellation. Why could an exact result check block too much?',
      'Comparing with Succeeded excludes SucceededWithIssues. Combine succeeded() with the named dependency output check to accept the permitted partial result.'],
    artifact:['A later job in the same Azure run must fetch a tested package, even after another build on main succeeds. Which DownloadPipelineArtifact selection fits?',
      'Use buildType: current and supply the artifact name. The selector follows the run containing this job, regardless of newer builds.'],
    identity:['A pipeline is authorized on the connection and federation works. Its Azure identity has only Read on the app. Where should the owner grant publishing access?',
      'Assign the narrowly scoped publisher role to that identity on the app. Pipeline authorization and sign-in do not provide the required Azure write operations.'],
    signal:['The exchange gate counts only HTTP 5xx responses. Conflicts are expected. How should a sampled AppRequests query calculate both counts by version?',
      'Group by AppVersion. Sum ItemCount for all requests and use sumif(ItemCount, ResultCode startswith "5") for the 5xx numerator.'],
    action:['Exchange counts only 5xx failures. A candidate has 17 conflicts and 3 server errors in 1,000 requests. Other checks pass. Roll back above 1%, else advance. What follows?',
      'Advance a wave. Only three of the 1,000 requests count as failures, so the rate is 0.3%. The expected conflicts stay outside the numerator.']
  }
}

export function releaseCue(id,miss) {
  const stage=miss?.step.id||'action'
  if(stage==='action'&&miss?.step.correct==='hold')return [
    'At 10% traffic the '+(id==='refunds'?'refund':'exchange')+' gate needs 900 candidate requests. A quiet window produced 600 and the failure rate is below 1%. Which action fits?',
    'Hold the rollout at 10% and collect more evidence. The sample floor comes first. A low rate on this window alone cannot authorize expansion.'
  ]
  if(stage==='approval'&&id==='exchange') {
    const iris=miss.step.correct==='iris'
    return [
      'Suppose Noah replaces Iris at 14:30. The Azure environment check started at '+(iris?'14:29':'14:31')+' and is still pending. Both are reachable. Whose approval counts?',
      (iris?'Iris. The check started before the handoff.':'Noah. The check started after the handoff.')+' Azure Pipelines fixes the reviewer list at the start of approvals and checks.'
    ]
  }
  if(stage==='approval'&&miss?.step.correct==='approve')return [
    'The production window is already open. All other checks passed and the requirement is the earliest permitted start. Should an authorized reviewer defer approval?',
    'Approve now. A deferred effective time would delay the stage unnecessarily when the release is already inside the allowed window.'
  ]
  return releaseCues[id][stage]
}
