import { azureDevOps, choice, github, learn } from './fields.mjs'

const atlas = {
  caseId: 'b-atlas',
  caseTitle: 'Atlas · shared build tools',
  context: 'Atlas centralizes its Azure Pipelines templates, packaging script and container image. Teams must use the shared versions while keeping build identities scoped to their own projects. A new customer portal is the first consumer.'
}
const toolLog = `Azure DevOps organization   Atlas
Consumer project            Portal
Shared repository           Platform/Toolbox, alias tools
Package feed                PortalFeed`

const courier = {
  caseId: 'b-westgate',
  caseTitle: 'Westgate · parcel tracking',
  context: 'Westgate is introducing a route estimator on AKS. The platform team runs trial and baseline workloads in the same namespace. The release manager requires a measured comparison before promotion and permits changes only inside staffed windows.'
}
const routeLog = `Cluster        AKS without a service mesh
Namespace      routing
Task           KubernetesManifest@1, canary strategy
Current build  5.3
Candidate      5.4`

const vector = {
  caseId: 'b-vector',
  caseTitle: 'Vector · SDK maintenance',
  context: 'Vector uses GitHub Actions for a private SDK. Dependabot proposes upgrades from a private registry. Legal maintains an explicit list of permitted licenses. Release engineers can request a publication manually, and the platform owner reviews workflow performance across the organization.'
}
const sdkLog = `Repository    vector/client
PR check      Dependency review, required on main
Manual workflow Publish SDK
Credential    REGISTRY_READ, scoped to read packages`

const cobalt = {
  caseId: 'b-cobalt',
  caseTitle: 'Cobalt · reservation cutover',
  context: 'Cobalt runs a .NET reservation service on Azure App Service. A swap with preview lets operators verify the candidate before cutover. The release touches a downstream pricing API, and both services send telemetry to one Application Insights resource.'
}
const hotelLog = `App Service   reservations
Source        staging slot, build 42
Target        production slot, build 41
Configuration Azure App Configuration
Access        A different system-assigned identity per slot`

