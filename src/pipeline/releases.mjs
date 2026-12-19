import {
  classifierCases, conditions, exercise, expressions, main, outputs, release, scenario, source, variables
} from './examples.mjs'

const stageDocs = source('Stages and dependencies', 'process/stages')
const checks = source('Approvals and checks', 'process/approvals')
const deployments = source('Deployment jobs', 'process/deployment-jobs')

const stages = exercise({
  id: 'stages', topic: '3.4', minutes: 12, level: 'Advanced',
  title: 'Allow one skipped stage',
  brief: 'Coach tests run on main. Feature branches should still get a preview. The current pipeline also publishes when a build fails and the coach tests never start.',
  lesson: 'Stages normally wait for the preceding stage. Name each earlier stage in dependsOn to read its result directly. A custom condition replaces the default success check. A skipped Coach can hide a failed Build, and a skipped parent stage blocks its child jobs.',
  objective: 'Build first. Run Coach only after a successful main build. Start Preview after a successful Build and a successful or skipped Coach. Block failed and canceled builds.',
  hints: [
    'Compare the Coach result on a feature branch with its result after a failed build.',
    'Give Preview direct dependencies on Build and Coach. Read their results separately.',
    'Require Build to be Succeeded. Permit Succeeded or Skipped for Coach. Put this decision on Preview.'
  ],
  rule: 'Exempt only the optional stage. Keep an independent check on every mandatory predecessor.',
  sources: [stageDocs, expressions, conditions]
},
`stages:
- stage: Build
  jobs:
  - job: Compile
    steps:
    - script: npm run build
- stage: Coach
  condition: >-
    and(succeeded(),
        eq(variables['Build.SourceBranch'], 'refs/heads/main'))
  jobs:
  - job: Test
    steps:
    - script: npm run test:coach
- stage: Preview
  dependsOn: [Build, Coach]
  condition: >-
    and(eq(dependencies.Build.result, 'Succeeded'),
        in(dependencies.Coach.result, 'Succeeded', 'Skipped'))
  jobs:
  - job: Publish
    condition: always()
    steps:
    - script: npm run save:preview
`,
[
  ['dependsOn: [Build, Coach]', 'dependsOn: Coach'],
  ["and(eq(dependencies.Build.result, 'Succeeded'),\n        in(dependencies.Coach.result, 'Succeeded', 'Skipped'))",
   "in(dependencies.Coach.result, 'Succeeded', 'Skipped')"]
],
[
  scenario('Build fails', { branch: main, fail: 'Compile' }),
  scenario('Main passes', { branch: main }),
  scenario('Feature preview', { branch: 'refs/heads/feature/seat-map' }),
  scenario('Mainline branch', { branch: 'refs/heads/mainline' }),
  scenario('Nested main', { branch: 'refs/heads/feature/main' }),
  scenario('Tag named main', { branch: 'refs/tags/main' }),
  scenario('Coach test fails', { branch: main, fail: 'Test' }),
  scenario('Feature build fails', { branch: 'refs/heads/feature/seat-map', fail: 'Compile' }),
  scenario('Build canceled', { branch: main, cancel: 'Compile' }),
  scenario('Coach test canceled', { branch: main, cancel: 'Test' })
])

const production = {
  environments: ['booking-preview', 'booking-prod'],
  protectedEnvironment: 'booking-prod'
}

