import { azureDevOps, choice, github, learn } from './fields.mjs'

const alder = {
  caseId: 'a-alder',
  caseTitle: 'Alder · fare calculator',
  context: 'Alder runs a fare API on Azure App Service. Product teams edit their own Azure Pipelines YAML. Platform engineering owns the production service connection and a separate repository of release templates. New fares need an independent simulation before a slot swap.'
}
const farePlan = `Production path     fares-prod connection → staging slot → swap
Simulation input    private fare ledger
Release deadline    25 minutes after the candidate is built`

const clearing = {
  caseId: 'a-clearing',
  caseTitle: 'Juniper · settlement audit',
  context: 'Juniper has separate Azure Pipelines for its ledger and settlement API. Each uses deployment jobs targeting the same production environment. An auditor needs evidence linking each release to the checked source and an approved database plan.'
}
const auditLog = `Target environment    settlement-prod
Source                Azure Repos commits linked to Boards
Database delivery     reviewed DACPAC with signed release evidence`

const motor = {
  caseId: 'a-motor',
  caseTitle: 'Motor · controller images',
  context: 'Motor publishes private controller images with GitHub Actions. A reusable workflow handles packaging. The release team also maintains a generated manifest and wants an operations alert when publication fails.'
}
const motorLog = `Repository     motor/drive
Default branch main
Workflow       Publish
Registry       GitHub Container Registry`

const bread = {
  caseId: 'a-bread',
  caseTitle: 'Mill House · order service',
  context: 'Mill House is updating a bakery ordering API in Azure Container Apps. Operations keeps a stable revision available during validation. Testers need a reusable preview URL. Application and platform logs go directly to a Log Analytics workspace.'
}
const bakingLog = `App      orders in resource group rg-shop
Ingress  External HTTP
Stable   orders--r7, label live
Trial    orders--r8, label sample`

