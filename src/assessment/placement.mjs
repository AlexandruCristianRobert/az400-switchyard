import { azureDevOps, choice, github, learn } from './fields.mjs'

export const placement = [
  {
    id: 'p01', form: 'placement', topic: '3.4',
    skill: 'Resolve Azure variable timing',
    exhibit: `variables:
  track: blue
steps:
- bash: echo "##vso[task.setvariable variable=track]green"
- bash: echo "\${{ variables.track }} / $(track)"`,
    prompt: 'A release engineer audits a change to an Azure Pipelines variable. What does the second step print?',
    options: [
      choice('green / green', 'The second task gets the changed value through its macro. The template expression was already expanded when the plan was built.'),
      choice('blue / green', 'Template expansion captured blue before the agent ran. The macro resolves again before the second step and sees green.'),
      choice('green / blue', 'This reverses the order of evaluation. Double braces bind first and the macro is read just before its task.'),
      choice('blue / blue', 'The logging command updates the variable for later steps in this job. A named output is unnecessary for this handoff.')
    ],
    correct: [1],
    rule: 'Resolve template expressions while compiling the plan and macros before each task runs.',
    source: azureDevOps('Azure Pipelines variable syntax', 'pipelines/process/variables')
  },
  {
    id: 'p02', form: 'placement', topic: '1.2',
    skill: 'Query historical workflow states',
    exhibit: `Azure Boards · bug histories
104  New → Active → Resolved → Active
105  New → Active
106  New → Active → Resolved
107  New → Active → Closed → Active`,
    prompt: 'Support wants currently active bugs that have passed through Resolved at least once. Which pair of query clauses returns exactly that cohort?',
    options: [
      choice('State Was Ever Active AND State = Resolved', 'That query selects 106, which is currently resolved. The dashboard needs bugs that are active now.'),
      choice('State = Active AND State <> Resolved', 'Both clauses test the current value. They include 105, which has never been resolved.'),
      choice('State = Active AND State Was Ever Closed', 'This selects 107. A past closure does not establish a visit to Resolved in the supplied workflow.'),
      choice('State Was Ever Resolved AND State = Active', 'Bug 104 satisfies both checks. Was Ever finds the prior resolution and equality limits the results to bugs active now.')
    ],
    correct: [3],
    rule: 'Use Was Ever to test a historical string value and equality to check the present state.',
    source: azureDevOps('Azure Boards query operators', 'boards/queries/query-operators-variables')
  },
  {
    id: 'p03', form: 'placement', topic: '2.1',
    skill: 'Separate push and review duties',
    exhibit: `Azure Repos · main
Minimum reviewers                 2
Requester approval counts         No
Latest pusher may approve         Yes

Mai opened the PR.
Ravi pushed its final commit.
Ravi and Sam approved after the push.`,
    prompt: 'The PR can merge. Audit forbids counting votes from either the author or the latest pusher. Keep the two-reviewer minimum. Which single policy adjustment closes the gap for future PRs?',
    options: [
      choice('Reset approval votes after each new push', 'Both votes arrived after the last push. Resetting earlier votes would leave this pair eligible.'),
      choice('Require approval on the most recent iteration', 'Both approvals already concern the latest code. The policy must distinguish who submitted that code.'),
      choice('Exclude the latest pusher’s approval vote', 'Ravi supplied the latest change. Excluding that vote leaves Sam as the sole eligible reviewer until another person approves.'),
      choice('Require three approvals on every pull request', 'This forces a third approval even when the opener also pushed the last change. The latest pusher still has a counted vote.')
    ],
    correct: [2],
    rule: 'A requester and the last person to push can differ. Azure Repos has separate controls for counting their votes.',
    source: azureDevOps('Azure Repos minimum reviewer policies', 'repos/git/branch-policies')
  },
  {
    id: 'p04', form: 'placement', topic: '3.2',
    skill: 'Set matrix failure policy',
    exhibit: `# GitHub Actions
jobs:
  verify:
    runs-on: ubuntu-latest
    strategy:
      matrix:
        include:
          - {suite: core, preview: false}
          - {suite: export, preview: false}
          - {suite: beta, preview: true}
    steps:
      - uses: actions/checkout@v6
      - run: ./verify "\${{ matrix.suite }}"`,
    prompt: 'All three suites must finish even if core fails. A core or export failure must fail the workflow, but a beta failure alone must leave it successful. Which two settings implement that policy?',
    options: [
      choice('Set strategy.fail-fast to false.', 'This lets queued and running matrix jobs continue after a required suite fails, preserving the other suite results.'),
      choice('Set strategy.max-parallel to 1.', 'Serial execution can still cancel queued jobs after a failure. It also delays feedback.'),
      choice('Set job-level continue-on-error to true.', 'An unconditional exception also excuses core and export failures. Both suites must still block a successful result.'),
      choice('Set job-level continue-on-error to ${{ matrix.preview }}.', 'Only the beta row has preview set to true. A failure there can be tolerated while the two supported suites remain mandatory.'),
      choice('Set job-level continue-on-error to ${{ !matrix.preview }}.', 'The negation would excuse failures in core and export and make beta a required suite.')
    ],
    correct: [0, 3],
    rule: 'In a GitHub matrix, fail-fast controls sibling cancellation. Job-level continue-on-error controls which failures the workflow tolerates.',
    source: github('Handling failures in a matrix', 'actions/how-tos/write-workflows/choose-what-workflows-do/run-job-variations')
  },
  {
    id: 'p05', form: 'placement', topic: '3.4',
    skill: 'Evaluate pipeline completion filters',
    exhibit: `trigger: none
resources:
  pipelines:
  - pipeline: core
    source: Core-CI
    tags: [Nightly]
    trigger:
      branches:
        include: [refs/heads/main]
      tags: [Signed, Tested]`,
    prompt: 'Four Core-CI runs finish successfully in the same Azure DevOps project. Which run automatically starts the consuming pipeline?',
    options: [
      choice('main with Signed and Tested', 'The branch matches and both completion tags are present. Nightly belongs to resource selection for manual or scheduled runs.'),
      choice('main with Nightly and Signed', 'The trigger still needs Tested. A resource-level tag cannot substitute for a missing trigger tag.'),
      choice('release/v2 with Nightly, Signed and Tested', 'All tags are present, but completion filters also require the source run to come from main.'),
      choice('No run because the root trigger is disabled', 'The root trigger controls push-based CI. The resource has a separate completion trigger.')
    ],
    correct: [0],
    rule: 'Read the indentation. A completion trigger combines its branch filter with every tag under that trigger.',
    source: azureDevOps('Pipeline completion triggers', 'pipelines/process/pipeline-triggers')
  },
  {
    id: 'p06', form: 'placement', topic: '3.5',
    skill: 'Validate slot traffic exposure',
    exhibit: `App Service · production hostname
Staging traffic allocation      10%
Test duration                   8 minutes
Requests from one browser       120
Requests served by staging      120
Cookie on requests 2–120        x-ms-routing-name=staging`,
    prompt: 'The release team suspects a routing error. Which follow-up would best test the configured percentage without changing the live allocation?',
    options: [
      choice('Send 1,000 more requests using the same cookie jar.', 'The staging cookie keeps this client pinned during the observation window. Additional requests repeat the same assignment.'),
      choice('Alternate between the staging and production hostnames.', 'Direct calls to staging choose that slot explicitly. They do not measure automatic allocation at the production URL.'),
      choice('Compare first requests from many fresh sessions.', 'The cookie shows a pinned session. Fresh sessions provide independent opportunities for App Service to route a client to staging.'),
      choice('Add ?x-ms-routing-name=self to each probe URL.', 'The self value explicitly selects production. Forced routing cannot measure the automatic split.')
    ],
    correct: [2],
    rule: 'App Service can pin a client to a slot. Test automatic traffic allocation across fresh sessions.',
    source: learn('App Service slot routing', 'azure/app-service/deploy-staging-slots')
  },
  {
    id: 'p07', form: 'placement', topic: '3.6',
    skill: 'Prepare a deployment hook',
    exhibit: `# Azure Pipelines deployment job
strategy:
  runOnce:
    preDeploy:
      steps:
      - bash: ./ops/inspect "$(Pipeline.Workspace)/site"
    deploy:
      steps:
      - bash: echo "Start release"`,
    prompt: 'The preflight hook runs on a fresh agent. The executable ops/inspect lives in the repository and an earlier stage published the site artifact. Which two changes supply both inputs in time for preflight?',
    options: [
      choice('Add download: none in preDeploy.', 'That directive suppresses artifact retrieval. The command needs a local copy of the site artifact.'),
      choice('Add checkout: self in preDeploy.', 'Deployment jobs omit the implicit repository checkout. Fetching self makes the tracked inspection tool available.'),
      choice('Add checkout: self in deploy.', 'The inspection occurs earlier. A checkout during deploy cannot supply the tool to preDeploy.'),
      choice('Publish the site directory from preDeploy.', 'Publishing sends local files to the service. This clean agent needs the reverse transfer before inspection.'),
      choice('In preDeploy, use download: current for site.', 'Automatic artifact download is injected into deploy. The earlier preDeploy hook must retrieve site for itself.')
    ],
    correct: [1, 4],
    rule: 'For a deployment job, request the repository explicitly. Automatic artifact download belongs to the deploy hook.',
    source: azureDevOps('Deployment job lifecycle hooks', 'pipelines/process/deployment-jobs')
  },
  {
    id: 'p08', form: 'placement', topic: '4.2',
    skill: 'Trace secret rotation timing',
    exhibit: `GitHub Actions · release job targets production
09:00  Run queued
09:01  Job waits for environment approval
09:10  Repository secret PKG_KEY rotates from R1 to R2
09:12  Environment secret DEPLOY_KEY rotates from E1 to E2
09:20  Approval granted
09:21  Job starts`,
    prompt: 'The two names are distinct and the rotations have propagated. Without logging any values, which credential versions should the operator expect the job to receive?',
    options: [
      choice('R2 and E2', 'The environment value is read at job start. The repository value was fixed when this run entered the queue.'),
      choice('R1 and E1', 'A waiting job has not started reading its environment secrets. The change to E2 happens before that point.'),
      choice('R2 and E1', 'This reverses the two read boundaries. The repository value binds earlier than the protected environment value.'),
      choice('R1 and E2', 'Queue time captures R1. The environment is read when the approved job starts, after DEPLOY_KEY has changed.')
    ],
    correct: [3],
    rule: 'GitHub reads repository secrets when a run is queued and environment secrets when the referencing job starts.',
    source: github('When GitHub Actions reads secrets', 'actions/reference/security/secrets')
  },
  {
    id: 'p09', form: 'placement', topic: '4.3',
    skill: 'Route Dependabot updates',
    exhibit: `# .github/dependabot.yml
version: 2
updates:
  - package-ecosystem: npm
    directory: /
    target-branch: integration
    schedule:
      interval: weekly`,
    prompt: 'The default branch is main. Security updates are enabled. Dependabot opens a scheduled version PR and a separate security fix for a vulnerable package on main. Which base branches should the two PRs use, in that order?',
    options: [
      choice('integration, then main', 'The configured target redirects scheduled version maintenance. Dependabot security updates still target the default branch.'),
      choice('main, then integration', 'The custom branch applies to the scheduled version update. This answer applies it to the security fix instead.'),
      choice('integration, then integration', 'The ecosystem entry changes the branch for version updates. Security fixes continue to follow the default branch.'),
      choice('main, then main', 'This overlooks the explicit target-branch for routine version updates. The default still governs the security update.')
    ],
    correct: [0],
    rule: 'A Dependabot target-branch redirects version updates. Security updates remain tied to the default branch.',
    source: github('Dependabot target-branch behavior', 'code-security/reference/supply-chain-security/dependabot-options-reference#target-branch')
  },
  {
    id: 'p10', form: 'placement', topic: '5.2',
    skill: 'Keep columns from the newest event',
    exhibit: `AppRequests
| where TimeGenerated >= ago(30m)
| where Name == "GET /ready"

Example rows
TimeGenerated  AppRoleName  ResultCode
14:03:00       search       503
14:05:00       search       200
14:06:00       payment      204`,
    prompt: 'Each service emits readiness checks at distinct timestamps. Which KQL line returns the timestamp and actual result code of the most recent check for each service?',
    options: [
      choice('| summarize max(TimeGenerated), take_any(ResultCode) by AppRoleName', 'The arbitrary result code can come from an older check. Search could show 503 next to the later timestamp.'),
      choice('| summarize arg_max(TimeGenerated, ResultCode) by AppRoleName', 'Each role is a separate group. arg_max selects its newest row and keeps the result from that same check.'),
      choice('| summarize arg_max(TimeGenerated, ResultCode) by AppRoleName, ResultCode', 'Grouping by result creates a separate latest row for each code. Search would appear twice in the example.'),
      choice('| top 1 by TimeGenerated desc', 'This chooses the newest row across the entire table. Only payment survives in the sample.')
    ],
    correct: [1],
    rule: 'Use arg_max with a time column to preserve fields from the latest row in each KQL group.',
    source: learn('Kusto arg_max aggregation', 'kusto/query/arg-max-aggregation-function?view=microsoft-fabric')
  }
]