const approval = exercise({
  id: 'approval', topic: '3.4', minutes: 8, level: 'Advanced',
  title: 'Use the protected environment',
  brief: 'Only booking-prod has an approval check. The deployment currently targets booking-preview. Both environments exist, and the Switchyard release tool is already installed on the agents.',
  lesson: 'Resource owners manage checks outside pipeline YAML. An eligible stage waits for the checks on its resources before any job starts. A job condition is too late to avoid requesting an unnecessary review.',
  objective: 'Use booking-prod for Site. Request approval only after successful verification on main. A rejection or expired approval must block deployment. Surface any deployment error.',
  hints: [
    'Compare the two available environments. Which one actually has the protected check?',
    'Place branch eligibility on the whole Release stage, before the environment is requested.',
    'Combine succeeded() with the full main ref. Leave the approval policy in Azure DevOps.'
  ],
  rule: 'Use the protected resource by name. Gate the stage before requesting that resource. Its owner controls the approval.',
  sources: [checks, deployments, variables]
},
`stages:
- stage: Build
  jobs:
  - job: Verify
    steps:
    - script: npm run verify
- stage: Release
  condition: >-
    and(succeeded(),
        eq(variables['Build.SourceBranch'], 'refs/heads/main'))
  jobs:
  - deployment: Site
    environment: booking-prod
    strategy:
      runOnce:
        deploy:
          steps:
          - script: switchyard release booking
`,
[
  ["and(succeeded(),\n        eq(variables['Build.SourceBranch'], 'refs/heads/main'))", 'succeeded()'],
  ['environment: booking-prod', 'environment: booking-preview']
],
[
  scenario('Review rejected', { branch: main, approval: 'rejected', wait: 2 }),
  scenario('Approved after review', { branch: main, approval: 'approved' }),
  scenario('Deployment fails', { branch: main, approval: 'approved', wait: 2, fail: 'Site' }),
  scenario('Approval expires', { branch: main, approval: 'timed out', wait: 10 }),
  scenario('Feature branch', { branch: 'refs/heads/feature/prices', approval: 'approved' }),
  scenario('Mainline branch', { branch: 'refs/heads/mainline', approval: 'approved' }),
  scenario('Nested main', { branch: 'refs/heads/feature/main', approval: 'approved' }),
  scenario('Tag named main', { branch: 'refs/tags/main', approval: 'approved' }),
  scenario('Failed verification', { branch: main, fail: 'Verify', approval: 'approved' }),
  scenario('Verification canceled', { branch: main, cancel: 'Verify', approval: 'approved' }),
  scenario('Manual main release', { branch: main, reason: 'Manual', approval: 'approved', wait: 1 })
], production)

const signal = exercise({
  id: 'signal', topic: '3.4', minutes: 10, level: 'Advanced',
  title: 'Read an output across stages',
  brief: 'The partner feed now has a separate stage. The classifier still writes decision locally and the named vote step exports it, but a yes no longer opens the feed.',
  lesson: 'A stage condition reads dependencies by stage name. Its output key includes the producing job, step and variable. A job reading across stages uses a different context called stageDependencies.',
  objective: 'Keep both stages. Allow Partner only after Evaluate succeeds and the vote exported by Inspect is yes. Keep the eligibility condition on the stage.',
  hints: [
    'Inspect produces the value. Evaluate is the stage that contains it.',
    'The output key in this stage condition needs three parts. The short two-part key worked only inside the original stage.',
    "Use dependencies.Evaluate.outputs['Inspect.vote.promote'] and keep the success check."
  ],
  rule: 'Check the scope of the consumer. A stage-to-stage output key for a regular job includes the job name.',
  sources: [expressions, outputs, stageDocs]
},
`stages:
- stage: Evaluate
  jobs:
  - job: Inspect
    steps:
    - script: npm run classify
    - bash: |
        echo "##vso[task.setvariable variable=promote;isOutput=true]$(decision)"
      name: vote
    - script: npm run verify:bundle
- stage: Partner
  condition: >-
    and(succeeded(),
        eq(dependencies.Evaluate.outputs['Inspect.vote.promote'],
           'yes'))
  jobs:
  - job: Share
    steps:
    - script: npm run publish:partner
`,
[
  ["and(succeeded(),\n        eq(dependencies.Evaluate.outputs['Inspect.vote.promote'],\n           'yes'))",
   "eq(dependencies.Evaluate.outputs['vote.promote'], 'yes')"]
], classifierCases)

