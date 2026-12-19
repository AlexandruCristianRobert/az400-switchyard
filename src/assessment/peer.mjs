import { azureDevOps, choice, github, learn } from './fields.mjs'

// These decisions have two independent parts. A verdict alone does not establish a sound rationale.
export const peer = [
  {
    id: 'peer-1.1-a', topic: '1.1', person: 'Bea',
    subject: 'Move a refund bug after merge',
    comment: 'When I complete this PR, the command also asks Boards to move the linked bug into its next logical state.',
    evidence: `Azure Repos PR 482 · linked to refund bug 761
Current state   Active
Allowed next    Resolved
az repos pr update --id 482 --status completed --transition-work-items true`,
    agreed: true,
    choices: [
      choice('Every merged Azure Repos PR resolves its linked work by default.', 'The link records a relationship. A transition is a separate completion choice.'),
      choice('The command asks Boards to transition linked work.', 'The transition flag applies to linked work items. With the allowed state change shown, bug 761 can move to Resolved.'),
      choice('The PR status forces Boards to use a state named Completed.', 'Completed is the PR status. The linked work item follows its own workflow and can move to Resolved.')
    ],
    correct: 1,
    rule: 'In Azure Repos, select linked work item transitions explicitly when completing a PR.',
    source: azureDevOps('Linked work item transitions', 'repos/git/complete-pull-requests')
  },
  {
    id: 'peer-1.1-b', topic: '1.1', person: 'Ivo',
    subject: 'Archive a closed booking issue',
    comment: 'The delayed-receipt issue qualifies for our GitHub project archive because we closed it three weeks ago.',
    evidence: `Auto-archive filter    is:closed updated:<@today-14d
Issue closed           21 days ago
Last agent comment     2 days ago
Current state          Closed`,
    agreed: false,
    choices: [
      choice('The recent comment restarted the inactivity window.', 'The filter uses last update time. Commenting counts as an update, so the issue has only two quiet days.'),
      choice('The filter measures age from the first close event.', 'Closed checks state. The updated qualifier uses subsequent activity too.'),
      choice('A comment counts only if it reopens the issue.', 'GitHub treats commenting and reopening as separate events that can each update an item.')
    ],
    correct: 0,
    rule: 'Check the last qualifying update when deciding whether a closed GitHub project item is ready to archive.',
    source: github('Project archive filters', 'issues/planning-and-tracking-with-projects/automating-your-project/archiving-items-automatically')
  },
  {
    id: 'peer-1.2-a', topic: '1.2', person: 'Mira',
    subject: 'Count recent seat allocation bugs',
    comment: 'This saved Azure Boards query gives the station manager a rolling 30-day count.',
    evidence: `Query date       11 April
Work Item Type   = Bug
Created Date     >= @StartOfMonth
Example bug      Created 28 March`,
    agreed: false,
    choices: [
      choice('The query starts on 1 April and misses the March example.', 'StartOfMonth follows the calendar. The March 28 bug belongs in the rolling window and is currently excluded.'),
      choice('The macro subtracts the number of days in April from today.', 'A calendar-boundary macro returns the start of its period. It does not subtract the length of that period.'),
      choice('A saved query freezes the date on the day it was created.', 'Date macros are reevaluated when the query runs. Its moving boundary is the beginning of the current month.')
    ],
    correct: 0,
    rule: 'Use a relative date offset for rolling windows and a start-of-period macro for calendar reporting.',
    source: azureDevOps('Boards query date macros', 'boards/queries/query-by-date-or-current-iteration')
  },
  {
    id: 'peer-1.2-b', topic: '1.2', person: 'Jan',
    subject: 'Report kiosk and mobile defects together',
    comment: 'The support dashboard can include new child areas without adding another clause for each area.',
    evidence: `Azure Boards query
Area Path Under Railway\\Sales

Existing child    Railway\\Sales\\Kiosk
New child         Railway\\Sales\\Mobile
Separate area     Railway\\Fleet`,
    agreed: true,
    choices: [
      choice('The saved query stores the current list of matching area IDs.', 'A fixed list would miss Mobile. This query tests the hierarchy as it exists when the query runs.'),
      choice('The filter selects every path in the Railway project.', 'The Sales node limits the subtree. A sibling such as Fleet remains outside the results.'),
      choice('Under evaluates descendants of the selected Sales area.', 'Both Kiosk and Mobile belong below Sales. Adding a child preserves this query’s coverage.')
    ],
    correct: 2,
    rule: 'Use Under for a hierarchy of area or iteration paths that can gain new descendants.',
    source: azureDevOps('Area and iteration path filters', 'boards/queries/query-by-area-iteration-path')
  },
  {
    id: 'peer-1.3-a', topic: '1.3', person: 'Lina',
    subject: 'Repair the release diagram',
    comment: 'I’ll replace the diagram declaration with graph LR and keep the existing arrows and wiki block.',
    evidence: `Azure DevOps project wiki
::: mermaid
flowchart LR
  Build --> Validate
  Validate --> Publish
:::`,
    agreed: true,
    choices: [
      choice('Azure DevOps requires a top-down direction for release diagrams.', 'Left-to-right is valid with the supported graph declaration. The orientation does not cause the rendering issue.'),
      choice('The wiki supports graph syntax for this Mermaid diagram.', 'Azure DevOps documents a subset of Mermaid. Replacing flowchart with graph preserves LR and the existing edges.'),
      choice('The wiki needs a separate Mermaid block for each arrow.', 'One graph can contain both edges. Splitting the diagram does not repair the unsupported declaration.')
    ],
    correct: 1,
    rule: 'Use the Mermaid syntax supported by the destination renderer when moving diagrams into an Azure DevOps wiki.',
    source: azureDevOps('Azure DevOps wiki Mermaid syntax', 'project/wiki/markdown-guidance')
  },
  {
    id: 'peer-1.3-b', topic: '1.3', person: 'Bea',
    subject: 'Link station incidents to GitHub',
    comment: 'The new tracker can use the longer prefix in the same repository. GitHub will pick the longest matching custom autolink.',
    evidence: `Existing prefix     RID
Proposed prefix     RIDE
Identifier format   Alphanumeric for both
Example in a PR     RIDE42A`,
    agreed: false,
    choices: [
      choice('GitHub resolves prefix collisions using creation order.', 'The collision prevents configuring both prefixes together. Creation order cannot resolve it.'),
      choice('The two prefixes overlap and could match the same reference.', 'RID and RIDE both match the example’s beginning. Choose distinct prefixes so GitHub can configure each external link.'),
      choice('Autolinks require digits after every repository prefix.', 'Alphanumeric identifiers are supported. The problem is the overlapping prefix, independent of the final letter.')
    ],
    correct: 1,
    rule: 'Give external systems nonoverlapping GitHub autolink prefixes within the same repository.',
    source: github('Custom autolink prefixes', 'repositories/managing-your-repositorys-settings-and-features/managing-repository-settings/configuring-autolinks-to-reference-external-resources')
  },
  {
    id: 'peer-2.1-a', topic: '2.1', person: 'Rina',
    subject: 'Exempt fare examples from review',
    comment: 'The second pattern removes our sample fares from automatic owner review.',
    evidence: `GitHub CODEOWNERS on main
/fares/ @rail/pricing
!/fares/examples/

PR to main changes fares/examples/weekend.json`,
    agreed: false,
    choices: [
      choice('CODEOWNERS does not recognize a negated ownership pattern.', 'The pricing rule still covers the example. A later matching path with no owners can express an exception.'),
      choice('The exclamation mark excludes every descendant of the path.', 'That familiar ignore-file syntax is unsupported in GitHub CODEOWNERS. It cannot remove the prior owner.'),
      choice('The first owner pattern always wins over a later exception.', 'A later valid matching rule can override an earlier one. The issue here is the unsupported negation syntax.')
    ],
    correct: 0,
    rule: 'Express a GitHub code-owner exception with a later matching path that leaves the owner list empty.',
    source: github('CODEOWNERS pattern syntax', 'repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-code-owners')
  },
  {
    id: 'peer-2.1-b', topic: '2.1', person: 'Tom',
    subject: 'Filter the ticketing build policy',
    comment: 'This Azure Repos build policy will validate every PR except documentation changes.',
    evidence: `Branch         main
Build policy   Required
Path filter    !/docs/*
Change         /tickets/validator.cs`,
    agreed: false,
    choices: [
      choice('Required policies bypass their path filters for code files.', 'Required controls whether an applicable policy blocks completion. Paths still decide whether the policy applies.'),
      choice('The exclusion implicitly starts with every tracked file.', 'An exclusion-only Azure Repos policy has no included files to subtract from. Start with a positive match.'),
      choice('The exclusion has no earlier positive match to narrow.', 'Azure Repos reads the filters from left to right. Include the intended paths first, then exclude the documentation area.')
    ],
    correct: 2,
    rule: 'For Azure Repos branch policy path filters, include a file set before subtracting exceptions.',
    source: azureDevOps('Branch policy path filters', 'repos/git/branch-policies')
  },
  {
    id: 'peer-2.2-a', topic: '2.2', person: 'Jan',
    subject: 'Inspect the baggage branch',
    comment: 'This diff will show the baggage change from its fork point, without the later pricing edit on main.',
    evidence: `A ─ B ─ C  main       C changes prices.txt
     ╲
      D ─ E  bags      E changes bags.txt
Common ancestor B

git diff main...bags`,
    agreed: true,
    choices: [
      choice('The command compares C directly with E.', 'A comparison of tips would show the pricing difference too. Three dots with git diff selects the merge base as the starting tree.'),
      choice('Three dots lists commits unique to either branch.', 'A symmetric commit set is a git log interpretation. This command compares two trees.'),
      choice('The diff compares the common ancestor B with E.', 'With main first and bags second, the three-dot diff begins at B and ends at the bags tip. C is outside the comparison.')
    ],
    correct: 2,
    rule: 'For git diff A...B, compare the merge base of A and B to the tip of B.',
    source: { label: 'Git diff merge-base syntax', url: 'https://git-scm.com/docs/git-diff' }
  },
  {
    id: 'peer-2.2-b', topic: '2.2', person: 'Mira',
    subject: 'Clean up an obsolete remote branch',
    comment: 'With the standard fetch mapping, pruning origin will remove the stale tracking ref and leave my local investigation branch intact.',
    evidence: `Branch hotfix deleted from origin
Local refs before fetch
  refs/heads/hotfix
  refs/remotes/origin/hotfix

git fetch --prune origin`,
    agreed: true,
    choices: [
      choice('The normal fetch mapping targets the stale tracking ref.', 'The normal origin mapping updates refs/remotes/origin. The developer’s local hotfix branch is in refs/heads.'),
      choice('Both references are deleted because their short names match.', 'Pruning follows the fetch mapping. Sharing a final name does not put a local branch inside the remote-tracking namespace.'),
      choice('Pruning is deferred until the local branch is merged.', 'The server ref has gone. Remote-tracking cleanup is independent of whether the local work is merged.')
    ],
    correct: 0,
    rule: 'Check the fetch refspec to identify which tracking references a prune can remove.',
    source: { label: 'Git fetch pruning behavior', url: 'https://git-scm.com/docs/git-fetch' }
  },
  {
    id: 'peer-3.1-a', topic: '3.1', person: 'Tom',
    subject: 'Share the station display SDK',
    comment: 'We can grant this contractor access to the Maven package alone by turning off repository inheritance in GitHub Packages.',
    evidence: `Publisher       rail/displays
Registry        GitHub Packages for Apache Maven
Package         station-board
Contractor      Must have no access to the private repository`,
    agreed: false,
    choices: [
      choice('Every organization package supports an independent access list.', 'GitHub registry capabilities vary. Organization ownership alone does not provide granular package permissions.'),
      choice('A package download token overrides repository access rules.', 'A credential can exercise granted permissions. Its download scope cannot create missing access for the contractor.'),
      choice('GitHub’s Maven registry supports repository-scoped permissions only.', 'The package inherits the private repository’s access. Choose a distribution arrangement that supports the required separation.')
    ],
    correct: 2,
    rule: 'Check the package registry’s access model before promising repository-independent package access.',
    source: github('Package registry permissions', 'packages/learn-github-packages/about-permissions-for-github-packages')
  },
  {
    id: 'peer-3.1-b', topic: '3.1', person: 'Lina',
    subject: 'Reproduce tax engine dependencies',
    comment: 'CI should refuse this restore until the dependency change and the reviewed lock file agree.',
    evidence: `TicketTax.csproj       RateTable 5.2.0
packages.lock.json     RateTable 5.1.0
Both versions available
dotnet restore --locked-mode`,
    agreed: true,
    choices: [
      choice('The restore silently rewrites the lock to use 5.2.0.', 'Normal dependency resolution may update a lock. Locked mode enforces the committed graph instead.'),
      choice('The changed dependency is inconsistent with the locked graph.', 'The project now asks for a different version. Locked mode fails on this mismatch so the lock update can be reviewed.'),
      choice('NuGet prefers the old lock and ignores the new project dependency.', 'A stale lock is not permission to discard a changed dependency. The two inputs must agree.')
    ],
    correct: 1,
    rule: 'In CI, NuGet locked mode detects a checked-in dependency graph that no longer matches the project.',
    source: learn('NuGet locked restores', 'nuget/consume-packages/package-references-in-project-files')
  },
  {
    id: 'peer-3.2-a', topic: '3.2', person: 'Rina',
    subject: 'Catch missing seat tests',
    comment: 'The seat suite can fail this minimum-execution check even though every test it ran passed.',
    evidence: `# VSTest@3 inputs
failOnMinTestsNotRun: true
minimumExpectedTests: '100'

Discovered 105   Passed 97   Skipped 8
Failed       0   Aborted 0`,
    agreed: true,
    choices: [
      choice('The minimum compares the 105 discovered test cases with 100.', 'Discovery includes skipped cases. The task counts executed outcomes for this threshold.'),
      choice('Only 97 tests count toward the minimum executed total.', 'Passed, failed and aborted results count. The eight skips leave 97 executions, three below the threshold.'),
      choice('Each skipped test is recorded as a failed assertion.', 'A skip does not become an assertion failure. The separate execution-count check catches the shortfall.')
    ],
    correct: 1,
    rule: 'VSTest minimumExpectedTests counts passed, failed and aborted outcomes, excluding skips.',
    source: learn('VSTest minimum execution count', 'azure/devops/pipelines/tasks/reference/vstest-v3?view=azure-pipelines')
  },
  {
    id: 'peer-3.2-b', topic: '3.2', person: 'Ivo',
    subject: 'Approve a slow reservation endpoint',
    comment: 'The whole test averaged 240 ms, so the booking run passes this Azure Load Testing rule.',
    evidence: `failureCriteria:
  - ReserveSeat: avg(response_time_ms) > 400

JMeter sampler    Average response
Search             170 ms
ReserveSeat        520 ms
Aggregate          240 ms`,
    agreed: false,
    choices: [
      choice('The rule applies to ReserveSeat, which averages 520 ms.', 'The configured sampler name limits evaluation to ReserveSeat. Its response time exceeds the 400 ms limit.'),
      choice('The rule evaluates the 240 ms average across all requests.', 'An aggregate rule would omit the sampler name. Search traffic cannot dilute a named request’s criterion.'),
      choice('Both samplers must exceed 400 ms to fail the run.', 'Search is outside the named criterion. A breach by ReserveSeat is sufficient here.')
    ],
    correct: 0,
    rule: 'A named Azure Load Testing failure criterion evaluates the matching request separately from the aggregate.',
    source: learn('Request-level load test criteria', 'azure/app-testing/load-testing/how-to-define-test-criteria')
  },
  {
    id: 'peer-3.3-a', topic: '3.3', person: 'Mira',
    subject: 'Hold an agentless timetable review',
    comment: 'Our server job gives the duty manager the full two hours configured on the manual review task.',
    evidence: `- job: ConfirmTimetable
  pool: server
  timeoutInMinutes: 45
  steps:
  - task: ManualValidation@1
    timeoutInMinutes: 120
    inputs:
      notifyUsers: ''`,
    agreed: false,
    choices: [
      choice('The job’s 45-minute limit cuts off the longer task window.', 'The containing job must outlast the manual task. Raise its timeout above 120 minutes if the full review period is needed.'),
      choice('An explicit task timeout replaces the job timeout.', 'The task timeout sets an inner limit. It cannot extend the job that hosts it.'),
      choice('Server jobs ignore time limits because they hold no agent.', 'An agentless job saves a worker during the wait, but its own timeout still applies.')
    ],
    correct: 0,
    rule: 'Set the containing server job timeout higher than the ManualValidation task timeout.',
    source: learn('ManualValidation timeout behavior', 'azure/devops/pipelines/tasks/reference/manual-validation-v1?view=azure-pipelines')
  },
  {
    id: 'peer-3.3-b', topic: '3.3', person: 'Jan',
    subject: 'Schedule the station signing runner',
    comment: 'The production job is waiting for its environment reviewer. That wait leaves our one signing runner available for another eligible job.',
    evidence: `GitHub Actions
jobs:
  publish:
    environment: station-production
    runs-on: [self-hosted, signing]

Required review    Pending
Runner             Online and idle`,
    agreed: true,
    choices: [
      choice('GitHub assigns the runner before requesting environment approval.', 'A protected environment must pass its deployment rules before GitHub sends the job to a runner.'),
      choice('Environment rules run before GitHub dispatches this job.', 'The waiting job has no runner assignment. Another matching job can use the idle runner during review.'),
      choice('A self-hosted runner bypasses environment reviewers.', 'Runner ownership does not remove deployment protection. The job still needs its approval.')
    ],
    correct: 1,
    rule: 'A GitHub environment approval can hold a deployment before it consumes a runner.',
    source: github('Job environment protection rules', 'actions/reference/workflows-and-actions/workflow-syntax')
  },
  {
    id: 'peer-3.4-a', topic: '3.4', person: 'Alina',
    subject: 'Protect receipt builds from cancellation',
    comment: 'A branch-only concurrency group keeps Receipt and Fare independent because each has its own workflow file.',
    evidence: `GitHub Actions · rail/shop
Receipt and Fare both run on refs/heads/main.
Both files contain this block.

concurrency:
  group: \${{ github.ref }}
  cancel-in-progress: true`,
    agreed: false,
    choices: [
      choice('Each workflow file receives its own concurrency namespace.', 'The group can span different workflows in one repository. Different filenames do not isolate identical keys.'),
      choice('The two runs share one concurrency group.', 'Both keys resolve to refs/heads/main. Include a distinct workflow name in the group to isolate the two streams.'),
      choice('The branch groups runs only when their commit IDs also match.', 'The expression contains no commit ID. Different commits on main still resolve to the same group.')
    ],
    correct: 1,
    rule: 'Include a distinct workflow identifier in a GitHub concurrency key when workflows on the same ref must run independently.',
    source: github('Concurrency across workflows', 'actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency')
  },
  {
    id: 'peer-3.4-b', topic: '3.4', person: 'Bea',
    subject: 'Start ticket compatibility tests early',
    comment: 'The downstream pipeline can start now while the upstream archive stage finishes.',
    evidence: `resources:
  pipelines:
  - pipeline: passes
    source: PassBuild
    trigger:
      stages: [Compile, Sign]

Compile   Succeeded
Sign      Succeeded
Archive   Running`,
    agreed: true,
    choices: [
      choice('Both stages named by the resource trigger have completed successfully.', 'The stage filter limits the required milestones to Compile and Sign. Archive is outside that trigger.'),
      choice('A single listed stage is enough to start the consumer.', 'The trigger waits for every listed stage. A successful Compile alone would be insufficient.'),
      choice('The consumer waits for all upstream stages despite the filter.', 'The default completion behavior changes when specific stages are configured. The archive need not finish first.')
    ],
    correct: 0,
    rule: 'An Azure pipeline resource trigger can fire after all its named stages succeed, before unrelated stages finish.',
    source: azureDevOps('Pipeline completion stage filters', 'pipelines/process/pipeline-triggers')
  },
  {
    id: 'peer-3.5-a', topic: '3.5', person: 'Tom',
    subject: 'Keep a trial on the reviewed revision',
    comment: 'Our trial allocation will stay on fare--r2 even after fare--r3 becomes ready.',
    evidence: `Azure Container Apps · multiple revisions
Current latest revision   fare--r2

traffic:
- revisionName: fare--r1
  weight: 90
- latestRevision: true
  weight: 10`,
    agreed: false,
    choices: [
      choice('The percentage pins the trial to its original revision.', 'The weight controls a share. The latestRevision selector decides which build gets that share.'),
      choice('The trial moves to r3 as soon as creation starts.', 'The latest selector follows a new revision once it is ready. Merely starting creation does not switch the route.'),
      choice('The trial follows the newest ready revision.', 'When r3 is ready, the latest selector moves the 10 percent share. Use an explicit revision name to pin r2.')
    ],
    correct: 2,
    rule: 'Pin a reviewed Container Apps revision by name when a new ready revision must not inherit its traffic.',
    source: learn('Container Apps revision readiness', 'azure/container-apps/revisions')
  },
  {
    id: 'peer-3.5-b', topic: '3.5', person: 'Lina',
    subject: 'Budget seat API rollout capacity',
    comment: 'For seven desired replicas, the controller allows one unavailable replica and a surge of two.',
    evidence: `# Kubernetes Deployment
spec:
  replicas: 7
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxUnavailable: 25%
      maxSurge: 25%`,
    agreed: true,
    choices: [
      choice('Unavailable rounds down while surge rounds up.', 'A quarter of seven is 1.75. The two controls deliberately round in different directions, giving one and two.'),
      choice('Both values round down to the last complete replica.', 'Rounding down applies to maxUnavailable. The surge budget uses the upper integer.'),
      choice('Both values use the same nearest-integer rounding.', 'Nearest-integer rounding would give two unavailable replicas. That exceeds the configured availability budget.')
    ],
    correct: 0,
    rule: 'Kubernetes rounds percentage maxUnavailable down and percentage maxSurge up.',
    source: { label: 'Kubernetes rolling update budgets', url: 'https://kubernetes.io/docs/concepts/workloads/controllers/deployment/' }
  },
  {
    id: 'peer-3.6-a', topic: '3.6', person: 'Bea',
    subject: 'Load the cabin upgrade flag',
    comment: 'The .NET configuration provider needs UseFeatureFlags() as well as our ordinary key selection to load this flag.',
    evidence: `Azure App Configuration
Setting       Rail:Currency = EUR
Feature flag  CabinUpgrade, enabled, no label

Provider chain
options.Connect(connectionString).Select("Rail:*")`,
    agreed: true,
    choices: [
      choice('The provider loads feature flags through a separate opt-in.', 'UseFeatureFlags loads unlabeled flags by default. The ordinary Rail key selection can remain in place for settings.'),
      choice('The key wildcard imports all flags from the same store.', 'Selecting ordinary key-values does not opt the provider into loading feature flags.'),
      choice('A feature flag must have a production label to load.', 'Unlabeled flags are valid. They are the default set once feature flag loading is enabled.')
    ],
    correct: 0,
    rule: 'Configure .NET feature flag loading explicitly alongside ordinary Azure App Configuration key selections.',
    source: learn('Loading .NET feature flags', 'azure/azure-app-configuration/reference-dotnet-provider')
  },
  {
    id: 'peer-3.6-b', topic: '3.6', person: 'Rina',
    subject: 'Deploy fare changes to staging',
    comment: 'The GitHub environment name selects the App Service slot, so the deployment step can omit slot-name.',
    evidence: `# Authenticated job excerpt
environment: staging
steps:
- uses: azure/webapps-deploy@v3
  with:
    app-name: rail-fares
    package: fares.zip`,
    agreed: false,
    choices: [
      choice('The GitHub environment automatically supplies the Azure slot input.', 'The environment controls GitHub protection and secrets. The action reads its own slot-name input.'),
      choice('The action refuses any deployment with a missing slot-name.', 'The input has a default. Omitting it can reach a real target instead of stopping the job.'),
      choice('The deployment action defaults to the production slot.', 'Specify slot-name explicitly for staging. The similarly named GitHub environment cannot choose the Azure destination.')
    ],
    correct: 2,
    rule: 'Declare the App Service slot in the deployment action even when the GitHub environment has the same name.',
    source: { label: 'Azure Web Apps deployment inputs', url: 'https://github.com/Azure/webapps-deploy/blob/v3/action.yml' }
  },
  {
    id: 'peer-3.7-a', topic: '3.7', person: 'Ivo',
    subject: 'Hand off the station records store',
    comment: 'We can remove the storage account from stack management and leave it running for the archive team.',
    evidence: `Azure deployment stack    station-services
Before                    Storage and ticket API managed
Updated template          Ticket API only
Action on unmanage        detachAll
No separate deletion or policy action is scheduled.`,
    agreed: true,
    choices: [
      choice('Stacks always preserve resources omitted during an update.', 'The owner selects what to do when a resource leaves management. A deletion policy could remove it.'),
      choice('The detach action preserves the resource while ending stack management.', 'The updated template omits storage. With detachAll the account survives and the archive team can manage it separately.'),
      choice('The storage account remains managed because the stack still exists.', 'A surviving stack can stop managing a particular resource. Membership follows the updated definition.')
    ],
    correct: 1,
    rule: 'Choose a deployment stack’s unmanage action based on whether removed resources should survive.',
    source: learn('Deployment stack unmanage actions', 'azure/azure-resource-manager/bicep/deployment-stacks')
  },
  {
    id: 'peer-3.7-b', topic: '3.7', person: 'Lina',
    subject: 'Preserve station network settings',
    comment: 'Our incremental ARM deployment guarantees that any setting we omit from this storage account stays as it is.',
    evidence: `Deployment mode           Incremental
Account                   railreceipts, declared in template
Existing provider setting Nondefault network configuration
Updated definition        Omits that configuration`,
    agreed: false,
    choices: [
      choice('An omitted property of a declared resource can return to its default.', 'Incremental mode protects resources outside the template. The declared account still receives a full resource definition.'),
      choice('Incremental mode merges every omitted property from live state.', 'The mode governs resources absent from the template. It does not promise a property-by-property patch.'),
      choice('An omitted setting makes ARM skip the entire account.', 'The account is still declared. Review every property that must remain nondefault before applying it.')
    ],
    correct: 0,
    rule: 'Declare the settings you need to preserve when redeploying a resource in incremental mode.',
    source: learn('Resource Manager incremental deployments', 'azure/azure-resource-manager/templates/deployment-modes')
  },
  {
    id: 'peer-3.8-a', topic: '3.8', person: 'Jan',
    subject: 'Retain the winter release report',
    comment: 'Increasing our GitHub artifact retention today will keep last week’s report available for the audit in two months.',
    evidence: `GitHub Actions organization policy
June 01  Report uploaded with 14-day retention
June 08  Organization default increased to 90 days
August 01 Audit scheduled
No separate archive exists.`,
    agreed: false,
    choices: [
      choice('Existing artifacts adopt the new default at the next cleanup.', 'The setting applies to newly created artifacts. A later cleanup does not give the old upload a new lifetime.'),
      choice('Opening the run before expiry renews its artifact retention.', 'Viewing a run does not extend an existing artifact. Preserve the required evidence before its original expiry.'),
      choice('The existing upload keeps its original retention period.', 'Changing the default leaves the June 1 upload on its 14-day setting. Archive it now for the August audit.')
    ],
    correct: 2,
    rule: 'A new GitHub Actions retention setting applies to future artifacts and logs.',
    source: github('Actions artifact retention changes', 'organizations/managing-organization-settings/configuring-the-retention-period-for-github-actions-artifacts-and-logs-in-your-organization')
  },
  {
    id: 'peer-3.8-b', topic: '3.8', person: 'Rina',
    subject: 'Explain a second cache miss',
    comment: 'The restore finished downloading all ticket packages in run 51, so run 52 must find a saved cache.',
    evidence: `Azure Pipelines · new key, same branch
Run 51  One job. Failures stop the job.
        Cache@2 miss → npm ci succeeds → tests fail
Run 52  Same cache key and path
No other job has saved this key.`,
    agreed: false,
    choices: [
      choice('Cache@2 saves the key immediately after npm ci returns.', 'The restore step cannot know when dependency installation finishes. Saving happens later in the job lifecycle.'),
      choice('The failed job never saved its post-job cache.', 'Azure schedules the cache save after successful steps. Downloaded files alone provide no cache entry to the next run.'),
      choice('A failed test clears all prior caches on that branch.', 'The previous job missed a new key. There was no entry for it to clear, and other cache keys are unaffected.')
    ],
    correct: 1,
    rule: 'A cache miss becomes a reusable Azure Pipelines entry only when the post-job save succeeds.',
    source: azureDevOps('Azure Pipelines cache save timing', 'pipelines/release/caching')
  },
  {
    id: 'peer-3.9-a', topic: '3.9', person: 'Tom',
    subject: 'Name two ticket storage accounts',
    comment: 'These two subscriptions will calculate the same proposed account name. I’ll include the resource group ID in the naming input.',
    evidence: `Subscription A   Resource group rg-tickets
Subscription B   Resource group rg-tickets

var suffix = uniqueString(resourceGroup().name)
var storageName = 'rail\${suffix}'`,
    agreed: true,
    choices: [
      choice('The function is deterministic and currently receives identical text.', 'Both groups pass rg-tickets. Their IDs include different subscription scopes, providing different inputs for the suffix.'),
      choice('The function automatically includes the active subscription.', 'Only the supplied arguments determine the result. The group name alone omits subscription identity.'),
      choice('A fresh random suffix is generated at each deployment.', 'Repeated deployments with unchanged arguments return the same suffix. Adding a group ID deliberately varies the input.')
    ],
    correct: 0,
    rule: 'Seed uniqueString with the intended scope and remember that a deterministic suffix offers no global availability guarantee.',
    source: learn('Bicep uniqueString inputs', 'azure/azure-resource-manager/bicep/bicep-functions-string')
  },
  {
    id: 'peer-3.9-b', topic: '3.9', person: 'Alina',
    subject: 'Stop a typo in the kiosk template',
    comment: 'I’ll add @sealed() to the Kiosk type so this likely property typo becomes a build error.',
    evidence: `type Kiosk = {
  code: string
  region: string?
}

param display Kiosk = {
  code: 'north'
  regoin: 'central'
}
// Current diagnostic BCP089`,
    agreed: true,
    choices: [
      choice('The decorator makes every optional field required.', 'The optional field stays optional. The diagnostic concerns an unexpected spelling supplied in the object.'),
      choice('The decorator silently maps the closest property spelling.', 'The compiler can suggest a spelling. It does not repair and accept the supplied misspelling automatically.'),
      choice('The decorator promotes BCP089 from a warning to an error.', 'With a sealed object type, the unexpected regoin property blocks compilation. Correct the field name to region.')
    ],
    correct: 2,
    rule: 'Use @sealed() to make likely property-name mistakes on a Bicep object type fail compilation.',
    source: learn('Sealed Bicep object types', 'azure/azure-resource-manager/bicep/user-defined-data-types')
  },
  {
    id: 'peer-4.1-a', topic: '4.1', person: 'Bea',
    subject: 'Give the travel desk access to Boards',
    comment: 'Stakeholder access is sufficient for these desk agents if we keep the area permissions shown.',
    evidence: `Private Azure DevOps project
Needs   Create and edit bugs, apply the existing tag LateTrain
Area    Can view and edit work items
No repository access or new tag creation needed`,
    agreed: true,
    choices: [
      choice('Stakeholder includes creating new tags throughout a private project.', 'The agents need an existing tag. Creating new tags is outside this private-project access level.'),
      choice('A private project requires Basic for every work item edit.', 'Private project Stakeholders can create and edit work items when granted the relevant permissions.'),
      choice('Stakeholders can edit bugs and apply existing work item tags.', 'The area permissions are present and LateTrain already exists. The requested work fits the access level.')
    ],
    correct: 2,
    rule: 'Match Stakeholder access to both the requested Boards operations and the effective area permissions.',
    source: azureDevOps('Stakeholder capabilities', 'organizations/security/stakeholder-access')
  },
  {
    id: 'peer-4.1-b', topic: '4.1', person: 'Ivo',
    subject: 'Run a long timetable import',
    comment: 'The GitHub App can reuse this installation token until the import ends because the installation remains active.',
    evidence: `08:00 UTC  Installation access token issued
08:45 UTC  Timetable reads working
09:25 UTC  Final issue update planned
The integration uses a fixed token without renewal.`,
    agreed: false,
    choices: [
      choice('The installation keeps every token valid until the app is uninstalled.', 'An installation can stay active while its individual access tokens expire. Plan for a new token during this import.'),
      choice('An installation access token expires after one hour.', 'The 08:00 token expires before the 09:25 operation. Refresh the installation token or use an SDK that handles renewal.'),
      choice('Each successful read restarts a one-hour idle timer.', 'Token expiry is measured from issuance. The 08:45 request does not extend its expiration.')
    ],
    correct: 1,
    rule: 'Plan renewal for long-running GitHub App work that uses one-hour installation access tokens.',
    source: github('GitHub App installation access tokens', 'apps/creating-github-apps/authenticating-with-a-github-app/generating-an-installation-access-token-for-a-github-app')
  },
  {
    id: 'peer-4.2-a', topic: '4.2', person: 'Rina',
    subject: 'Pass a signing secret through workflows',
    comment: 'The signing workflow inherits the credential from the top-level release because both calls are within our organization.',
    evidence: `GitHub reusable workflow chain, Release can access BUILD_KEY
Release → Build    secrets: inherit
Build → Sign       No secrets mapping
Sign declares an optional BUILD_KEY input under workflow_call.secrets.
No environment provides that name.`,
    agreed: false,
    choices: [
      choice('An organization-wide call chain forwards all inherited secrets.', 'The shared organization permits inheritance where requested. It does not automatically forward a secret across each additional call.'),
      choice('Declaring an optional secret retrieves it from the first caller.', 'The declaration describes what Sign can receive. Build must still supply an approved value.'),
      choice('Each workflow call must pass the secrets needed by its direct callee.', 'Build inherits the secret but never forwards it. Pass BUILD_KEY explicitly on the Build to Sign call.')
    ],
    correct: 2,
    rule: 'For nested reusable workflows, forward the minimum needed secrets at each call boundary.',
    source: github('Secrets in nested reusable workflows', 'actions/how-tos/reuse-automations/reuse-workflows')
  },
  {
    id: 'peer-4.2-b', topic: '4.2', person: 'Jan',
    subject: 'Choose the production notification key',
    comment: 'This approved deployment job will use the production environment’s key even though two broader scopes have the same secret name.',
    evidence: `GitHub Actions · job targets production
Secret name     NOTICE_KEY
Organization    Version A, visible to this repo
Repository      Version B
Production      Version C
All versions existed before the run was queued.`,
    agreed: true,
    choices: [
      choice('The organization value wins because it is available first.', 'Availability at a broader scope does not outrank a same-name environment secret for this job.'),
      choice('The repository value overrides both other scopes.', 'Repository scope overrides organization scope. A matching environment secret takes precedence again for its deployment job.'),
      choice('The approved job receives the most specific value, version C.', 'The job references production, so its environment’s NOTICE_KEY overrides the repository and organization values.')
    ],
    correct: 2,
    rule: 'For same-name GitHub secrets, environment scope takes precedence over repository and organization scope.',
    source: github('GitHub Actions secret precedence', 'actions/reference/security/secrets')
  },
  {
    id: 'peer-4.3-a', topic: '4.3', person: 'Mira',
    subject: 'Pause routine package upgrades',
    comment: 'This will pause routine npm version PRs for the winter freeze while leaving separately enabled security updates eligible.',
    evidence: `# GitHub Dependabot configuration
version: 2
updates:
- package-ecosystem: npm
  directory: /
  schedule:
    interval: weekly
  open-pull-requests-limit: 0`,
    agreed: true,
    choices: [
      choice('Security update PRs have a separate limit from version update PRs.', 'Zero disables version update PRs for npm. The independently enabled security updates have their own fixed limit.'),
      choice('The zero limit also suspends all security update PRs.', 'The setting applies to version maintenance. It does not configure the separate security update limit.'),
      choice('The weekly interval overrides the zero limit on schedule days.', 'The schedule sets when Dependabot checks for versions. It cannot authorize version PRs above the configured limit.')
    ],
    correct: 0,
    rule: 'Use open-pull-requests-limit to control routine Dependabot version updates independently of security update PRs.',
    source: github('Dependabot open PR limits', 'code-security/reference/supply-chain-security/dependabot-options-reference#open-pull-requests-limit')
  },
  {
    id: 'peer-4.3-b', topic: '4.3', person: 'Tom',
    subject: 'Enforce dependency review on fares',
    comment: 'The new High vulnerability will block this PR because the repository requires our dependency review check.',
    evidence: `# GitHub dependency review action inputs
with:
  fail-on-severity: high
  warn-only: true

Finding    New High vulnerability
Other required checks passed. No other policy applies.`,
    agreed: false,
    choices: [
      choice('A required check turns every warning into a failure.', 'Branch protection evaluates the resulting check status. A warning can appear in a successful check.'),
      choice('Warn-only reports the vulnerability without failing the action.', 'Warn-only takes precedence over the severity threshold. Disable warning-only behavior for an enforced vulnerability gate.'),
      choice('A High threshold blocks only Critical vulnerabilities.', 'High includes High and more severe findings. This action remains successful because of the separate warning setting.')
    ],
    correct: 1,
    rule: 'A warning-only dependency review reports success, so requiring that check does not enforce its severity threshold.',
    source: { label: 'Dependency review action options', url: 'https://github.com/actions/dependency-review-action' }
  },
  {
    id: 'peer-5.1-a', topic: '5.1', person: 'Lina',
    subject: 'Monitor a new ticket printer VM',
    comment: 'I’ll add the new VM to the existing data collection rule before troubleshooting the dashboard.',
    evidence: `Azure Monitor Agent             Healthy on kiosk-11 and kiosk-12
Rule station-events              Collects required Windows events
Resources associated with rule  kiosk-11
Workspace                        Receives kiosk-11 events only
New VM                           kiosk-12`,
    agreed: true,
    choices: [
      choice('An installed agent automatically inherits every rule in its subscription.', 'Rules can target different resources. The current association list contains only kiosk-11.'),
      choice('The association links the required collection rule to the new VM.', 'The healthy agent still needs its rule association. Add kiosk-12, then verify the expected events reach the workspace.'),
      choice('Each VM must send Windows events to its own workspace.', 'One workspace can consolidate many machines. The missing association explains why the intended rule does not cover kiosk-12.')
    ],
    correct: 1,
    rule: 'Check the data collection rule association as well as agent health when a new VM produces no expected telemetry.',
    source: learn('Azure Monitor data collection rule associations', 'azure/azure-monitor/data-collection/data-collection-rule-associations')
  },
  {
    id: 'peer-5.1-b', topic: '5.1', person: 'Alina',
    subject: 'Interpret availability retries',
    comment: 'These three failed attempts across the two locations satisfy the retry rule for a reported failure.',
    evidence: `Application Insights standard availability test
Retries enabled, normal starting state
Location A    Fail → Fail → Success
Location B    Fail → Success
All other locations succeeded.`,
    agreed: false,
    choices: [
      choice('Each location needs its own three successive failures.', 'A recovered on its third attempt and B on its second. Neither location has three failures in succession.'),
      choice('The test pools failed attempts from every location.', 'Retries are evaluated independently by location. A failure at B cannot extend a streak at A.'),
      choice('The first failed attempt is reported before retries finish.', 'With retries enabled the outcome depends on the consecutive attempts for that location. Both probes recovered.')
    ],
    correct: 0,
    rule: 'For standard availability tests with retries, evaluate the consecutive attempts separately at each location.',
    source: learn('Availability test retries', 'azure/azure-monitor/app/availability')
  },
  {
    id: 'peer-5.2-a', topic: '5.2', person: 'Jan',
    subject: 'Reconcile unique booking IDs',
    comment: 'This KQL result is an exact count of the different booking IDs, so it can resolve a one-booking discrepancy.',
    evidence: `// All IDs are present. Some appear on repeated attempts.
BookingEvents
| summarize Bookings=dcount(BookingId)

Returned 2,415,902`,
    agreed: false,
    choices: [
      choice('Every duplicate attempt is added as a new booking.', 'dcount estimates distinct values. Repeated attempts for the same ID do not each add a separate distinct value.'),
      choice('The distinct-count estimate can deviate from the exact total.', 'At this scale dcount provides an estimate. Use exact deduplication and a count for a one-record reconciliation.'),
      choice('Complete input guarantees the estimate is exact at this scale.', 'Complete telemetry removes one source of error. The aggregation itself still trades accuracy for performance.')
    ],
    correct: 1,
    rule: 'Use an exact distinct-count method for reconciliation and reserve dcount estimates for suitable analytics.',
    source: learn('Kusto dcount accuracy', 'kusto/query/dcount-aggregation-function?view=microsoft-fabric')
  },
  {
    id: 'peer-5.2-b', topic: '5.2', person: 'Bea',
    subject: 'Preserve the route failure denominator',
    comment: 'With one row per request, this shows 5 percent failures for the Summit route and keeps the healthy Lake route in the result.',
    evidence: `Summit   95 successful, 5 failed
Lake      40 successful, 0 failed

Trips
| summarize Failed=countif(Success == false), Total=count() by Route
| extend FailurePct=100.0 * Failed / Total`,
    agreed: true,
    choices: [
      choice('The countif predicate filters both counters to failed requests.', 'The predicate is local to countif. Total still sees every input row in that route’s group.'),
      choice('A route vanishes whenever its countif result is zero.', 'Lake has 40 input rows and forms a group. Its conditional count is zero while its total is 40.'),
      choice('The numerator is conditional and the denominator counts all route rows.', 'Summit produces 5 divided by 100. Lake produces 0 divided by 40 and remains visible because no rows were prefiltered.')
    ],
    correct: 2,
    rule: 'Use countif alongside count to preserve the full denominator and groups with zero matches.',
    source: learn('Kusto countif aggregation', 'kusto/query/countif-aggregation-function?view=microsoft-fabric')
  }
]