export const rehearsalA = [
  {
    id: 'a01', form: 'a', topic: '3.4',
    skill: 'Diagnose a pending GitHub check',
    exhibit: `# Workflow on the default branch
on:
  pull_request:
    branches: [main]
    paths: ['src/*']
jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v6
      - run: ./verify`,
    prompt: 'A PR into main changes only README.md. GitHub requires verify, but the check remains pending and there is no workflow run. What explains this combination?',
    options: [
      choice('The path filter prevented a workflow run.', 'The changed file falls outside src. A skipped workflow can leave a required check pending. Trigger the workflow for every relevant PR and gate expensive work inside it.'),
      choice('The branch filter selected the PR head branch.', 'For pull_request, branches filters the target. This PR targets main, so the branch test passes.'),
      choice('The workflow is waiting for an available Ubuntu runner.', 'Runner scarcity queues an existing job. Here the missing run points to filtering before a runner is requested.'),
      choice('The checkout step cannot read the changed file.', 'A checkout error would appear inside a run. In this case GitHub has yet to schedule the workflow.')
    ],
    correct: [0],
    rule: 'A required GitHub check needs a reporting path even when a change can skip the expensive tests.',
    source: github('Workflow path filters and pending checks', 'actions/reference/workflows-and-actions/workflow-syntax')
  },
  {
    id: 'a02', form: 'a', topic: '1.1',
    skill: 'Backfill a GitHub project',
    exhibit: `Project workflow enabled on 6 October
Repository   grain/warehouse
Filter       is:issue is:open label:shipping

Issue  Opened    Last updated  Label       In project
#211   Oct 1     Oct 2         shipping    No
#216   Oct 1     Oct 7         shipping    Yes
#222   Oct 8     Oct 8         shipping    Yes`,
    prompt: 'All three issues are open. The manager wants every match in the GitHub project today, with no change to the original issues. What should the maintainer do?',
    options: [
      choice('Disable and re-enable the existing auto-add workflow.', 'Enabling auto-add again does not perform a historical import. Issue 211 still lacks a qualifying event after enablement.'),
      choice('Remove the open-state filter and wait for the next scan.', 'The older issue already matches. Relaxing the filter admits other issues without creating the event that would process this one.'),
      choice('Create a project view filtered to shipping issues.', 'A view filters items already in the project. Issue 211 is still outside its item set.'),
      choice('Backfill existing matches and keep auto-add enabled.', 'Auto-add responds to creates and updates. Manual backfill covers unchanged items such as 211 while the workflow handles future events.')
    ],
    correct: [3],
    rule: 'When enabling GitHub project auto-add, plan a one-time import for existing matches that may never change.',
    source: github('Adding project items automatically', 'issues/planning-and-tracking-with-projects/automating-your-project/adding-items-automatically')
  },
  {
    id: 'a03', form: 'a', topic: '2.2',
    skill: 'Remove a tracked generated file',
    exhibit: `$ git ls-files local.cache
local.cache
$ git status --short
(no changes)`,
    prompt: 'A generated cache is already committed. Keep the current working copy on this machine, remove the path from the next commit snapshot and prevent accidental re-addition by git add . Which two changes should the PR contain?',
    options: [
      choice('git rm local.cache', 'The ordinary removal also deletes the local working copy. That conflicts with keeping this machine’s current cache.'),
      choice('git rm --cached local.cache', 'Removing only the index entry stages a deletion for the next snapshot while the local file stays on disk.'),
      choice('git update-index --assume-unchanged local.cache', 'This local index hint leaves the file tracked. Other clones still get the cache when they check out the next commit.'),
      choice('Add /local.cache to the root .gitignore.', 'Once the index entry is gone, this shared rule excludes the generated root file from ordinary future adds.'),
      choice('git restore --staged local.cache', 'Restoring the index from HEAD keeps the tracked path in the next snapshot. It would also undo a staged removal.')
    ],
    correct: [1, 3],
    rule: 'Ignore rules apply to untracked files. Remove a tracked file from the index if the current local copy must survive.',
    source: { label: 'Git ignore rules for tracked files', url: 'https://git-scm.com/docs/gitignore' }
  },
  {
    id: 'a04', form: 'a', topic: '4.1',
    skill: 'Scope service connection roles',
    exhibit: `Access review · Azure DevOps
Identity              Release authors
Connection            staging-west
Pipeline access       Only WebSmoke is authorized
Azure role assignment Already verified`,
    prompt: 'The authors must use staging-west when editing WebSmoke. They must have no authority to administer roles or create other connections. Which minimum service connection assignment meets the request?',
    options: [
      choice('Reader on staging-west', 'Reader provides visibility. Choosing the connection for pipeline use requires the usage role.'),
      choice('User on staging-west', 'User allows pipeline use of this connection. The existing pipeline authorization and Azure scope can stay unchanged.'),
      choice('Creator at project level', 'Creator concerns new connections in the project. That exceeds the request and does not grant use of this existing connection by itself.'),
      choice('Administrator on staging-west', 'Administrators can use the connection but can also manage roles. The access review explicitly excludes that power.')
    ],
    correct: [1],
    rule: 'Check the author’s role, the pipeline’s authorization and the Azure identity’s permissions as separate decisions.',
    source: azureDevOps('Service connection security roles', 'pipelines/policies/permissions')
  },
  {
    ...alder,
    id: 'a05', form: 'a', topic: '3.4',
    skill: 'Enforce a central YAML template',
    exhibit: farePlan + `

# Product pipeline already declares repo alias policy
# Central pipeline template lives at release.yml@policy
# Teams currently copy the release stage into each repo`,
    prompt: 'Platform engineering must make the central pipeline structure compulsory for any use of fares-prod. Which two changes establish the control and let a compliant pipeline run?',
    options: [
      choice('Include a shared validation step inside the copied release stage.', 'The product team could remove a step include. An include also leaves the surrounding pipeline structure under the caller’s control.'),
      choice('Require branch protection on the policy repository.', 'This protects edits to the template, but a pipeline can still omit that template when it requests the connection.'),
      choice('Limit fares-prod to the current pipeline IDs.', 'An authorized pipeline can change its YAML while retaining its ID. The requirement concerns its structure on each use.'),
      choice('Use extends with template set to release.yml@policy.', 'The consumer adopts the central template as its pipeline structure, allowing the template to govern accepted inputs.'),
      choice('Set a Required template check on fares-prod for that template.', 'The connection owner can reject pipelines that do not extend the approved template, even if a product team edits its YAML.')
    ],
    correct: [3, 4],
    rule: 'Use extends to adopt the governed structure and a Required template check on the protected resource to enforce it.',
    source: azureDevOps('Required template checks', 'pipelines/process/approvals')
  },
  {
    ...alder,
    id: 'a06', form: 'a', topic: '3.3',
    skill: 'Place managed agents on a private network',
    exhibit: farePlan + `

Managed DevOps Pools · one existing virtual network
subnet-app     Proxy virtual machines
subnet-build   Empty, adequate capacity
Both subnets can route to the ledger. DNS is configured.`,
    prompt: 'The team will inject one Managed DevOps Pool into this network. Network permissions and outbound access are ready. Which subnet plan satisfies the service requirements?',
    options: [
      choice('Share subnet-app and delegate it to Microsoft.DevOpsInfrastructure/pools.', 'The pool needs an exclusive subnet. This subnet already hosts the proxy virtual machines.'),
      choice('Use subnet-build with a Microsoft.Web/serverFarms delegation.', 'That delegation belongs to App Service integration. The agent pool needs its own resource provider.'),
      choice('Use subnet-build with service endpoints and no delegation.', 'Service endpoints do not authorize Managed DevOps Pools to inject workers into the subnet.'),
      choice('Dedicate subnet-build to Microsoft.DevOpsInfrastructure/pools.', 'The subnet is empty, can route to the ledger and can be delegated exclusively to the managed pool.')
    ],
    correct: [3],
    rule: 'A Managed DevOps Pool injected into your network requires a dedicated subnet delegated to Microsoft.DevOpsInfrastructure/pools.',
    source: azureDevOps('Managed DevOps Pools networking', 'managed-devops-pools/configure-networking')
  },
  {
    ...alder,
    id: 'a07', form: 'a', topic: '3.2',
    skill: 'Wait for an external quality decision',
    exhibit: farePlan + `

Invoke Azure Function check · timeout 20 minutes
HTTP 200 in 0.4 seconds   Simulation accepted for processing
Final result in 8 minutes Reported asynchronously by the function`,
    prompt: 'Each candidate needs one final simulation verdict. The function can call Azure DevOps back. Which completion event and time between evaluations should the resource owner configure?',
    options: [
      choice('ApiResponse with zero minutes', 'This judges the immediate response. HTTP 200 confirms receipt while the simulation can still fail several minutes later.'),
      choice('Callback with five minutes', 'A nonzero reevaluation interval allows the decision to be revisited while other checks finish. The team needs a single final decision.'),
      choice('Callback with zero minutes', 'The function can acknowledge immediately and report the verdict later. Zero makes that verdict final for this check.'),
      choice('ApiResponse with eight minutes', 'This schedules reevaluation of an API decision. It does not turn the initial acceptance response into the simulation’s later callback.')
    ],
    correct: [2],
    rule: 'For a final asynchronous Azure Pipelines check, choose Callback and set the reevaluation interval to zero.',
    source: azureDevOps('Asynchronous Azure Function checks', 'pipelines/process/invoke-checks')
  },
  {
    ...alder,
    id: 'a08', form: 'a', topic: '3.5',
    skill: 'Constrain App Service swap readiness',
    exhibit: farePlan + `

WEBSITE_SWAP_WARMUP_PING_PATH=/ready
WEBSITE_SWAP_WARMUP_PING_STATUSES is unset

Staging instance 1   GET /ready → 200
Staging instance 2   GET /ready → 503
Swap completed`,
    prompt: 'The readiness route works as designed. Which App Service change makes a future swap stop when any swap warm-up response differs from 200?',
    options: [
      choice('Set WEBSITE_SWAP_WARMUP_PING_STATUSES to 200.', 'A swap accepts any HTTP response by default. Restricting the accepted statuses to 200 makes the second instance block this swap.'),
      choice('Set WEBSITE_WARMUP_PATH=/ready.', 'This selects a restart warm-up path. The swap already pings the right endpoint and still needs an accepted-status rule.'),
      choice('Set WEBSITE_SWAP_WARMUP_PING_STATUSES=200,202.', 'This rejects 503 but permits 202. The policy requires every responding instance to return exactly 200.'),
      choice('Set WEBSITE_SWAP_WARMUP_PING_PATH to the root path.', 'Changing the request path leaves the permissive status behavior in place and bypasses the intended readiness route.')
    ],
    correct: [0],
    rule: 'For App Service swap warm-up, configure both the readiness path and the exact HTTP responses that count as ready.',
    source: learn('App Service swap warm-up settings', 'azure/app-service/deploy-staging-slots')
  },
  {
    id: 'a09', form: 'a', topic: '1.2',
    skill: 'Find work missing test links',
    exhibit: `Quality report · Azure Boards
Story 302  Child task 811, no test case
Story 303  Tested By test case 604
Story 304  No links`,
    prompt: 'The test lead needs a saved query that returns 302 and 304 because neither has a Tested By link to a Test Case. Which query definition captures that rule as the backlog changes?',
    options: [
      choice('Direct links via Tested By, returning stories without a matching Test Case', 'Absence applies to the specified target and link type. An unrelated child task does not hide story 302.'),
      choice('A flat list of stories where Related Link Count equals zero', 'A count of all related links cannot distinguish testing evidence from other relationships. Story 302 already has a child.'),
      choice('Direct links via Tested By, returning stories with a matching Test Case', 'This selects covered work such as 303. The report needs the complement of that set.'),
      choice('A tree of work items returning stories with no child tasks', 'A hierarchy describes decomposition. Story 302 has a child task but still lacks the required test link.')
    ],
    correct: [0],
    rule: 'A direct-links query can test for the absence of a particular relationship even when other links exist.',
    source: azureDevOps('Azure Boards direct-links queries', 'boards/queries/using-queries')
  },
  {
    id: 'a10', form: 'a', topic: '2.1',
    skill: 'Locate the effective CODEOWNERS file',
    exhibit: `Ready PR     patch/tax → release/4
Changed      /tax/rate.cs
Default      main

.github/CODEOWNERS on each branch
main          /tax/ @lab/core
release/4     /tax/ @lab/support
patch/tax     /tax/ @lab/next`,
    prompt: 'The three visible GitHub teams have write access. No other owner patterns or automatic reviewer rules apply. Which team receives the code owner request for this PR?',
    options: [
      choice('@lab/core', 'The repository default would govern a PR targeting main. This patch targets a maintenance branch instead.'),
      choice('@lab/next', 'The head branch supplies the proposed change. GitHub evaluates ownership using the target branch.'),
      choice('@lab/support and @lab/next', 'Ownership rules from the two branches are not combined. Only the base branch supplies this review request.'),
      choice('@lab/support', 'release/4 is the base branch for this PR. Its CODEOWNERS assigns the modified path to the support team.')
    ],
    correct: [3],
    rule: 'For a GitHub pull request, read CODEOWNERS at the branch that would receive the merge.',
    source: github('How GitHub selects code owners', 'repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-code-owners')
  },
  {
    id: 'a11', form: 'a', topic: '3.1',
    skill: 'Predict feed cleanup exemptions',
    exhibit: `Azure Artifacts · one package, 23 versions
Maximum versions                 8
Keep recently downloaded for    30 days

Five oldest versions   Last download    Promoted view
1.0.0                   81 days ago      @Release
1.0.1                    4 days ago      None
1.0.2                   56 days ago      None
1.0.3                   49 days ago      @Prerelease
1.0.4                   37 days ago      None`,
    prompt: 'No manual deletions are planned. Which two listed package versions are candidates for the automatic retention cleanup?',
    options: [
      choice('1.0.0', 'The version is old, but promotion to @Release exempts it from the automatic feed retention policy.'),
      choice('1.0.1', 'A download four days ago falls within the 30-day usage window, even though the package is over the version limit.'),
      choice('1.0.2', 'The feed exceeds its version limit. This older version is outside the download window and has no promoted view.'),
      choice('1.0.3', 'The exemption applies to promoted views including @Prerelease. Production status is unnecessary.'),
      choice('1.0.4', 'Its last download was more than 30 days ago. With no promotion and enough newer versions, it qualifies for cleanup.')
    ],
    correct: [2, 4],
    rule: 'Evaluate feed version pressure and recent downloads together, then exclude versions promoted to views.',
    source: azureDevOps('Azure Artifacts retention policies', 'artifacts/how-to/delete-and-recover-packages')
  },
  {
    id: 'a12', form: 'a', topic: '4.3',
    skill: 'Run CodeQL inside a build container',
    exhibit: `GitHub Actions · C++ manual build
Runner              Ubuntu
Job container       Alpine Linux with musl
Checkout            Successful
CodeQL CLI startup  Incompatible C library
Build               Never started`,
    prompt: 'The build must stay containerized and CodeQL must observe the compiler. Which revision addresses both constraints?',
    options: [
      choice('Run CodeQL and compilation in one glibc-based job image.', 'The CLI needs a compatible Linux distribution. Keeping all three steps together also lets CodeQL observe the manual build.'),
      choice('Move initialization and analysis to the host and compile inside Alpine.', 'Separating CodeQL from the compiler can leave the database without observed source. The build remains isolated inside the container.'),
      choice('Keep Alpine and replace the manual compiler command with autobuild.', 'The CLI fails during startup, before any choice of compiler command can affect extraction.'),
      choice('Compile in Alpine and copy the objects to a glibc analysis job.', 'Compiled objects alone do not provide the source extraction produced by monitoring a manual build.')
    ],
    correct: [0],
    rule: 'For a traced container build, run CodeQL in the compiler’s container and use a supported C library.',
    source: github('CodeQL scanning in a container', 'code-security/tutorials/customize-code-scanning/run-in-a-container')
  },
  {
    id: 'a13', form: 'a', topic: '5.2',
    skill: 'Detect missing dependency telemetry',
    exhibit: `FailedRequests                       DependencyEvents
OperationId  Name                    OperationId  Target
F1           GET /stock              F1           cache
F2           GET /stock              F1           sql
F3           GET /price              F3           rates
                                     F4           rates`,
    prompt: 'These KQL result sets cover the same interval. Which query returns just the failed request rows that have no recorded dependency with the same operation ID?',
    options: [
      choice('FailedRequests | join kind=inner DependencyEvents on OperationId', 'An inner join keeps matches. It would return F1 twice, retain F3 and omit the F2 row under investigation.'),
      choice('FailedRequests | join kind=leftouter DependencyEvents on OperationId', 'A left outer join includes every failed request, including those with matches. It needs a further test for absent right-side data.'),
      choice('FailedRequests | join kind=leftanti DependencyEvents on OperationId', 'A left anti join keeps unmatched rows from FailedRequests. Only F2 lacks a recorded dependency in these sets.'),
      choice('FailedRequests | join kind=rightanti DependencyEvents on OperationId', 'This finds unmatched dependencies. Its example result is F4, which has no corresponding entry in FailedRequests.')
    ],
    correct: [2],
    rule: 'Use leftanti to find missing matches. The absence of a telemetry row alone cannot prove a call never occurred.',
    source: learn('Kusto leftanti join', 'kusto/query/join-leftanti?view=microsoft-fabric')
  },
  {
    ...clearing,
    id: 'a14', form: 'a', topic: '1.1',
    skill: 'Trace work to an environment',
    exhibit: auditLog + `

Both services completed multiple production releases last week.
The audit starts from a particular production deployment.`,
    prompt: 'An auditor needs the Azure Boards items and commits newly delivered by that deployment, without combining reports from both pipeline definitions by hand. Where should the auditor start?',
    options: [
      choice('Inspect Work items and Changes on the environment deployment.', 'Environment history collects deployments across pipelines. A deployment’s Work items and Changes tabs show the associated additions.'),
      choice('Open the main branch commit history and filter the dates to last week.', 'A commit date identifies source history. A main-branch change can wait across several deployments before reaching production.'),
      choice('Open the production connection’s usage history and list all completed runs.', 'Use of a credential alone does not identify which linked work items arrived in a specific target environment.'),
      choice('Open an Azure Boards query for bugs closed during the deployment hour.', 'Work item state changes can happen before or after a release. This also omits delivered features and carried-over fixes.')
    ],
    correct: [0],
    rule: 'Start a release audit from the target environment’s deployment record, then follow its work item and change links.',
    source: azureDevOps('Deployment history and traceability', 'pipelines/process/environments')
  },
  {
    ...clearing,
    id: 'a15', form: 'a', topic: '3.4',
    skill: 'Read an output in a stage condition',
    exhibit: auditLog + `

stages:
- stage: Plan
  jobs:
  - job: Inspect
    steps:
    - bash: echo "##vso[task.setvariable variable=permit]yes"
      name: verdict
- stage: Publish
  dependsOn: Plan
  condition: and(eq(dependencies.Plan.result, 'Succeeded'),
    eq(dependencies.Plan.outputs['verdict.permit'], 'yes'))
  jobs:
  - job: Send
    steps:
    - bash: ./publish`,
    prompt: 'Plan succeeds and its script produces yes. The Publish stage stays skipped. Which two edits let the existing stage condition read the value while preserving the explicit success requirement?',
    options: [
      choice('Change the script value from yes to true.', 'The comparison expects the exact string yes. A different value leaves the output scope and lookup path unresolved.'),
      choice('Replace dependencies.Plan.outputs with variables.', 'The consumer checks a different stage. A local variable lookup cannot discover an unpublished output from Plan.'),
      choice('Add isOutput=true to the logging command properties.', 'The logging command must publish the value beyond its originating job. Keep the existing named step.'),
      choice("Use dependencies.Plan.outputs['Inspect.verdict.permit'].", 'At stage level the key identifies the producer job, its named step and the output variable. Inspect is missing in the original.'),
      choice('Rename the step from verdict to Inspect.', 'A step name cannot replace the job segment of the output key. This change would also invalidate the existing step reference.')
    ],
    correct: [2, 3],
    rule: 'A stage condition reads an earlier regular job’s published output through dependencies.Stage.outputs with a job.step.variable key.',
    source: azureDevOps('Azure Pipelines stage dependencies', 'pipelines/process/expressions')
  },
  {
    ...clearing,
    id: 'a16', form: 'a', topic: '3.6',
    skill: 'Constrain SQL project publication',
    exhibit: auditLog + `

Proposed DACPAC change       CustomerRef nvarchar(90) → nvarchar(32)
Table owned by operations    dbo.RecoveryNotes, absent from the project

Profile keys below are ordered as
BlockOnPossibleDataLoss / DropObjectsNotInSource`,
    prompt: 'DBAs require a stop on changes that risk truncation. Publishing must also leave operations-owned objects outside the project in place. Which pair of publish profile values applies both rules?',
    options: [
      choice('True / True', 'The first switch protects against possible loss. The second asks the publisher to remove target objects missing from the source project.'),
      choice('True / False', 'The first setting blocks a potentially lossy schema change. The second preserves extra target objects such as RecoveryNotes.'),
      choice('False / True', 'This disables the requested loss check and enables removal of target objects absent from the source. Both policies would be weakened.'),
      choice('False / False', 'Extra objects are preserved. The narrower CustomerRef still requires the separate possible-data-loss check.')
    ],
    correct: [1],
    rule: 'Treat potential data loss and deletion of target-only database objects as independent SQL publish settings.',
    source: learn('SQL project publish profiles', 'sql/tools/sql-database-projects/concepts/publish-profiles?view=sql-server-ver17')
  },
  {
    ...clearing,
    id: 'a17', form: 'a', topic: '4.2',
    skill: 'Limit secure file lifetime',
    exhibit: auditLog + `

# One agent job in the Review stage
steps:
- bash: ./generate-plan
- bash: ./inspect-plan
- task: DownloadSecureFile@1
  name: keyFile
  inputs:
    secureFile: release.pfx
- bash: ./sign "$(keyFile.secureFilePath)"`,
    prompt: 'The signing file must reach an agent only after plan review has succeeded. Why is the current ordering insufficient, and which change enforces that boundary?',
    options: [
      choice('The file is available at checkout. Move checkout below both review steps.', 'Repository checkout does not control the secure file task. Changing its position also makes the review scripts unavailable.'),
      choice('The file arrives early. Put both signing steps in a stage gated on Review.', 'DownloadSecureFile runs at the start of its stage regardless of its textual position. A later gated stage postpones access until review succeeds.'),
      choice('The file survives task completion. Add a cleanup step immediately after signing.', 'Deleting a file after signing cannot change when it first reached the agent. The task already removes its downloaded file as the job finishes.'),
      choice('The output name exposes the file. Map the path through a secret variable.', 'Changing how the script reads a path leaves the underlying download timing unchanged.')
    ],
    correct: [1],
    rule: 'Use a separate gated stage when access to a secure file must begin only after earlier work succeeds.',
    source: learn('DownloadSecureFile task timing', 'azure/devops/pipelines/tasks/reference/download-secure-file-v1?view=azure-pipelines')
  },
  {
    id: 'a18', form: 'a', topic: '3.8',
    skill: 'Prioritize pipeline duration outliers',
    exhibit: `Azure DevOps Analytics · successful runs, seconds
Task        Last week               This week
            p50       p95           p50       p95
Compile     360       395           362       410
Unit        180       235           182       266
Restore      42        69            43       301
Archive      84       122            87       127`,
    prompt: 'The team is investigating newly slow outliers. Its first diagnostic target is the task with the largest increase in the gap between its p95 and median. Which task should it inspect?',
    options: [
      choice('Compile', 'Compile is long in absolute terms, but its gap grew from 35 to 48 seconds. The increase is only 13 seconds.'),
      choice('Unit', 'The gap grew from 55 to 84 seconds. That is a 29-second increase, smaller than the change in Restore.'),
      choice('Restore', 'The gap grew from 27 to 258 seconds, a 231-second jump. The nearly unchanged median makes this a strong outlier investigation.'),
      choice('Archive', 'Its gap changed from 38 to 40 seconds. An extra two seconds offers little evidence of a new tail problem.')
    ],
    correct: [2],
    rule: 'Compare the same percentile spread across periods when looking for new variability. A long median points to a different problem.',
    source: azureDevOps('Task duration percentiles in Analytics', 'report/powerbi/sample-pipelines-task-duration')
  },
  {
    id: 'a19', form: 'a', topic: '2.2',
    skill: 'Select the nearest Git release tag',
    exhibit: `Complete local history, no other tags or branches
A ─ B ─ C ─ D (HEAD)
A  annotated tag v5.0
C  lightweight tag v5.1

Build command    git describe --abbrev=0
Observed output  v5.0`,
    prompt: 'The build needs the nearest reachable tag of either kind, with no suffix and no branch names. Which command meets the requirement?',
    options: [
      choice('git describe --always --abbrev=0', 'The fallback supplies a commit identifier if no suitable tag exists. It does not expand the search to lightweight tags.'),
      choice('git describe --tags --abbrev=0', 'The tags option includes the lightweight tag on C. Zero abbreviation suppresses the distance and hash suffix, yielding v5.1.'),
      choice('git describe --tags --exact-match', 'HEAD points at D and has no tag directly on it. An exact match cannot find the tag on its parent.'),
      choice('git describe --all --abbrev=0', 'The all option permits branch and other references. A release identifier here must come from the tags namespace.')
    ],
    correct: [1],
    rule: 'git describe considers annotated tags by default. Add --tags when lightweight release tags should also qualify.',
    source: { label: 'Git describe options', url: 'https://git-scm.com/docs/git-describe' }
  },
  {
    id: 'a20', form: 'a', topic: '3.7',
    skill: 'Remediate existing machine drift',
    exhibit: `Azure Policy rollout · 80 existing VMs
Machine Configuration extension       Installed
Assignment identity and permissions   Ready
Policy effect                         DeployIfNotExists
Expected behavior                     Fix current and future drift`,
    prompt: 'Owners want to bring the existing noncompliant machines into scope now and have the local service correct later drift without repeated operator action. Which two configuration decisions are required?',
    options: [
      choice('Choose ApplyAndAutoCorrect for the guest assignment.', 'This mode lets the agent repair later drift on evaluation after the configuration has been applied.'),
      choice('Create a remediation task for the existing noncompliant machines.', 'The task applies the policy to machines that predate the assignment. Continuous correction can then take over.'),
      choice('Choose ApplyAndMonitor for the guest assignment.', 'That mode applies the initial configuration and reports later drift. Correcting it requires another remediation trigger.'),
      choice('Keep the guest assignment in Audit mode.', 'An audit collects compliance information without applying a correction to the managed machine.'),
      choice('Limit policy evaluation to newly deployed machines.', 'The affected fleet already exists. New deployments alone cannot bring these 80 machines into compliance now.')
    ],
    correct: [0, 1],
    rule: 'Use a remediation task for existing machines and ApplyAndAutoCorrect for ongoing enforcement inside the guest.',
    source: learn('Machine Configuration remediation', 'azure/governance/machine-configuration/concepts/remediation-options')
  },
  {
    id: 'a21', form: 'a', topic: '1.3',
    skill: 'Preserve Teams notification ownership',
    exhibit: `GitHub release event → Teams Workflows webhook → channel post
Channel owners      Noah and Ines
Workflow owner      Ines
Ines leaves the organization on Friday.`,
    prompt: 'Release posts work today. The team must keep the same webhook and avoid an orphaned Teams workflow when Ines leaves. Which administrative action addresses the actual dependency?',
    options: [
      choice('Make a second person an owner of the GitHub repository.', 'Repository ownership can govern the source event. It does not transfer control of the Microsoft workflow that receives it.'),
      choice('Promote a third owner of the Teams channel.', 'Noah already owns the channel. The workflow has a separate owner list that still contains only Ines.'),
      choice('Subscribe the channel to a second GitHub release event.', 'Adding event deliveries may duplicate messages. Both would still depend on the receiving workflow’s owner.'),
      choice('Add Noah as a co-owner of the Teams workflow.', 'Workflows belong to users. Noah can keep managing the flow and replace connections that depend on Ines before she leaves.')
    ],
    correct: [3],
    rule: 'For Teams Workflows, record and maintain owners of the flow itself as well as administrators of the destination channel.',
    source: learn('Teams Workflows ownership', 'microsoftteams/m365-custom-connectors')
  },
  {
    id: 'a22', form: 'a', topic: '3.2',
    skill: 'Stop a failing load test early',
    exhibit: `Azure Load Testing · CI run
Planned duration        35 minutes
Post-run failure rule   p95 response time above 750 ms
Cost safeguard          Abort at sustained 85% errors over 3 minutes`,
    prompt: 'Keep the existing latency rule. Which additional YAML configuration implements the cost safeguard while the run is still in progress?',
    options: [
      choice('autoStop: { errorPercentage: 85, timeWindow: 3 }', 'The time window is measured in seconds. Three seconds would react to a short burst well before the required observation period.'),
      choice('autoStop: { errorPercentage: 85, timeWindow: 180 }', 'The auto-stop threshold uses percentage points and a window in seconds. Three minutes equals 180 seconds.'),
      choice('autoStop: { errorPercentage: 0.85, timeWindow: 180 }', 'The threshold is a percentage value. A value of 0.85 represents less than one percent.'),
      choice('failureCriteria: [error > 85]', 'A test failure criterion can mark the run unsuccessful. It does not express a rolling three-minute early-stop rule.')
    ],
    correct: [1],
    rule: 'In Azure Load Testing YAML, autoStop combines a percentage threshold with a time window in seconds.',
    source: learn('Azure Load Testing auto-stop criteria', 'azure/app-testing/load-testing/how-to-define-test-criteria')
  },
  {
    id: 'a23', form: 'a', topic: '3.9',
    skill: 'Target a Bicep module at a different scope',
    exhibit: `targetScope = 'subscription'
param destination string = 'rg-labs'

module lab './lab.bicep' = {
  name: 'lab-preview'
  // insert one property
}`,
    prompt: 'The parent creates subscription policies. The module declares resource-group scope and must deploy into the existing group named by destination in this subscription. Which line completes the parent?',
    options: [
      choice('scope: subscription()', 'That keeps the nested deployment at the subscription. The child template requires a resource group.'),
      choice('scope: destination', 'The parameter holds a string. The module needs a scope object identifying the deployment target.'),
      choice('scope: resourceGroup(destination)', 'The function constructs a resource-group scope in the current subscription, matching the child template.'),
      choice('scope: subscription(destination)', 'That function interprets its argument as a subscription identifier. The supplied value names a resource group.')
    ],
    correct: [2],
    rule: 'A parent Bicep deployment can target a different scope by setting a module’s scope to the appropriate scope object.',
    source: learn('Bicep subscription deployments', 'azure/azure-resource-manager/bicep/deploy-to-subscription')
  },
  {
    ...motor,
    id: 'a24', form: 'a', topic: '3.1',
    skill: 'Connect an existing GitHub package',
    exhibit: motorLog + `

08:10  Private container package published without a linked repo
08:30  Admin connects the package to motor/drive in package settings
09:00  A repository reader still cannot download it`,
    prompt: 'The registry supports granular permissions. All current and future repository readers should inherit access while the package stays private. Which package change is needed?',
    options: [
      choice('Enable access inheritance from the connected repository.', 'Connecting a previously published package preserves its current grants. Turning on inheritance explicitly makes repository access govern the package.'),
      choice('Grant the repository read access under Manage Actions access.', 'That setting grants access to workflows. The engineer is testing an individual repository reader’s access.'),
      choice('Change the package visibility from private to internal.', 'An internal package may be available to a wider enterprise audience. It also violates the requirement to keep private visibility.'),
      choice('Give today’s repository readers explicit package read grants.', 'That can fix the present list, but future readers and removals would need separate package administration.')
    ],
    correct: [0],
    rule: 'A repository linked after publication does not automatically replace existing granular package grants. Select inheritance explicitly.',
    source: github('Package access inheritance', 'packages/learn-github-packages/configuring-a-packages-access-control-and-visibility')
  },
  {
    ...motor,
    id: 'a25', form: 'a', topic: '3.4',
    skill: 'Diagnose a missing workflow trigger',
    exhibit: motorLog + `

# Publish writes a generated manifest to main.
Credential used       GITHUB_TOKEN
Push result           Accepted

# A separate workflow on main
on:
  push:
    branches: [main]`,
    prompt: 'A human pushing the same file starts the second workflow. Publish commits the manifest successfully, yet no second run appears. What explains the difference?',
    options: [
      choice('A branch filter compares the manifest path to main.', 'The filter evaluates the destination ref. Both pushes target main and there is no path filter in the excerpt.'),
      choice('The generated file needs to be a workflow definition.', 'A push trigger without path restrictions can respond to ordinary source changes. The human push demonstrates that behavior.'),
      choice('The token lacks permission to write repository contents.', 'The commit arrived on main. Missing write permission would have stopped the push itself.'),
      choice('GITHUB_TOKEN pushes suppress push-triggered runs.', 'GitHub suppresses this recursive push trigger. Use an intentional dispatch event if the next workflow must be started by the first.')
    ],
    correct: [3],
    rule: 'A successful push made with GITHUB_TOKEN can leave a downstream push workflow idle. Design an explicit handoff.',
    source: github('Triggers from a GitHub Actions workflow', 'actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow')
  },
  {
    ...motor,
    id: 'a26', form: 'a', topic: '4.1',
    skill: 'Bound reusable workflow permissions',
    exhibit: motorLog + `

# In the Publish workflow
jobs:
  package:
    permissions:
      contents: read
      packages: read
    uses: ./.github/workflows/image.yml

# The called workflow requests packages: write.`,
    prompt: 'The package allows this repository to publish. Organization policy permits the write, but the nested workflow cannot obtain it. Which minimal edit grants the needed authority while keeping other jobs unchanged?',
    options: [
      choice('Repeat packages: write on the nested upload job.', 'The caller already limited the token. Another request in the called workflow cannot increase that ceiling.'),
      choice('Set secrets: inherit on the calling job.', 'Passing secrets affects which secret values a called workflow can use. It does not widen GITHUB_TOKEN permissions.'),
      choice('Grant contents: write on the calling job.', 'Repository contents and package publication use different permissions. This would add unrelated write access.'),
      choice('Grant packages: write on the calling job.', 'The calling job must permit package writes before its reusable workflow can use that grant. Other jobs keep their existing permissions.')
    ],
    correct: [3],
    rule: 'A reusable workflow can keep or reduce the token permissions passed by its caller. Set the needed ceiling at the call site.',
    source: github('Nested workflow permissions', 'actions/how-tos/reuse-automations/reuse-workflows')
  },
  {
    ...motor,
    id: 'a27', form: 'a', topic: '5.1',
    skill: 'Route failed workflow notifications',
    exhibit: motorLog + `

# New alert workflow on the default branch
on:
  workflow_run:
    workflows: [Publish]
    types: [requested]
jobs:
  page:
    runs-on: ubuntu-latest
    steps:
      - run: echo "Send incident notification"`,
    prompt: 'Page operations after Publish finishes with a failure. A successful or cancelled Publish must remain silent. Which two edits make the page job run at the right time?',
    options: [
      choice('Change the activity type to completed.', 'The completion event carries the final outcome. A requested event arrives before the publishing work has run.'),
      choice('Change the activity type to in_progress.', 'This reports work starting. The run can still succeed, fail or be cancelled later.'),
      choice("Use if: ${{ github.event.workflow_run.status == 'completed' }} on page.", 'Completion is a lifecycle status shared by successful and failed runs. It cannot separate their final conclusions.'),
      choice("Use if: ${{ github.event.workflow_run.conclusion != 'success' }} on page.", 'The negative comparison also includes cancellation and other non-success outcomes. Only failure should page operations.'),
      choice("Use if: ${{ github.event.workflow_run.conclusion == 'failure' }} on page.", 'The upstream conclusion distinguishes failure from cancellation. This condition filters the completed events to the intended outcome.')
    ],
    correct: [0, 4],
    rule: 'A workflow_run completion event reports every outcome. Filter the upstream conclusion before sending a failure alert.',
    source: github('GitHub workflow_run conclusions', 'actions/reference/workflows-and-actions/events-that-trigger-workflows#workflow_run')
  },
  {
    id: 'a28', form: 'a', topic: '2.1',
    skill: 'Separate branch bypass permissions',
    exhibit: `Azure Repos · effective branch permissions
Contribute                               Allow
Bypass policies when completing PRs       Allow
Bypass policies when pushing             Allow

Required branch policies are active.`,
    prompt: 'Incident leads may explicitly override a policy while completing a documented emergency PR. The same people must be unable to sidestep protection with a direct push. Which effective permission pair should remain, in the order shown for bypasses?',
    options: [
      choice('Deny / Allow', 'This removes the deliberate PR override and keeps the automatic direct-push bypass. It reverses the intended exception.'),
      choice('Deny / Deny', 'This blocks the direct bypass but also removes the authorized emergency override during PR completion.'),
      choice('Allow / Deny', 'The PR override remains an explicit decision during completion. Denying the push bypass closes the direct route.'),
      choice('Allow / Allow', 'Both routes stay open. Azure Repos applies the push bypass automatically when that permission is available.')
    ],
    correct: [2],
    rule: 'Azure Repos separates bypass during PR completion from bypass during a direct push. Review both effective permissions.',
    source: azureDevOps('Git branch bypass permissions', 'repos/git/branch-permissions')
  },
  {
    id: 'a29', form: 'a', topic: '3.3',
    skill: 'Restrict runner groups to reusable workflows',
    exhibit: `GitHub Enterprise Cloud · larger runner group gpu-check
Both repositories are permitted.
Workflow allowlist
  studio/app/.github/workflows/ci.yml@main

ci.yml calls studio/tools/.github/workflows/render.yml@v3
render.yml defines the job that requests gpu-check.`,
    prompt: 'All runner labels match. Access must be confined to the audited render job in that reusable workflow revision, which contains no other job. Which workflow allowlist entry should replace the existing entry?',
    options: [
      choice('studio/app/.github/workflows/ci.yml@main', 'The caller delegates execution. A runner group checks the workflow that directly defines the job requesting its runners.'),
      choice('studio/tools/.github/workflows/render.yml@main', 'The repository and file match, but the ref differs. The call explicitly selects the reviewed v3 revision.'),
      choice('studio/app/.github/workflows/render.yml@v3', 'The reusable file lives in studio/tools. Naming the caller’s repository points at a different workflow identity.'),
      choice('studio/tools/.github/workflows/render.yml@v3', 'This pins access to the exact reusable workflow and ref that define the requesting job.')
    ],
    correct: [3],
    rule: 'For a selected-workflows runner group, allow the full repository, workflow path and ref that directly define the job.',
    source: github('Workflow access to larger runners', 'enterprise-cloud@latest/actions/how-tos/manage-runners/larger-runners/control-access')
  },
  {
    id: 'a30', form: 'a', topic: '3.6',
    skill: 'Evaluate feature targeting exclusions',
    exhibit: `Azure App Configuration · targeting audience
{
  "Users": ["Ana", "Kai"],
  "Groups": [{"Name": "Pilot", "RolloutPercentage": 100}],
  "DefaultRolloutPercentage": 0,
  "Exclusion": {"Groups": ["Hold"]}
}

Ana   Hold
Kai   No groups
Ira   Pilot, Hold
Leo   Pilot`,
    prompt: 'A Python service uses this sole targeting filter for a feature. The supplied names match exactly and the flag is enabled. Which users receive the feature?',
    options: [
      choice('Ana, Kai and Leo', 'Direct inclusion does not override an excluded group. Ana belongs to Hold and is excluded even though named.'),
      choice('Kai and Leo', 'Kai is explicitly included and Leo qualifies through Pilot. Hold excludes both Ana and Ira before the inclusions take effect.'),
      choice('Kai, Ira and Leo', 'Ira belongs to the excluded group. The 100 percent Pilot rollout cannot override that exclusion.'),
      choice('Ana and Kai', 'The explicit list is only part of the audience. Leo qualifies through Pilot and Ana is excluded through Hold.')
    ],
    correct: [1],
    rule: 'In the targeting filter, exclusions take precedence over named users, group rollouts and the default percentage.',
    source: learn('Feature management targeting exclusions', 'azure/azure-app-configuration/feature-management-python-reference')
  },
  {
    id: 'a31', form: 'a', topic: '1.2',
    skill: 'Interpret reactivated cycle time',
    exhibit: `Azure Boards · all transitions at 12:00 UTC
June 01  Proposed
June 03  In Progress
June 06  Completed
June 09  In Progress
June 11  Completed`,
    prompt: 'The service owner questions a long cycle-time dot for a reopened issue. Using the state categories shown, how many elapsed days should the Azure Boards Cycle Time widget report?',
    options: [
      choice('2 days', 'This measures the final repair only, starting on June 9. The widget retains the original start of active work.'),
      choice('5 days', 'Adding the two active spans omits the three days spent closed. For reactivated items the elapsed span includes that interval.'),
      choice('8 days', 'The original start was June 3 and final completion was June 11. The intervening closed period is part of that span.'),
      choice('10 days', 'June 1 to June 11 includes time before work began. That calculation starts at creation and describes lead time here.')
    ],
    correct: [2],
    rule: 'For a reopened Azure Boards item, calculate cycle time from first active work through final completion.',
    source: azureDevOps('Cycle time for reactivated items', 'report/dashboards/cycle-time-and-lead-time')
  },
  {
    id: 'a32', form: 'a', topic: '3.5',
    skill: 'Plan safe rolling deployment retries',
    exhibit: `Azure Pipelines · 12 identical VM resources
Minimum serving capacity      9 VMs
Update removes each target from service until healthy.
The health check completes before the next batch starts.
A failed stage may be retried from the pipeline UI.`,
    prompt: 'Use the largest safe batch and prevent a retry from repeating a completed one-time setup on a healthy VM. Which two design choices meet the requirements?',
    options: [
      choice('Configure rolling.maxParallel as 3.', 'Taking three of twelve targets out at once leaves the required nine available, assuming the stated health checks pass.'),
      choice('Configure rolling.maxParallel as 4.', 'Four simultaneous updates leave eight serving VMs. The capacity floor would be breached during each full batch.'),
      choice('Configure rolling.maxParallel as 2.', 'Two targets would keep enough VMs serving, but it does not use the largest batch permitted by the stated capacity.'),
      choice('Check the local setup version before applying the one-time change.', 'A stage retry revisits all VM targets. A persistent version check lets completed machines safely skip that action.'),
      choice('Use the stage retry list as the record of incomplete VMs.', 'Azure Pipelines reruns a rolling stage across all targets. Retry does not automatically narrow the set to failed VMs.')
    ],
    correct: [0, 3],
    rule: 'Bound rolling batch size by spare capacity and make each target safe to revisit on a full stage retry.',
    source: azureDevOps('Rolling deployments to VM resources', 'pipelines/process/deployment-jobs')
  },
  {
    id: 'a33', form: 'a', topic: '2.2',
    skill: 'Automate regression isolation',
    exhibit: `git bisect start HEAD v8.4
git bisect run ../test-price.sh

Script behavior
0    expected price
1    wrong price
?    this historical revision cannot build with the test harness`,
    prompt: 'An unrelated build incompatibility provides no evidence about the price regression. Which exit code should the script use for those revisions so the search can continue without classifying them?',
    options: [
      choice('125', 'Git reserves 125 for an untestable revision during bisect run. It skips that commit and continues where possible.'),
      choice('0', 'The test harness would label an unbuildable revision as good. That could wrongly remove the faulty change from consideration.'),
      choice('1', 'One classifies the revision as bad. Build incompatibility would be confused with the wrong-price behavior.'),
      choice('128', 'An exit code outside the normal classification range aborts the automated search. This revision should be skipped instead.')
    ],
    correct: [0],
    rule: 'Use exit code 125 for an untestable git bisect run revision. Skipped neighbors can leave more than one possible first bad commit.',
    source: { label: 'Automated git bisect runs', url: 'https://git-scm.com/docs/git-bisect' }
  },
  {
    id: 'a34', form: 'a', topic: '4.3',
    skill: 'Establish PR security baselines',
    exhibit: `GitHub Advanced Security for Azure DevOps
Default branch       main        Code scan complete
PR target            release/9   No previous code scan
PR source            patch/9     Code scan complete
Build validation     Required, includes CodeQL analysis`,
    prompt: 'A reviewer expects code scanning annotations on this Azure Repos PR. Which missing prerequisite should be addressed before rerunning PR validation?',
    options: [
      choice('Rescan main with a shorter pipeline retention interval.', 'The default branch already has a baseline. Changing build retention does not create analysis for the maintenance target.'),
      choice('Run a code scan on release/9.', 'Annotations need prior analysis of both the default and target branches. Only the PR target lacks that baseline.'),
      choice('Replace PR build validation with a scheduled source scan.', 'The validation pipeline is part of the annotation path. Removing it also leaves release/9 unscanned.'),
      choice('Enable secret push protection for patch/9.', 'Push protection checks potential credentials. It does not provide a code scanning comparison for this target branch.')
    ],
    correct: [1],
    rule: 'For Advanced Security PR annotations in Azure Repos, scan the default and target branches before validating the PR branch.',
    source: azureDevOps('Advanced Security pull request annotations', 'repos/security/configure-github-advanced-security-features')
  },
  {
    ...bread,
    id: 'a35', form: 'a', topic: '3.5',
    skill: 'Isolate preview traffic by revision',
    exhibit: bakingLog + `

Phase 1   Testers must reach the trial build.
          No requests to the ordinary app URL may reach it.
Phase 2   A small share of ordinary app requests goes to trial.`,
    prompt: 'The service will use multiple revision mode. Which phase-one plan provides a reusable tester URL that operations can move to a later trial without changing the app URL split?',
    options: [
      choice('Send 1% of ordinary app traffic to orders--r8 and give testers the app URL.', 'Ordinary customers could reach the trial. Testers would also lack a deterministic route to the intended build.'),
      choice('Deactivate orders--r8 and give testers the sample label URL.', 'An inactive revision cannot serve the requested traffic. Keep the candidate active during testing.'),
      choice('Route the app URL entirely to orders--r7 and give testers the sample label URL.', 'A label URL targets its assigned revision independently of app URL weights. Moving the label later preserves the tester URL.'),
      choice('Route the app URL entirely to orders--r7 and give testers the r8 revision URL.', 'The revision-specific URL can reach r8, but it remains tied to that revision. A new trial would require a different URL.')
    ],
    correct: [2],
    rule: 'A Container Apps label provides a movable revision URL. Set the normal app URL traffic weights separately.',
    source: learn('Container Apps revision labels', 'azure/container-apps/revisions')
  },
  {
    ...bread,
    id: 'a36', form: 'a', topic: '3.6',
    skill: 'Set Container Apps traffic weights',
    exhibit: bakingLog + `

Phase 2 target    85% stable, 15% trial
Both revisions are active and the labels remain as shown.

az containerapp ingress traffic set -n orders -g rg-shop …`,
    prompt: 'The pipeline may address targets by label or by revision. Which two alternative argument lists each implement the requested app URL split?',
    options: [
      choice('--revision-weight live=85 sample=15', 'These are labels. The revision-weight flag expects full revision names or the special latest target.'),
      choice('--label-weight live=85 sample=15', 'The live label points at r7 and sample at r8. The two percentages give the stable and trial revisions their requested shares.'),
      choice('--revision-weight orders--r7=85 orders--r8=15', 'Both names identify active revisions. This form assigns the requested percentages without resolving labels.'),
      choice('--label-weight orders--r7=85 orders--r8=15', 'These values are revision names. The two defined labels are live and sample.'),
      choice('--revision-weight orders--r8=85 orders--r7=15', 'The revision names are valid but the trial would receive most of the traffic. Check which build receives 85 percent.')
    ],
    correct: [1, 2],
    rule: 'Use label-weight for labels or revision-weight for revision names. Match each target to its intended percentage.',
    source: learn('Azure CLI Container Apps traffic settings', 'cli/azure/containerapp/ingress/traffic?view=azure-cli-latest')
  },
  {
    ...bread,
    id: 'a37', form: 'a', topic: '5.1',
    skill: 'Locate revision console telemetry',
    exhibit: bakingLog + `

Collector mode          Direct Log Analytics integration
Service output          One stderr event per rejected order
Question                What validation reason did the trial build emit?`,
    prompt: 'Which log source and field should the on-call engineer use to isolate those application messages to the trial revision?',
    options: [
      choice('ContainerAppSystemLogs_CL filtered by RevisionName_s', 'This has a revision field but carries platform events such as provisioning. The reason is written by application code.'),
      choice('ContainerAppConsoleLogs_CL filtered by ContainerAppName_s alone', 'This reaches application output but includes both revisions of orders. The two builds must be separated.'),
      choice('ContainerAppConsoleLogs_CL filtered by RevisionName_s', 'Standard error flows to console logs. Filtering RevisionName_s to orders--r8 isolates the trial’s emitted reasons.'),
      choice('AzureActivity filtered by the container app resource ID', 'The activity log describes management operations. Rejected orders are application events inside a running container.')
    ],
    correct: [2],
    rule: 'Under direct Log Analytics integration, read container stdout and stderr in console logs and filter by revision for rollout comparisons.',
    source: learn('Container Apps Log Analytics tables', 'azure/container-apps/log-monitoring')
  },
  {
    ...bread,
    id: 'a38', form: 'a', topic: '5.2',
    skill: 'Parse structured KQL log fields',
    exhibit: bakingLog + `

Sample Log_s string
{"event":"reject","reason":"window","order":{"store":"East"}}

TrialLogs
| extend detail = parse_json(Log_s)
| where tostring(detail.event) == "reject"
| summarize Rejections=count() by Store=…`,
    prompt: 'TrialLogs is already limited to the intended revision. Which expression groups the rejection rows by the store text inside each embedded order object?',
    options: [
      choice('tostring(detail.store)', 'Store is nested under order. Looking at the root misses the property shown in this payload.'),
      choice('tostring(detail["order.store"])', 'This asks for a single literal key containing a dot. The example uses two nested properties.'),
      choice('tostring(detail.order)', 'This converts the entire order object to a string. Other order fields could split rows that belong to the same store.'),
      choice('tostring(detail.order.store)', 'parse_json exposes a dynamic object. The two property accesses reach East and tostring provides a scalar grouping key.')
    ],
    correct: [3],
    rule: 'Parse JSON once, walk the actual nesting and cast the selected property to a scalar before grouping.',
    source: learn('Kusto parse_json', 'kusto/query/parse-json-function?view=microsoft-fabric')
  },
  {
    id: 'a39', form: 'a', topic: '3.4',
    skill: 'Apply ordered GitHub branch filters',
    exhibit: `on:
  push:
    branches:
      - 'release/*'
      - '!release/*-rc'
      - 'release/pay-rc'
    paths:
      - 'api/*'
      - '!api/*.md'`,
    prompt: 'Each push updates exactly one file on an existing branch. Which one triggers this GitHub Actions workflow?',
    options: [
      choice('release/pay-rc changes api/price.go', 'The last branch pattern puts pay-rc back into the allowed set. The Go file also passes both path tests.'),
      choice('release/core-rc changes api/price.go', 'The negative branch pattern removes core-rc. Only pay-rc is restored by the final pattern.'),
      choice('release/pay-rc changes api/contract.md', 'The branch is restored, but the Markdown path is excluded. Both the branch and path filters must pass.'),
      choice('release/core changes docs/price.go', 'The branch is eligible. A change only under docs does not satisfy the positive api path filter.')
    ],
    correct: [0],
    rule: 'Evaluate include and exclude patterns in order. When GitHub declares branch and path filters, both sets must match.',
    source: github('Branch and path pattern ordering', 'actions/reference/workflows-and-actions/workflow-syntax')
  },
  {
    id: 'a40', form: 'a', topic: '3.8',
    skill: 'Migrate a Classic release definition',
    exhibit: `Azure DevOps migration inventory
LegacyCompile    Classic build designer     Export to YAML available
LegacyRollout    Classic release designer   No pipeline YAML export
Release details  Two stages, approval, artifact selection and tasks`,
    prompt: 'The engineer has edit access and is viewing both definitions. Which migration plan accounts for the different export capabilities?',
    options: [
      choice('Open the most recent successful release run and export its full YAML.', 'The Classic release designer lacks a full YAML definition export. Opening a historic run does not add that capability.'),
      choice('Export the build and reconstruct releases from task snippets and policies.', 'Classic build export provides a starting point. Release tasks can be translated individually while artifact wiring and protected stages need deliberate reconstruction.'),
      choice('Use the build export as the combined build and release definition.', 'The build definition cannot supply a separate release pipeline’s environments, approvals or artifact selection.'),
      choice('Export the Classic release JSON and import it as a YAML pipeline definition.', 'The Classic release model uses a different schema. Renaming or importing its JSON does not translate it to YAML stages and checks.')
    ],
    correct: [1],
    rule: 'Classic build export can start a YAML migration. Reconstruct Classic release stages and checks from their individual tasks and policies.',
    source: azureDevOps('Classic to YAML migration', 'pipelines/release/from-classic-pipelines')
  }
]