const ring = exercise({
  id: 'ring', topic: '3.5', minutes: 12, level: 'Advanced',
  title: 'Hold the public rollout',
  brief: 'Staff try the new seat map first. Two probes check latency and checkout errors. The current pipeline asks to expose all travelers while the probes are still running.',
  lesson: 'A deployment ring limits who gets a change. Health signals decide whether exposure can grow. A nonblocking latency warning is useful for diagnosis, but the public rollout requires a clean observation period.',
  objective: 'Release to staff first. Run both probes together. Keep latency advisory. Request public approval only after a clean Observe stage. Honor the reviewer’s decision and report rollout failures.',
  hints: [
    'Notice the minute when Public asks for approval. Which stage was still running?',
    'Public needs Observe. The default stage order can establish this dependency too.',
    'Check for an exact Succeeded result on Observe. succeeded() would also accept SucceededWithIssues.'
  ],
  rule: 'A pilot rollout buys time to evaluate real signals. Require the observation outcome before asking to expand exposure.',
  sources: [
    { label: 'Progressive exposure and rings', url: 'https://learn.microsoft.com/en-us/devops/deliver/what-is-continuous-delivery' },
    stageDocs, expressions, checks
  ]
},
`stages:
- stage: Pilot
  jobs:
  - deployment: Staff
    environment: booking-preview
    strategy:
      runOnce:
        deploy:
          steps:
          - script: switchyard release staff
- stage: Observe
  jobs:
  - job: Latency
    steps:
    - script: switchyard check latency
      continueOnError: true
  - job: Errors
    steps:
    - script: switchyard check errors
- stage: Public
  dependsOn: Observe
  condition: eq(dependencies.Observe.result, 'Succeeded')
  jobs:
  - deployment: Travelers
    environment: booking-prod
    strategy:
      runOnce:
        deploy:
          steps:
          - script: switchyard release travelers
`,
[
  ['dependsOn: Observe', 'dependsOn: Pilot'],
  ["eq(dependencies.Observe.result, 'Succeeded')", 'succeeded()']
],
[
  scenario('Latency warning', { fail: 'Latency', approval: 'approved' }),
  scenario('Ready for all', { approval: 'approved' }),
  scenario('Public deployment fails', { fail: 'Travelers', approval: 'approved', wait: 3 }),
  scenario('Errors rise', { fail: 'Errors', approval: 'approved' }),
  scenario('Pilot fails', { fail: 'Staff', approval: 'approved' }),
  scenario('Observation canceled', { cancel: 'Latency', approval: 'approved' }),
  scenario('Approval denied', { approval: 'rejected', wait: 2 })
],
{ ...production, timed: true, minutes: { Staff: 1, Latency: 3, Errors: 2, Travelers: 1 } })

const rollback = exercise({
  id: 'rollback', topic: '3.6', minutes: 12, level: 'Advanced',
  title: 'Restore the previous checkout',
  brief: 'The booking preview restores its previous version after a healthy deployment. The release tool is already installed. Its restore command is safe to repeat, including before a traffic switch.',
  lesson: 'A runOnce deployment has separate hooks for deployment, routing and verification. It then selects one outcome hook. Restoring the previous version can protect the user experience while leaving the deployment failure visible.',
  objective: 'Use separate deploy, routeTraffic and postRouteTraffic hooks. Restore only after a failed rollout. Archive evidence only after a healthy rollout. Move the supplied commands between hooks.',
  hints: [
    'Read the final command on a healthy run. Which outcome is wired to restoration?',
    'Move the switch command to routeTraffic and the probe to postRouteTraffic. Each hook has its own steps list.',
    'Put on beside deploy inside runOnce. Nest failure and success under on. Map failure to restore and success to archive.'
  ],
  rule: 'Deploy, switch, then probe. Choose exactly one final branch based on the rollout result. A successful rollback does not turn a failed deployment green.',
  sources: [source('runOnce lifecycle hooks', 'yaml-schema/jobs-deployment-strategy-run-once', 'azure-pipelines'), deployments]
},
`jobs:
- deployment: Web
  environment: booking-preview
  strategy:
    runOnce:
      deploy:
        steps:
        - script: switchyard deploy candidate
      routeTraffic:
        steps:
        - script: switchyard switch candidate
      postRouteTraffic:
        steps:
        - script: switchyard probe checkout
      on:
        failure:
          steps:
          - script: switchyard restore previous
        success:
          steps:
          - script: switchyard archive evidence
`,
[
  ['      routeTraffic:\n        steps:\n', ''],
  ['      postRouteTraffic:\n        steps:\n', ''],
  ['failure:', 'swap:'], ['success:', 'failure:'], ['swap:', 'success:']
],
[
  scenario('Healthy release'),
  scenario('Deployment fails', { fail: 'switchyard deploy candidate' }),
  scenario('Switch fails', { fail: 'switchyard switch candidate' }),
  scenario('Checkout probe fails', { fail: 'switchyard probe checkout' }),
  scenario('Restore fails', { fail: ['switchyard probe checkout', 'switchyard restore previous'] }),
  scenario('Archive fails', { fail: 'switchyard archive evidence' })
], { environments: ['booking-preview'] })