export const rehearsalB = [
  {
    id: 'b01', form: 'b', topic: '1.1',
    skill: 'Record issue dependency direction',
    exhibit: `GitHub release board
#64 Publish tax schema
#71 Regenerate the client after schema publication
#89 Run acceptance on the regenerated client`,
    prompt: 'The issues belong to different owners and should stay as peers. From issue 71, which dependency settings represent both handoffs in the native GitHub issue relationships?',
    options: [
      choice('Blocking 64 and blocked by 89', 'This reverses both handoffs. Publication must happen before regeneration, and acceptance waits on regeneration.'),
      choice('Blocked by 64 and blocked by 89', 'The schema is a prerequisite. Acceptance is downstream, so waiting for 89 creates the wrong ordering.'),
      choice('Parent of 64 and 89', 'A parent and sub-issue hierarchy decomposes work. It does not record which of these peers must finish first.'),
      choice('Blocked by 64 and blocking 89', 'Issue 71 needs the schema from 64 and supplies the client needed by 89. These two dependencies preserve that direction.')
    ],
    correct: [3],
    rule: 'Read an issue dependency from the current issue’s perspective. A prerequisite blocks it, and downstream work is blocked by it.',
    source: github('Issue dependency relationships', 'issues/tracking-your-work-with-issues/using-issues/creating-issue-dependencies')
  },
  {
    id: 'b02', form: 'b', topic: '3.4',
    skill: 'Expand a GitHub inclusion matrix',
    exhibit: `strategy:
  matrix:
    os: [ubuntu-latest, windows-latest]
    suite: [fast, full]
    exclude:
      - {os: windows-latest, suite: fast}
    include:
      - {os: ubuntu-latest, report: true}
      - {os: ubuntu-latest, suite: full, report: false}
      - {os: macos-latest, suite: full, report: true}`,
    prompt: 'A reporting step checks matrix.report for Boolean true. After GitHub Actions expands this matrix, which two jobs run the reporting step?',
    options: [
      choice('ubuntu-latest / fast', 'The first include adds report to both Ubuntu jobs. The later override concerns only the full suite.'),
      choice('ubuntu-latest / full', 'The second include overrides the report field added by the first. Its final value for the full Ubuntu suite is false.'),
      choice('windows-latest / fast', 'The exclusion removes this original combination. No include recreates it.'),
      choice('windows-latest / full', 'This job remains in the matrix, but no include adds report to the Windows combination.'),
      choice('macos-latest / full', 'The macOS include cannot fit an original operating system without replacing it. It adds a new job with reporting enabled.')
    ],
    correct: [0, 4],
    rule: 'A matrix include can enrich original combinations, override an earlier addition or create an extra job when it cannot fit.',
    source: github('GitHub matrix include and exclude', 'actions/how-tos/write-workflows/choose-what-workflows-do/run-job-variations')
  },
  {
    id: 'b03', form: 'b', topic: '2.2',
    skill: 'Reduce initial clone volume',
    exhibit: `Source history     18 GB, mostly superseded binary versions
Current tree       210 MB
Server capability  Supports Git partial clone
Local requirement  Complete commit graph and current working tree`,
    prompt: 'A developer needs full ancestry for history analysis but can fetch old file contents on demand. Which standalone git clone option targets the expensive part of this transfer?',
    options: [
      choice('--filter=blob:none', 'A blobless partial clone keeps the graph and obtains file contents as needed, including those needed for the initial checkout.'),
      choice('--depth=1', 'A shallow clone removes most commit history. That prevents the required local ancestry analysis.'),
      choice('--sparse', 'Sparse checkout limits populated working-tree paths. By itself it does not request deferred historical blobs from the server.'),
      choice('--no-checkout', 'Skipping the first checkout leaves the working tree unpopulated. It does not filter historical file objects from the clone.')
    ],
    correct: [0],
    rule: 'Partial clone filters transferred objects, shallow clone limits history and sparse checkout limits working-tree paths.',
    source: { label: 'Git clone object filters', url: 'https://git-scm.com/docs/git-clone' }
  },
  {
    id: 'b04', form: 'b', topic: '3.2',
    skill: 'Balance test execution across agents',
    exhibit: `VSTest@3 · multi-agent job, stable timing history
Agent A  150 tests  3 minutes
Agent B  150 tests  4 minutes
Agent C  150 tests  19 minutes
Independent tests. Most slow cases share one large assembly.`,
    prompt: 'Run each test once and reduce the idle wait caused by uneven test costs. Which task input makes the batch planner use the available evidence?',
    options: [
      choice('distributionBatchType: basedOnTestCases', 'The counts are already equal. Splitting by count again cannot use the known timing differences.'),
      choice('distributionBatchType: basedOnAssembly', 'This keeps tests in an assembly together. The largest slow assembly would remain a concentrated block of work.'),
      choice('distributionBatchType: basedOnExecutionTime', 'Historical durations allow batches with similar estimated runtimes, even when their test counts differ.'),
      choice('dontDistribute: true', 'This repeats the selected tests on each agent. The requirement calls for one execution of each test.')
    ],
    correct: [2],
    rule: 'Balance VSTest batches by historical execution time when the cost of individual tests varies widely.',
    source: learn('VSTest multi-agent distribution', 'azure/devops/pipelines/tasks/reference/vstest-v3?view=azure-pipelines')
  },
  {
    ...atlas,
    id: 'b05', form: 'b', topic: '3.1',
    skill: 'Resolve Azure Artifacts upstream order',
    exhibit: toolLog + `

PortalFeed upstream order   1. Approved  2. Archive
No local package was published directly.
Codec 2.6.0 was saved from Archive last month.
Codec 2.6.1 has never been saved.
Both upstreams now offer both versions.`,
    prompt: 'A clean client points only at PortalFeed and restores both exact versions with sufficient rights. Which sources supply 2.6.0 and 2.6.1, in order?',
    options: [
      choice('Approved upstream, then Approved upstream', 'The configured order matters for a new lookup. PortalFeed checks its saved 2.6.0 before searching any upstream.'),
      choice('Saved Archive copy, then Archive upstream', 'Saving one version does not pin all future versions of that package to Archive. The new lookup starts at Approved.'),
      choice('Approved upstream, then Archive upstream', 'The first version is already present and the second is available from the first upstream. Neither lookup needs this sequence.'),
      choice('Saved Archive copy, then Approved upstream', 'The saved 2.6.0 wins before upstream search. The unsaved 2.6.1 is resolved through the first configured source that offers it.')
    ],
    correct: [3],
    rule: 'Azure Artifacts looks for direct publications, then saved upstream copies, then the configured upstream sources in order.',
    source: azureDevOps('Upstream package search order', 'artifacts/concepts/upstream-sources')
  },
  {
    ...atlas,
    id: 'b06', form: 'b', topic: '4.1',
    skill: 'Authorize a cross-project job token',
    exhibit: toolLog + `

Job token scope               Current project
Repository resource           Explicitly referenced and approved
Portal build identity         Can view Platform project information
Platform/Toolbox              No read grant for that identity`,
    prompt: 'The build fails to read the shared repository. Keep the token scope unchanged and grant read access solely to the identity that runs this pipeline. Which account needs the Toolbox repository grant?',
    options: [
      choice('Project Collection Build Service (Atlas)', 'That identity is associated with collection-scoped jobs. Portal uses its project identity under the stated scope.'),
      choice('Platform Build Service (Atlas)', 'Platform hosts the repository. The build job originates in Portal, so changing Platform’s own build account misses the caller.'),
      choice('The developer who queued the Portal run', 'The agent accesses Azure Repos through the job token. A personal read permission does not change that token’s grants.'),
      choice('Portal Build Service (Atlas)', 'Portal is the consuming project. Its build service can be granted Read on Toolbox while the token remains project-scoped.')
    ],
    correct: [3],
    rule: 'For a project-scoped job crossing project boundaries, grant the consuming project’s build identity the required target permissions.',
    source: azureDevOps('Azure Pipelines job authorization scope', 'pipelines/process/access-tokens')
  },
  {
    ...atlas,
    id: 'b07', form: 'b', topic: '3.4',
    skill: 'Fetch scripts from a template repository',
    exhibit: toolLog + `

# Consumer job
steps:
- checkout: self
  path: s/portal
- template: package.yml@tools

# From package.yml in Toolbox
steps:
- bash: $(Pipeline.Workspace)/s/tools/pack.sh`,
    prompt: 'All permissions are valid and the template expands successfully. The agent reports that pack.sh is missing. Which additional step before template inclusion provides the file at the expected location?',
    options: [
      choice('Add another checkout of self at s/tools.', 'This downloads the portal sources a second time. The executable belongs to the external tools repository.'),
      choice('Add a download of the current run’s pipeline artifacts.', 'An external template file is resolved during planning. This job has no published artifact containing the script.'),
      choice('Add checkout: tools with path set to s/tools.', 'Template expansion supplies YAML. An explicit checkout of the alias materializes its tracked script at the path the task expects.'),
      choice('Add fetchDepth: 0 to the existing self checkout.', 'Full history of the consumer repository cannot supply a file maintained in Toolbox.')
    ],
    correct: [2],
    rule: 'Using a template from another repository expands its YAML. Check out that repository when its scripts must exist on the agent.',
    source: azureDevOps('Templates from other repositories', 'pipelines/process/templates')
  },
  {
    ...atlas,
    id: 'b08', form: 'b', topic: '3.3',
    skill: 'Prepare a Linux job container',
    exhibit: toolLog + `

Agent                  Ubuntu host with Docker access
Image                  Minimal Debian with glibc
Shells                 /bin/sh only
ENTRYPOINT             /opt/print-version, exits immediately
User and libraries     Compatible with the agent’s Node.js runtime`,
    prompt: 'The team wants a standard Linux container job in Azure Pipelines with Bash steps. Which two image changes address the startup and shell problems shown?',
    options: [
      choice('Install Bash in the job image.', 'The minimal image has only sh. Azure Pipelines expects Bash for a standard Linux job container and the scripts require it.'),
      choice('Remove the short-lived ENTRYPOINT.', 'The agent needs a running container for subsequent commands. An entrypoint that immediately exits prevents that execution model.'),
      choice('Install Docker inside the job container.', 'The agent host already has Docker. An extra daemon inside the image cannot keep the short-lived entrypoint running.'),
      choice('Add Bash only to the Ubuntu host.', 'These Bash steps run inside the job image. A shell installed solely on the host does not supply the missing container executable.'),
      choice('Replace Debian with a minimal musl-based image.', 'A non-glibc base introduces additional compatibility requirements and does not resolve the exiting startup program.')
    ],
    correct: [0, 1],
    rule: 'For ordinary Linux container jobs, provide Bash and an agent-compatible runtime, and let the agent keep the container alive.',
    source: azureDevOps('Azure Pipelines job container requirements', 'pipelines/process/container-phases')
  },
  {
    id: 'b09', form: 'b', topic: '1.2',
    skill: 'Publish an Azure Boards query chart',
    exhibit: `Existing query   Tree of work items in My Queries
Team request     Dashboard bar chart of active bugs by severity
Permissions      Can edit dashboard and contribute to Shared Queries`,
    prompt: 'The current tree is useful privately, so the analyst will save a separate query. Which combination supports the requested Azure Boards chart?',
    options: [
      choice('Flat list in Shared Queries', 'Charting uses a flat list, and a query saved in Shared Queries can supply a dashboard chart. Include Severity for grouping.'),
      choice('Flat list in My Queries', 'The analyst can build a personal chart, but the team dashboard option requires a shared query.'),
      choice('Tree of work items in Shared Queries', 'Sharing resolves visibility. A hierarchical query still cannot supply a standard query-based work item chart.'),
      choice('Work items and direct links in Shared Queries', 'A direct-links query can analyze relationships. The requested chart requires a flat result set.')
    ],
    correct: [0],
    rule: 'A team dashboard’s query-based work item chart needs a flat-list query saved under Shared Queries.',
    source: azureDevOps('Query-based work item charts', 'report/dashboards/charts')
  },
  {
    id: 'b10', form: 'b', topic: '2.1',
    skill: 'Enforce semi-linear PR history',
    exhibit: `Azure Repos history before completion
          X ─ Y       feature
         /
A ─ B ─ C ─ D ─ E     main

Target history must retain a merge boundary.
Each feature change must first be replayed on E.`,
    prompt: 'The repository permits rebasing this feature branch. Which merge type should the administrator allow under Limit merge types to meet both history requirements?',
    options: [
      choice('Basic merge without fast-forward', 'This adds a merge boundary but keeps the feature branch based on C. The two changes are not replayed on E.'),
      choice('Rebase and fast-forward', 'Both changes would be replayed on E. Fast-forwarding then leaves no separate merge commit for the PR.'),
      choice('Rebase with merge commit', 'Azure Repos first replays X and Y on E, then creates a merge commit that marks the PR boundary.'),
      choice('Squash merge', 'A squash records a combined change. That loses the two individually replayed changes requested for review history.')
    ],
    correct: [2],
    rule: 'Rebase with merge commit combines replay on the latest target with a visible merge boundary.',
    source: azureDevOps('Azure Repos merge type policies', 'repos/git/branch-policies')
  },
  {
    id: 'b11', form: 'b', topic: '3.9',
    skill: 'Reference a versioned private Bicep module',
    exhibit: `Registry     kiln.azurecr.io
Repository   infra/queues
Reviewed tag 2.4.0
No registry alias is defined.

module broker '…' = {
  name: 'broker'
}`,
    prompt: 'The module is published in Azure Container Registry. Which path should replace the ellipsis to use the exact reviewed tag?',
    options: [
      choice('ts:kiln.azurecr.io/infra/queues:2.4.0', 'The ts scheme refers to Azure template specs. The source here is an OCI artifact in a Bicep registry.'),
      choice('br:kiln.azurecr.io/infra/queues@2.4.0', 'The tag separator in a Bicep registry path is a colon. An at sign is a familiar workflow reference convention.'),
      choice('br:kiln.azurecr.io/infra/queues:2.4.0', 'The br scheme identifies a Bicep registry. The fully qualified host, repository path and tag match all three inputs.'),
      choice('br/kiln:infra/queues:2.4.0', 'This shortened form depends on a configured registry alias named kiln. The project has no such alias.')
    ],
    correct: [2],
    rule: 'A fully qualified private module reference uses the br scheme, registry hostname, repository path and version tag.',
    source: learn('Bicep registry module paths', 'azure/azure-resource-manager/bicep/modules')
  },
  {
    id: 'b12', form: 'b', topic: '5.2',
    skill: 'Read an interval with missing telemetry',
    exhibit: `Error rows on 2026-10-12 UTC
10:01   10:03   10:12   10:15

Errors
| make-series N=count() default=0 on TimeGenerated
    from datetime(2026-10-12 10:00)
    to datetime(2026-10-12 10:15) step 5m`,
    prompt: 'A dashboard expects every five-minute bucket in this KQL window. What is the resulting N array?',
    options: [
      choice('[2, 1]', 'The empty middle bucket is retained by make-series. Dropping it would shift the last observation on the dashboard.'),
      choice('[2, 0, 1]', 'The first bucket contains two rows, the second is empty and the third contains 10:12. The end boundary excludes 10:15.'),
      choice('[2, 0, 1, 1]', 'This includes a fourth bucket at the end time. The from-to form uses an exclusive upper bound.'),
      choice('[2, 0, 2]', 'The 10:15 row is exactly on the excluded boundary. It cannot be added to the 10:10 bucket.')
    ],
    correct: [1],
    rule: 'In the from-to form of make-series, preserve missing buckets with the default value and exclude the upper time bound.',
    source: learn('Kusto make-series time bounds', 'kusto/query/make-series-operator?view=microsoft-fabric')
  },
  {
    ...courier,
    id: 'b13', form: 'b', topic: '3.6',
    skill: 'Calculate pod-based canary replicas',
    exhibit: routeLog + `

# Stable manifest
spec:
  replicas: 17

# New task inputs
action: deploy
strategy: canary
trafficSplitMethod: pod
percentage: '20'`,
    prompt: 'The manifest count is unchanged between versions. Which two observations should operations expect immediately after the trial deployment succeeds?',
    options: [
      choice('The baseline has three replicas running 5.3.', 'The baseline uses the existing image. Twenty percent of 17 is 3.4, and the task rounds down to three.'),
      choice('The baseline has four replicas running 5.4.', 'The baseline retains the stable image and the calculation rounds down. This choice changes both the build and rounding direction.'),
      choice('The canary has three replicas running 5.4.', 'The same floor calculation determines the trial replica count. The canary gets the candidate image.'),
      choice('The canary has four replicas running 5.4.', 'Rounding up would give four. The pod-based KubernetesManifest task uses the floor for each variant.'),
      choice('Exactly 20% of HTTP requests reach the canary.', 'Here the percentage controls replica counts. Without mesh-based traffic control the task cannot guarantee that request fraction.')
    ],
    correct: [0, 2],
    rule: 'Pod-based KubernetesManifest canaries floor the manifest count times the percentage for each variant. Request share is approximate.',
    source: learn('KubernetesManifest replica calculations', 'azure/devops/pipelines/tasks/reference/kubernetes-manifest-v1?view=azure-pipelines')
  },
  {
    ...courier,
    id: 'b14', form: 'b', topic: '3.5',
    skill: 'Compare a canary with its baseline',
    exhibit: routeLog + `

Observation window complete, enough requests on every variant
Long-running stable  p95 200 ms
Fresh baseline       p95 250 ms
Fresh canary         p95 285 ms

Reject if the trial exceeds its fresh control by more than 10%.`,
    prompt: 'The team wants to account for cold caches on newly created pods. Which rollout decision and calculation follow its stated rule?',
    options: [
      choice('Reject based on a 42.5% increase from the stable fleet.', 'The arithmetic uses 200 ms. That fleet has warm caches, so it is the wrong control for the specified comparison.'),
      choice('Reject based on a 14% increase from the baseline.', 'The fresh control runs the old code under comparable startup conditions. The 35 ms rise divided by 250 ms is 14 percent.'),
      choice('Promote based on a 7% increase averaged across the two fresh variants.', 'Averaging both new variants dilutes the trial’s own cost. The policy compares the canary directly with the control.'),
      choice('Promote because the baseline is also slower than the stable fleet.', 'A common startup cost explains why the baseline matters. The trial still adds more than the permitted increase above that baseline.')
    ],
    correct: [1],
    rule: 'Compare a fresh canary with a fresh baseline running stable code to isolate the effect of the new version.',
    source: learn('KubernetesManifest canary comparisons', 'azure/devops/pipelines/tasks/reference/kubernetes-manifest-v1?view=azure-pipelines')
  },
  {
    ...courier,
    id: 'b15', form: 'b', topic: '5.1',
    skill: 'Filter Container insights at collection',
    exhibit: routeLog + `

Azure Monitor Container insights
ContainerLogV2 collection   Enabled
Cost issue                  High stdout volume from namespace loadgen
Required                    All stderr, routing logs and Perf data`,
    prompt: 'The team must cut ingestion from loadgen before the logs reach the workspace. Which change preserves the required signals?',
    options: [
      choice('Disable the ContainerLogV2 stream in the data collection rule.', 'That stops the entire console-log stream. It discards the required routing output and error records too.'),
      choice('Filter loadgen from the performance namespace list in the data collection rule.', 'This targets performance data. The expensive stdout records need the container log collection settings.'),
      choice('Exclude loadgen from both stdout and stderr in the agent ConfigMap.', 'That removes the noisy messages but also removes error logs the on-call team must retain.'),
      choice('Exclude loadgen only from stdout in the agent ConfigMap.', 'Container insights supports separate namespace exclusions for the two streams. This removes the noisy stdout while retaining stderr and performance data.')
    ],
    correct: [3],
    rule: 'Use the Container insights ConfigMap for namespace filters on stdout or stderr. Treat each stream independently.',
    source: learn('Container insights collection costs', 'azure/azure-monitor/containers/container-insights-cost')
  },
  {
    ...courier,
    id: 'b16', form: 'b', topic: '3.4',
    skill: 'Coordinate resource check timing',
    exhibit: routeLog + `

Azure Pipelines · environment checks, all times UTC
Business Hours     Daily 09:00 to 10:00
Check timeout      36 hours
Monday 09:30       Business Hours passes
Monday 10:15       Separate check finally grants approval
No other delays. The stage has not started before 10:15.`,
    prompt: 'The approval from the separate check remains valid. Which two statements describe what happens to the waiting deployment?',
    options: [
      choice('The stage starts at 10:15 using the earlier Business Hours result.', 'The earlier window has already closed. The check cannot carry an unused time-window approval into the afternoon.'),
      choice('The Business Hours approval is withdrawn at 10:00 on Monday.', 'Another check held the stage past the end of the window, so the time-based approval expires for this attempt.'),
      choice('A human must manually restart the stage when the window closes.', 'The time check can schedule its own reevaluation. The stated timeout allows another daily window.'),
      choice('The next eligible start is 09:00 on Tuesday.', 'The check can pass at the start of the next daily window. That is within 36 hours, and the other approval remains valid.'),
      choice('The stage fails at 10:00 as soon as the first window closes.', 'End of a window and expiration of the check timeout are separate events. The timeout has more than enough time remaining.')
    ],
    correct: [1, 3],
    rule: 'A Business Hours check is withdrawn if another check delays the stage past closing. A later window can still pass before timeout.',
    source: azureDevOps('Business Hours resource checks', 'pipelines/process/approvals')
  },
  {
    id: 'b17', form: 'b', topic: '4.3',
    skill: 'Route Defender findings to a PR',
    exhibit: `Azure DevOps repository linked to Microsoft Defender for Cloud
Microsoft Security DevOps extension    Installed and scanning
Build validation on main               Enabled
DevOps security PR annotations         On, IaC category, High minimum

New findings on changed lines
I   Medium   Bicep configuration
II  High     Application code
III High     Terraform configuration
IV  High     Library dependency`,
    prompt: 'Other review integrations are disabled. Which findings qualify for this Defender for Cloud annotation route on a PR into main?',
    options: [
      choice('I and III', 'Both findings concern infrastructure definitions, but I falls below the configured High minimum.'),
      choice('II, III and IV', 'These meet the severity threshold. The application and dependency findings are outside this IaC annotation route.'),
      choice('I only', 'The category includes Terraform as well as Bicep, and the Bicep finding is below the minimum severity.'),
      choice('III only', 'The Terraform finding meets both the IaC category and High threshold. Other types of findings need their own review integration.')
    ],
    correct: [3],
    rule: 'Check the annotation provider, category and severity together before treating a missing PR comment as a failed scan.',
    source: learn('Defender for Cloud PR annotations', 'azure/defender-for-cloud/enable-pull-request-annotations')
  },
  {
    id: 'b18', form: 'b', topic: '1.3',
    skill: 'Recover a missed GitHub webhook',
    exhibit: `Release published        11 hours ago
Webhook delivery         HTTP 503 during receiver maintenance
Receiver audit           No event persisted
Current receiver health  Normal
No automated retry service is configured.`,
    prompt: 'The operations channel needs the original event, and duplicate releases are prohibited. What is the most direct recovery from the GitHub repository settings?',
    options: [
      choice('Wait for GitHub’s next automatic failed-delivery retry.', 'GitHub does not automatically redeliver failed webhooks. This event requires an explicit recovery action.'),
      choice('Disable and re-enable the release event subscription.', 'A subscription change affects future events. It does not replay the failed historical delivery.'),
      choice('Redeliver the failed entry from Recent deliveries.', 'The delivery is within the available three-day window. Explicit redelivery sends the missed event without publishing another release.'),
      choice('Send a ping event after confirming the webhook endpoint.', 'A ping can test connectivity. Its payload cannot supply the specific release event missed during maintenance.')
    ],
    correct: [2],
    rule: 'Recover failed GitHub webhooks by requesting redelivery while the original delivery is available.',
    source: github('Redelivering failed webhooks', 'webhooks/testing-and-troubleshooting-webhooks/redelivering-webhooks')
  },
  {
    id: 'b19', form: 'b', topic: '2.2',
    skill: 'Preserve untracked work before a hotfix',
    exhibit: `$ git status --short --ignored
 M api/routes.ts
?? checks/new-case.ts
!! local-cache/`,
    prompt: 'An engineer must switch to an urgent fix. Save the tracked edit and new test in one stash while leaving the ignored cache in place. Which command does that?',
    options: [
      choice('git stash push --include-untracked', 'The tracked edit and the untracked test enter the stash. Ignored files such as local-cache remain on disk.'),
      choice('git stash push --all', 'This includes ignored files too. The large local cache would be taken into the stash and removed from the working directory.'),
      choice('git stash push --keep-index', 'This preserves staged changes while stashing ordinary edits. The untracked test is outside the default set.'),
      choice('git stash push --staged', 'There are no staged changes in the exhibit. The tracked edit and untracked test would both be missed.')
    ],
    correct: [0],
    rule: 'Use --include-untracked to save new files with ordinary edits. The broader --all also takes ignored files.',
    source: { label: 'Git stash file selection', url: 'https://git-scm.com/docs/git-stash' }
  },
  {
    id: 'b20', form: 'b', topic: '3.8',
    skill: 'Limit retries during widespread failures',
    exhibit: `# VSTest@3 inputs
rerunFailedTests: true
rerunType: basedOnTestFailurePercentage
rerunFailedThreshold: '10'
rerunMaxAttempts: '2'

Run East   12 failures in 200 tests
Run West   12 failures in 80 tests`,
    prompt: 'The failures are eligible for individual reruns. The team wants to avoid retrying a broad outage. How does the configured policy handle these initial results?',
    options: [
      choice('Neither run retries because both have more than ten failures.', 'The value ten is a percentage in this mode. Equal failure counts can lead to different retry decisions.'),
      choice('East can retry failures up to twice. West skips reruns.', 'East has a 6 percent failure rate. West has 15 percent and exceeds the 10 percent ceiling, so the task avoids a broad retry.'),
      choice('West can retry failures up to twice. East skips reruns.', 'This treats the threshold as a minimum needed to trigger retries. It is an upper bound designed to avoid mass reruns.'),
      choice('Both runs retry because rerunMaxAttempts overrides the threshold.', 'The attempt limit applies after eligibility. It cannot force retries when the failure percentage exceeds the configured threshold.')
    ],
    correct: [1],
    rule: 'VSTest evaluates the retry threshold first. An attempt limit caps retries only for failures that qualify.',
    source: learn('VSTest failed-test rerun policy', 'azure/devops/pipelines/tasks/reference/vstest-v3?view=azure-pipelines')
  },
  {
    id: 'b21', form: 'b', topic: '1.1',
    skill: 'Report progress across GitHub sub-issues',
    exhibit: `GitHub project · parent issue #310
Sub-issues   #311 closed, #312 open, #313 closed
Project view One row for the parent
Team policy  No manually maintained completion number`,
    prompt: 'The product owner wants the parent row to show how much child work is complete as the remaining issue closes. Which field should the project owner expose?',
    options: [
      choice('Parent issue', 'This identifies the parent on child rows. It does not report how many of a parent’s sub-issues are complete.'),
      choice('Status', 'A parent’s status is its own workflow state. It cannot by itself express two completed sub-issues out of three.'),
      choice('Iteration', 'An iteration places work in a planning period. It does not aggregate completion of linked children.'),
      choice('Sub-issue progress', 'This built-in field summarizes completion of the parent’s sub-issues and updates as those issues close.')
    ],
    correct: [3],
    rule: 'Use Sub-issue progress for completion on a GitHub parent row and Parent issue for the relationship on child rows.',
    source: github('Parent and sub-issue progress fields', 'issues/planning-and-tracking-with-projects/understanding-fields/about-parent-issue-and-sub-issue-progress-fields')
  },
  {
    id: 'b22', form: 'b', topic: '3.7',
    skill: 'Delegate environment self-service',
    exhibit: `Azure Deployment Environments · project Delta
Catalog and environment type are ready.
Developers   Create and manage only their own environments.
Auditors     View all environments and change none.
Neither group administers the project.`,
    prompt: 'All other prerequisites are satisfied. Which two built-in role assignments at the Delta project scope provide the requested access with least privilege?',
    options: [
      choice('DevCenter Project Admin for developers', 'A project administrator can manage other people’s environments and project settings. Developers need only their own deployments.'),
      choice('Deployment Environments User for auditors', 'This role grants creation and ownership of environments. The auditors require read-only visibility across the project.'),
      choice('DevCenter Project Admin for auditors', 'This adds environment management and project administration powers beyond the read-only audit requirement.'),
      choice('Deployment Environments User for developers', 'The project-scoped user role enables developers to create and manage environments they own.'),
      choice('Deployment Environments Reader for auditors', 'Reader provides project-wide visibility into environments without granting the ability to deploy or modify them.')
    ],
    correct: [3, 4],
    rule: 'Separate self-service ownership, project-wide reading and project administration in Azure Deployment Environments.',
    source: learn('Deployment Environments access roles', 'azure/deployment-environments/concept-deployment-environments-role-based-access-control')
  },
  {
    ...vector,
    id: 'b23', form: 'b', topic: '4.2',
    skill: 'Supply secrets to dependency automation',
    exhibit: sdkLog + `

# Same pull_request job for both actors
env:
  PACKAGE_TOKEN: \${{ secrets.REGISTRY_READ }}

Internal contributor    Package restore succeeds
Dependabot              Package token absent
REGISTRY_READ exists only as a repository Actions secret.`,
    prompt: 'The registry requires separate credentials and permits a narrow read-only token for automation. Which change lets the approved Dependabot check use the existing expression while preserving the contributor path?',
    options: [
      choice('Give GITHUB_TOKEN packages: write on the restore job.', 'Widening the built-in token does not supply the named credential used by this external registry.'),
      choice('Create REGISTRY_READ as a Dependabot secret.', 'Dependabot-triggered PR jobs use Dependabot secrets in the same secrets context. Keeping the name preserves the existing expression.'),
      choice('Move REGISTRY_READ to an organization Actions secret.', 'An organization-level Actions secret is still an Actions secret. The Dependabot event uses a different set of secret values.'),
      choice('Rename PACKAGE_TOKEN to REGISTRY_READ in the job environment.', 'The right side is already empty. Changing the environment variable name cannot make an unavailable secret appear.')
    ],
    correct: [1],
    rule: 'For a Dependabot-triggered pull request, supply approved credentials through Dependabot secrets and keep their scope narrow.',
    source: github('Dependabot workflows and secrets', 'code-security/reference/supply-chain-security/troubleshoot-dependabot/dependabot-on-actions')
  },
  {
    ...vector,
    id: 'b24', form: 'b', topic: '3.4',
    skill: 'Evaluate a typed dispatch input',
    exhibit: sdkLog + `

on:
  workflow_dispatch:
    inputs:
      publish:
        type: boolean
        default: false

# The operator leaves the checkbox clear.
# A job currently tests github.event.inputs.publish directly.`,
    prompt: 'The publication job must run only when the checkbox is selected. Which job condition directly tests the Boolean input and avoids treating the nonempty string "false" as true?',
    options: [
      choice('if: ${{ inputs.publish }}', 'The inputs context preserves the declared Boolean. An unchecked box supplies false, so the job stays skipped.'),
      choice("if: ${{ github.event.inputs.publish != '' }}", 'Both textual values, true and false, are nonempty. This condition permits the unchecked case.'),
      choice("if: ${{ inputs.publish != 'false' }}", 'GitHub coerces different types for this comparison. The string false is nonnumeric, so even an unchecked Boolean can pass this inequality.'),
      choice('if: ${{ !inputs.publish }}', 'This uses a typed value but inverts it. Publication would be requested precisely when the operator left the box unchecked.')
    ],
    correct: [0],
    rule: 'Use the inputs context for a Boolean workflow_dispatch flag. The corresponding event input is a string.',
    source: github('Typed manual workflow inputs', 'actions/reference/workflows-and-actions/workflow-syntax#onworkflow_dispatchinputs')
  },
  {
    ...vector,
    id: 'b25', form: 'b', topic: '4.3',
    skill: 'Apply an approved-license list',
    exhibit: sdkLog + `

# Existing dependency review action v4 inputs
with:
  deny-licenses: GPL-3.0-only
  fail-on-severity: high

New rule for recognized single-license packages
Permit only MIT or Apache-2.0. Preserve the vulnerability threshold.`,
    prompt: 'The action has license checks enabled. Which two edits implement the new rule for the known license identifiers without combining incompatible inputs?',
    options: [
      choice('Add BSD-3-Clause to deny-licenses.', 'A longer deny list still permits other licenses outside the approved pair. Legal defined a closed list.'),
      choice('Set fail-on-severity to critical.', 'Severity is a vulnerability threshold. This would weaken the existing gate without defining which licenses to allow.'),
      choice('Remove the current deny-licenses input.', 'The action accepts one license list mode at a time. Remove the denial list before selecting an allow list.'),
      choice('Set allow-licenses to MIT, Apache-2.0.', 'The positive list states the two approved identifiers directly. It can coexist with the unchanged High vulnerability threshold.'),
      choice('Set license-check to false.', 'That would switch off the license evaluation needed for this policy, even if a list were configured.')
    ],
    correct: [2, 3],
    rule: 'Choose one license list mode in dependency review. Keep vulnerability severity independent of the approved-license policy.',
    source: github('Dependency review configuration', 'code-security/how-tos/secure-your-supply-chain/manage-your-dependency-security/configure-dependency-review-action')
  },
  {
    ...vector,
    id: 'b26', form: 'b', topic: '5.1',
    skill: 'Select workflow performance insights',
    exhibit: sdkLog + `

Organization-level investigation
Did jobs wait longer for runners this month?
Did the same workflows also fail more often?
The owner wants native views without exporting run logs.`,
    prompt: 'Which GitHub organization Insights view is designed to show both average queue duration and failure rate?',
    options: [
      choice('Actions Usage Metrics', 'Usage focuses on consumption, such as minutes and job volume. The requested waiting and reliability measures belong to performance.'),
      choice('Repository traffic', 'Traffic describes interactions such as repository views and clones. It cannot explain queue delays for workflow jobs.'),
      choice('Dependency insights', 'Dependency information concerns the software supply chain. It does not measure waiting time for runners.'),
      choice('Actions Performance Metrics', 'This view reports run times, queue times and failure rates across the relevant workflows and jobs.')
    ],
    correct: [3],
    rule: 'Use GitHub Actions performance metrics for timing and failure trends, and usage metrics for capacity consumption.',
    source: github('Organization GitHub Actions metrics', 'organizations/collaborating-with-groups-in-organizations/viewing-github-actions-metrics-for-your-organization')
  },
  {
    id: 'b27', form: 'b', topic: '2.1',
    skill: 'Preserve earlier GitHub reviews',
    exhibit: `GitHub protected branch · three required approvals
Tuesday    Three reviewers approved.
Wednesday  A maintainer pushed a change to the PR diff.

Desired     Keep prior approvals. Get another review of this push.
Avoid       Making every reviewer repeat the entire review.`,
    prompt: 'Which protection rule should the maintainer add while keeping the existing approval count?',
    options: [
      choice('Dismiss stale approvals when new commits are pushed.', 'The changed diff would dismiss the existing approvals. That imposes the full repeat review the team wants to avoid.'),
      choice('Require approval of the most recent reviewable push.', 'A person other than the latest pusher must approve the new change. Earlier reviews can stay in place.'),
      choice('Require the branch to be up to date before merging.', 'This keeps the PR current with its base for status checks. It does not require another person to inspect the new change.'),
      choice('Require all conversations to be resolved before merging.', 'Conversation resolution concerns open discussion threads. It cannot verify that a person has reviewed the latest push.')
    ],
    correct: [1],
    rule: 'GitHub can require independent approval of the latest push while preserving earlier reviews.',
    source: github('Protected branch review rules', 'repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches')
  },
  {
    id: 'b28', form: 'b', topic: '3.6',
    skill: 'Combine feature filters',
    exhibit: `Azure App Configuration · Go feature manager
Flag enabled             Yes
Filter 1                 Time window
Filter 2                 Pilot audience
requirement_type         Omitted

Observation              Non-pilots can enter during the window.
                         Pilot users can enter before the window opens.`,
    prompt: 'The service should enable the flag only for pilot users during the specified window. Both filters return the expected values individually. Which configuration change enforces the intersection?',
    options: [
      choice('Put the targeting filter first and keep the requirement type unset.', 'Order can change which filter is evaluated first. The default combination still accepts either true result.'),
      choice('Set requirement_type to Any and reduce the pilot rollout.', 'Any still admits every user when the time filter passes. A smaller pilot group cannot close that path.'),
      choice('Set requirement_type to All and keep both filters.', 'The default is Any. Requiring All means both the audience check and time window must pass for the same evaluation.'),
      choice('Set the audience default percentage to zero and keep Any.', 'This narrows only the targeting filter. An open window still returns true independently under Any.')
    ],
    correct: [2],
    rule: 'For a feature with multiple filters, Any accepts one passing filter. All requires every configured filter to pass.',
    source: learn('Feature filter requirement types', 'azure/azure-app-configuration/feature-management-go-reference')
  },
  {
    id: 'b29', form: 'b', topic: '1.2',
    skill: 'Assign velocity to completed sprints',
    exhibit: `Azure Boards · story points, one team
Story   Points   Planned sprint   Completed during   Current iteration
A       5        Sprint 4         Sprint 5           Sprint 6
B       3        Sprint 5         Sprint 5           Sprint 5
C       8        Sprint 5         Sprint 6           Sprint 6
D       2        Sprint 5         Still active       Sprint 6`,
    prompt: 'The team measures delivered velocity by story points. No story reopened. How many points should the team attribute to work actually completed during Sprint 5?',
    options: [
      choice('3 points', 'Counting only the item still assigned to Sprint 5 misses story A. Its later iteration change does not move its completion date.'),
      choice('13 points', 'The sum of B, C and D describes the work planned for Sprint 5. C finished later and D is still active.'),
      choice('8 points', 'A and B were completed during Sprint 5. Their point values are five and three, irrespective of original plans or later iteration moves.'),
      choice('16 points', 'This adds C to A and B. C belongs to the Sprint 6 completion total even though it was planned earlier.')
    ],
    correct: [2],
    rule: 'Attribute delivered velocity to the sprint of completion. Track the originally planned scope separately.',
    source: azureDevOps('Azure Boards team velocity', 'report/dashboards/team-velocity')
  },
  {
    id: 'b30', form: 'b', topic: '3.1',
    skill: 'Inherit central NuGet versions',
    exhibit: `NuGet Central Package Management
/Directory.Packages.props
  Parser 4.1.0, Metrics 6.0.0, and 30 other versions

/tools/Directory.Packages.props
  Empty project file

/tools/Report/Report.csproj
  Versionless references to Parser and Metrics`,
    prompt: 'The tools subtree needs Parser 4.2.0. It must keep receiving all other central versions and later changes from the root file. Which two edits belong in the tools props file, with imports evaluated first?',
    options: [
      choice('Copy the root PackageVersion entries into the tools file.', 'A copy would diverge when the central versions change. It would also require duplicating the other 30 entries.'),
      choice('Import ../Directory.Packages.props from the tools file.', 'NuGet automatically uses the closest props file. An explicit import brings the root definitions into this nested file.'),
      choice('Add PackageVersion Include="Parser" Version="4.2.0" after the import.', 'The imported list already defines Parser. A second Include creates duplicate entries instead of changing the imported one.'),
      choice('Add a Parser version property without importing the root entries.', 'A scalar property alone does not create inherited PackageVersion entries. Metrics and the other central definitions stay absent.'),
      choice('Use PackageVersion Update="Parser" Version="4.2.0" after the import.', 'Update modifies the inherited Parser entry for this subtree while Metrics and future root changes continue to flow through.')
    ],
    correct: [1, 4],
    rule: 'NuGet automatically loads the nearest Directory.Packages.props. Import the parent and update selected entries to specialize a subtree.',
    source: learn('NuGet central package management', 'nuget/consume-packages/central-package-management')
  },
  {
    id: 'b31', form: 'b', topic: '3.3',
    skill: 'Scale single-use GitHub runners',
    exhibit: `Self-hosted GitHub Actions runners on short-lived Linux VMs
A worker must accept one job at most.
The platform destroys the VM after the job.
Investigators need the runner application logs after destruction.`,
    prompt: 'Which runner registration and logging plan satisfies both requirements?',
    options: [
      choice('Register with --ephemeral and forward runner logs to external storage.', 'GitHub deregisters an ephemeral runner after one job. Off-host log forwarding preserves the evidence before the VM disappears.'),
      choice('Use persistent registration, max-parallel: 1 and external logs.', 'A matrix concurrency cap cannot prevent the same registered runner from taking a later job. Registration must enforce single use.'),
      choice('Register with --ephemeral and keep logs under the local runner directory.', 'Registration limits the worker to one job, but the platform destroys the local diagnostic files with the VM.'),
      choice('Give each persistent runner a unique label and forward logs externally.', 'Labels affect routing. A unique label does not deregister the runner when its first job finishes.')
    ],
    correct: [0],
    rule: 'For one-job self-hosted GitHub workers, use ephemeral registration and preserve runner logs off the disposable host.',
    source: github('Ephemeral self-hosted runners', 'actions/reference/runners/self-hosted-runners')
  },
  {
    id: 'b32', form: 'b', topic: '3.5',
    skill: 'Predict weighted origin exposure',
    exhibit: `Azure Front Door · one origin group
All origins healthy, session affinity off
Additional latency sensitivity   10 ms

Origin       Priority   Latency   Weight
Stable         1         20 ms       9
Trial          1         27 ms       1
Regional       1         36 ms       5
Standby        2          9 ms      10`,
    prompt: 'Assume these probe latencies stay fixed at this edge location. For many independent requests reaching origin selection, what share should the trial receive under the configured weights?',
    options: [
      choice('About 4%', 'This divides by the weights of all four origins. The standby loses on priority and Regional exceeds the latency window.'),
      choice('About 6.7%', 'That uses all priority-one weights. Regional is 16 ms slower than Stable, outside the allowed additional 10 ms.'),
      choice('0%', 'The low-latency standby has lower routing precedence. Trial remains eligible because it is only 7 ms slower than Stable.'),
      choice('About 10%', 'Priority leaves three origins. The 10 ms band removes Regional, leaving Stable and Trial with weights 9 and 1.')
    ],
    correct: [3],
    rule: 'Front Door applies health, priority and latency selection before distributing traffic by weight across eligible origins.',
    source: learn('Azure Front Door origin routing', 'azure/frontdoor/routing-methods')
  },
  {
    id: 'b33', form: 'b', topic: '2.2',
    skill: 'Plan a historical Git LFS migration',
    exhibit: `Repository review
Large design files were committed as ordinary Git blobs for three years.
The latest commit adds an LFS tracking rule.
A full clone still transfers the old versions.
The team accepts a coordinated history change if needed.`,
    prompt: 'Which approach addresses the historical objects and prepares contributors for the resulting repository change?',
    options: [
      choice('Add another .gitattributes pattern and ask everyone to reclone.', 'Tracking rules affect how files are added going forward. A new clone of unchanged history still contains the historical blobs.'),
      choice('Coordinate an LFS history import and the resulting commit ID changes.', 'History migration can replace stored blobs with LFS pointers in rewritten commits. Consumers need a coordinated transition to the resulting history.'),
      choice('Move the current design folder to a separate branch and keep every old ref.', 'Moving the latest tree leaves ordinary blobs reachable from the existing history and references.'),
      choice('Run local Git garbage collection on each contributor’s existing clone.', 'Garbage collection cannot discard old blobs that are still reachable from the published commits.')
    ],
    correct: [1],
    rule: 'Tracking future files and migrating past blobs are different operations. Historical LFS migration can change commit IDs.',
    source: { label: 'Git LFS history migration', url: 'https://github.com/git-lfs/git-lfs/blob/main/docs/man/git-lfs-migrate.adoc' }
  },
  {
    id: 'b34', form: 'b', topic: '3.8',
    skill: 'Clean a self-hosted workspace selectively',
    exhibit: `Azure Pipelines · persistent self-hosted agent
$(Build.SourcesDirectory)    Large checkout, keep for incremental fetch
$(Build.BinariesDirectory)   Contains obsolete DLLs from prior runs
$(Pipeline.Workspace)/tool   Expensive reusable tool directory, keep`,
    prompt: 'The next job must remove old binaries before it starts while preserving both the source checkout and the tool directory. Which job-level workspace setting best fits?',
    options: [
      choice('workspace: { clean: outputs }', 'Outputs clears Build.BinariesDirectory. It leaves the source checkout and separate tool directory under the workspace available.'),
      choice('workspace: { clean: resources }', 'Resources clears Build.SourcesDirectory. That removes the checkout the team wants to reuse and misses the stale binary directory.'),
      choice('workspace: { clean: all }', 'All removes the entire Pipeline.Workspace, including the reusable tool directory and source checkout.'),
      choice('checkout: self with clean: true', 'Checkout cleaning targets the repository working tree. These stale outputs are in a different directory.')
    ],
    correct: [0],
    rule: 'On a self-hosted agent, match workspace.clean to the directory that needs clearing. Outputs targets the binaries directory.',
    source: azureDevOps('Agent workspace cleanup options', 'pipelines/process/phases')
  },
  {
    ...cobalt,
    id: 'b35', form: 'b', topic: '3.5',
    skill: 'Validate a paused slot swap',
    exhibit: hotelLog + `

Slot-specific app setting HOTEL_ZONE
staging       test
production    live

Swap with preview has completed phase one and is paused.
No custom traffic routing is configured.`,
    prompt: 'The operator sends a read-only probe to the source slot and checks the public production URL. Which observations should the operator expect during the pause?',
    options: [
      choice('Staging runs 42 with test. Production runs 41.', 'This describes the situation before preview. The target’s slot-specific app settings are applied to the source during phase one.'),
      choice('Staging runs 42 with live. Production runs 41.', 'The source is running the candidate with the target setting. The routing exchange has yet to occur, so production still serves build 41.'),
      choice('Staging runs 41 with test. Production runs 42.', 'That describes the completed exchange. Preview pauses before the public routing switch.'),
      choice('Staging runs 42 with live. Production runs 42.', 'The source setting is right, but production traffic remains on build 41 while the swap is paused.')
    ],
    correct: [1],
    rule: 'During swap preview, validate the source build with target settings before completing the routing change.',
    source: learn('App Service swap phases', 'azure/app-service/deploy-staging-slots')
  },
  {
    ...cobalt,
    id: 'b36', form: 'b', topic: '3.6',
    skill: 'Layer application settings by label',
    exhibit: hotelLog + `

Key                 No label    Label live
Hotel:Timeout       12          4
Hotel:Currency      EUR         Absent

// .NET provider selections in order
.Select("Hotel:*", "live")
.Select("Hotel:*", LabelFilter.Null)`,
    prompt: 'The deployed app reports a timeout of 12. It must use timeout 4 and still inherit EUR without copying missing keys. Which selection order should the next build use?',
    options: [
      choice('Select live values, then select unlabeled values.', 'That is the current order. The later unlabeled timeout overwrites the live value.'),
      choice('Select unlabeled values, then select live values.', 'The first selection supplies defaults including EUR. The later live selection overrides Timeout with 4 while leaving Currency in place.'),
      choice('Select live values and omit the default selection.', 'The timeout becomes 4 but no live Currency value exists. The required EUR fallback would disappear.'),
      choice('Select unlabeled values and omit the live selection.', 'Currency would remain EUR. The timeout would remain at the undesired default of 12.')
    ],
    correct: [1],
    rule: 'The .NET App Configuration provider lets later overlapping selections win. Load defaults before environment-specific values.',
    source: learn('.NET App Configuration selectors', 'azure/azure-app-configuration/reference-dotnet-provider')
  },
  {
    ...cobalt,
    id: 'b37', form: 'b', topic: '5.2',
    skill: 'Interpret Application Map components',
    exhibit: hotelLog + `

Service        Cloud role name   Role instances
Reservations   hotel-api         r1, r2
Pricing        hotel-api         p1, p2

HTTP dependencies are present and operation correlation works.
Application Map presents the two logical services as one component.`,
    prompt: 'The engineer wants separate service nodes and a meaningful dependency edge while keeping both autoscaled replicas grouped under each service. Which telemetry change addresses the evidence?',
    options: [
      choice('Assign distinct cloud role names to Reservations and Pricing.', 'Application Map identifies logical components by cloud role name. A shared role per service keeps its replicas grouped.'),
      choice('Use the machine hostname as each replica’s cloud role name.', 'This would fragment the application into nodes for individual machines. The requested grouping is by service.'),
      choice('Keep the role names and give each service a different sampling rate.', 'Sampling changes how much telemetry is retained. The component identity used by the map remains shared.'),
      choice('Keep the role names and create new operation IDs at each service boundary.', 'New operation IDs would interrupt correlation across the HTTP call. They do not define distinct service components.')
    ],
    correct: [0],
    rule: 'Use cloud role name for logical service identity and role instance for individual replicas.',
    source: learn('Application Map role names and nodes', 'azure/azure-monitor/app/app-map')
  },
  {
    ...cobalt,
    id: 'b38', form: 'b', topic: '4.1',
    skill: 'Authorize the identity of the serving slot',
    exhibit: hotelLog + `

After completing the swap
Production now serves build 42.
Staging identity       Principal S
Production identity    Principal P
New resource           Dedicated reservation-events blob container
App requirement        Read blobs from production only`,
    prompt: 'The production app obtains a valid token but cannot read the new container. Which principal should receive the scoped blob read grant for normal service after cutover?',
    options: [
      choice('Principal P', 'Managed identity configuration belongs to the slot. Build 42 now runs in production and uses P for its runtime calls.'),
      choice('Principal S', 'The code moved out of staging. Its former slot’s identity does not move with the content into production.'),
      choice('Both P and S', 'The production app needs P. Giving S the same access would let the staging runtime read production data too.'),
      choice('The pipeline’s service connection identity', 'The deployment identity performs release actions. The token for this blob request comes from the running app’s slot.')
    ],
    correct: [0],
    rule: 'Managed identities stay with App Service slots during a swap. Authorize the slot that will make the runtime call.',
    source: learn('Slot-specific managed identities', 'azure/app-service/overview-managed-identity')
  },
  {
    id: 'b39', form: 'b', topic: '3.2',
    skill: 'Read simultaneous Classic release gates',
    exhibit: `Azure Pipelines Classic release · pre-deployment checks
Stabilization delay complete. Both gates sampled every five minutes.
Gate timeout is after 16:20.

Sample   Incident gate   Health gate
16:00    Pass            Fail
16:05    Fail            Pass
16:10    Pass            Fail
16:15    Pass            Pass`,
    prompt: 'No further approvals are pending. Which two statements correctly explain the earliest gate clearance and the effect of an earlier timeout at 16:12?',
    options: [
      choice('The release clears at 16:05 after each gate has once passed.', 'The two passes occur in different sampling intervals. A failing incident gate still blocks the second sample.'),
      choice('The release first clears at the 16:15 sample.', 'Both gates pass in the same interval for the first time at 16:15. No earlier row satisfies the rule.'),
      choice('With a 16:12 timeout the release is rejected.', 'Every complete sample before 16:12 contains a failed gate. The timeout arrives before a jointly successful evaluation.'),
      choice('The release clears at 16:10 because the incident gate recovered.', 'The incident gate recovered but health failed in that same sample. Health’s earlier pass cannot be carried forward.'),
      choice('A 16:12 timeout automatically waits for the 16:15 sample.', 'Timeout limits the evaluation period. The next interval cannot extend it past the configured deadline.')
    ],
    correct: [1, 2],
    rule: 'Classic release gates must all succeed in the same sampling interval before the timeout.',
    source: azureDevOps('Classic deployment gate evaluation', 'pipelines/release/approvals/gates')
  },
  {
    id: 'b40', form: 'b', topic: '3.4',
    skill: 'Diagnose branch-local pipeline schedules',
    exhibit: `# azure-pipelines.yml on main
schedules:
- cron: '30 22 * * 0'
  branches:
    include: [main, release/8]
  always: true

# Same file on release/8
# No schedules section
# No schedules are defined in the pipeline UI.`,
    prompt: 'Azure Pipelines must run the same weekly job on both branches at Monday 00:30 in a fixed UTC+02:00 time zone. Main runs on time. What is the smallest scheduling fix?',
    options: [
      choice("Change the main cron to '30 0 * * 1' and keep its branch list.", 'Cron uses UTC. This shifts the local run to 02:30 and still leaves the release branch without its own matching schedule.'),
      choice('Set the pipeline default branch to release/8 and retain both YAML files.', 'The schedule for a branch must appear in that branch’s YAML. Changing the default cannot supply the missing definition.'),
      choice('Commit the existing schedule block to release/8 as well.', 'Sunday 22:30 UTC is Monday 00:30 locally. The release branch will be scheduled when its updated file includes a matching branch filter.'),
      choice('Add release/8 to the root push trigger on main and keep the cron unchanged.', 'A push trigger handles repository changes. It cannot register a weekly schedule in the release branch’s YAML.')
    ],
    correct: [2],
    rule: 'Azure YAML cron schedules use UTC. Each scheduled branch must contain a schedule whose filters include that branch.',
    source: azureDevOps('Azure Pipelines branch schedules', 'pipelines/process/scheduled-triggers')
  }
]