const dispatch = exercise({
  id: 'dispatch', topic: '3.6', minutes: 15, level: 'Advanced',
  title: 'Release the winter timetable',
  brief: 'A release candidate can reach the public booking site from the wrong branch, with a warning or after a manual queue. Reviewers should see only eligible candidates.',
  lesson: 'A release decision combines the source ref, queue reason, exact verification result and a named output. The approval is a separate decision that belongs to the protected resource owner.',
  objective: 'Keep both checks parallel. Require a clean Verify stage, a yes vote and IndividualCI or BatchedCI under releases/. Then request booking-prod approval. Deploy only if approved and preserve deployment failures.',
  hints: [
    'Start with the cases that must never request review. Compare releases/ with releases-old/.',
    'A warning leaves Verify partially successful. Require its exact result and keep the three-part output key.',
    'Combine all eligibility tests on Release. Reference booking-prod on Site so the environment owner still has the last word.'
  ],
  rule: 'Validate every eligibility rule before requesting approval. A valid approval cannot repair a missing eligibility check.',
  sources: [stageDocs, variables, expressions, checks]
},
`stages:
- stage: Verify
  jobs:
  - job: Contracts
    steps:
    - script: npm run test:contract
  - job: Inspect
    steps:
    - script: npm run classify
    - bash: |
        echo "##vso[task.setvariable variable=ready;isOutput=true]$(decision)"
      name: vote
    - script: npm run verify:bundle
      continueOnError: true
- stage: Release
  condition: >-
    and(eq(dependencies.Verify.result, 'Succeeded'),
        startsWith(variables['Build.SourceBranch'],
                   'refs/heads/releases/'),
        in(variables['Build.Reason'], 'IndividualCI', 'BatchedCI'),
        eq(dependencies.Verify.outputs['Inspect.vote.ready'], 'yes'))
  jobs:
  - deployment: Site
    environment: booking-prod
    strategy:
      runOnce:
        deploy:
          steps:
          - script: switchyard release booking
`,
[
  ["and(eq(dependencies.Verify.result, 'Succeeded'),\n        startsWith", 'and(startsWith'],
  ["'refs/heads/releases/'", "'refs/heads/releases'"],
  ["        in(variables['Build.Reason'], 'IndividualCI', 'BatchedCI'),\n", ''],
  ['environment: booking-prod', 'environment: booking-preview']
],
[
  scenario('Advisory warning', { fail: 'npm run verify:bundle' }),
  scenario('Release push'),
  scenario('Deployment fails', { fail: 'Site', wait: 5 }),
  scenario('Release batch', { branch: 'refs/heads/releases/spring', reason: 'BatchedCI' }),
  scenario('Manual release', { reason: 'Manual' }),
  scenario('Scheduled release', { reason: 'Schedule' }),
  scenario('Build completion', { reason: 'BuildCompletion' }),
  scenario('Upstream pipeline', { reason: 'ResourceTrigger' }),
  scenario('Main push', { branch: main }),
  scenario('Similar prefix', { branch: 'refs/heads/releases-old/winter' }),
  scenario('Tag', { branch: 'refs/tags/releases/winter' }),
  scenario('Pull request', { reason: 'PullRequest', branch: 'refs/pull/59/merge' }),
  scenario('Withheld bundle', { decision: 'no' }),
  scenario('Pending review', { decision: 'pending', reason: 'BatchedCI' }),
  scenario('Contracts fail', { fail: 'Contracts' }),
  scenario('Canceled inspection', { cancel: 'npm run verify:bundle' }),
  scenario('Approval denied', { approval: 'rejected' }),
  scenario('Review expires', { approval: 'timed out', wait: 10 })
].map(item => ({ branch: release, reason: 'IndividualCI', decision: 'yes', approval: 'approved', ...item })),
{ ...production, timed: true })

export const releases = [stages, approval, signal, ring, rollback, dispatch]
