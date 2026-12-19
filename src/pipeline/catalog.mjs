import {
  classifierCases, conditions, exercise, expressions, jobs, logging, main, outputs, release, scenario, source, variables
} from './examples.mjs'
import { releases } from './releases.mjs'

const reports = source('PublishTestResults@2 inputs', 'tasks/reference/publish-test-results-v2', 'azure-pipelines')

const join = exercise({
  id: 'join', topic: '3.4', minutes: 6, level: 'Foundation',
  title: 'Wait for both checks',
  brief: 'A discount ticket passed the fare rules but failed to print. The booking team had already packaged the change.',
  lesson: 'Jobs in one stage can start together. With two free agents, a three-minute check and a five-minute check finish in five minutes. Steps within one job run in order.',
  objective: 'Start Fares and Tickets together. Start Package as soon as both succeed. Skip it if either fails or the run is canceled. Keep packaging errors visible.',
  hints: [
    'Find the minute when Package starts. Is Tickets still running?',
    'Edit dependsOn on the job that consumes both checks. A list can be written as [First, Second].',
    'Keep the two tests independent. The default condition on Package already checks for success.'
  ],
  rule: 'A job waits for the jobs named in dependsOn. Listing jobs in the file does not create that wait.',
  sources: [jobs, conditions]
},
`jobs:
- job: Fares
  steps:
  - script: npm run test:fares
- job: Tickets
  steps:
  - script: npm run test:tickets
- job: Package
  dependsOn: [Fares, Tickets]
  steps:
  - script: npm run package
`,
[['[Fares, Tickets]', 'Fares']],
[
  scenario('Tickets finishes last'),
  scenario('Fares finishes last', { minutes: { Fares: 6, Tickets: 2 } }),
  scenario('Printer test fails', { fail: 'Tickets' }),
  scenario('Fare test fails', { fail: 'Fares' }),
  scenario('Canceled in Tickets', { minutes: { Tickets: 7 }, cancel: 'Tickets' }),
  scenario('Package fails', { fail: 'Package' })
],
{ minutes: { Fares: 3, Tickets: 5, Package: 2 }, timed: true })

const results = exercise({
  id: 'results', topic: '3.2', minutes: 8, level: 'Foundation',
  title: 'Keep the failed test report',
  brief: 'The reservations suite writes JUnit XML under reports/. A failed command hides its own report. Some runner versions even exit successfully after an assertion fails.',
  lesson: 'A task has two decisions. Its condition controls whether it starts. Its inputs control what makes it fail. A later successful step cannot erase an earlier failure.',
  objective: 'Publish after a pass or failure, skip on cancellation and fail Validate when the XML records a failure or the file is missing.',
  hints: [
    'Inspect the second step after the runner exits with an error. Did the publisher ever start?',
    'Compare succeededOrFailed() with always() on the canceled run.',
    'The two inputs beginning with failTask default to false. Look for a failed assertion paired with exit code zero.'
  ],
  rule: 'Choose when to collect evidence separately from which evidence should fail the build.',
  sources: [reports, conditions]
},
`jobs:
- job: Validate
  steps:
  - script: npm run test:reservations
  - task: PublishTestResults@2
    condition: succeededOrFailed()
    inputs:
      testResultsFormat: JUnit
      testResultsFiles: 'reports/*.xml'
      failTaskOnFailedTests: true
      failTaskOnMissingResultsFile: true
`,
[
  ['succeededOrFailed()', 'succeeded()'],
  ['failTaskOnFailedTests: true', 'failTaskOnFailedTests: false'],
  ['failTaskOnMissingResultsFile: true', 'failTaskOnMissingResultsFile: false']
],
[
  scenario('Failed test command', { fail: 'npm run test:reservations', report: 'failed' }),
  scenario('Clean report', { report: 'passed' }),
  scenario('Failure in XML only', { report: 'failed' }),
  scenario('Missing report', { report: 'missing' }),
  scenario('Canceled before write', { cancel: 'npm run test:reservations', report: 'missing' }),
  scenario('Runner error after write', { fail: 'npm run test:reservations', report: 'passed' })
])

const branchTest = `or(eq(variables['Build.SourceBranch'], 'refs/heads/main'),
       startsWith(variables['Build.SourceBranch'],
                  'refs/heads/releases/'))`
const guard = exercise({
  id: 'guard', topic: '3.4', minutes: 7, level: 'Foundation',
  title: 'Guard the preview feed',
  brief: 'The winter timetable preview reached the booking desk after verification failed. The branch filter matched exactly as written.',
  lesson: 'Build.SourceBranch holds a full ref. A name such as main can be the last segment of a feature branch or a tag. A custom job condition replaces the default success check.',
  objective: 'Run Verify every time. Publish only after success, on main or under releases/. A canceled run must never publish.',
  hints: [
    'Compare two main runs with different verification results. Which input is the condition ignoring?',
    'Keep the slash after releases. A prefix ending in releases also accepts releases-old.',
    'Place both permitted refs inside or(). Require that result and succeeded() together.'
  ],
  rule: 'When adding a branch rule, preserve the success requirement explicitly. Test the failure path on every allowed branch.',
  sources: [conditions, variables]
},
`jobs:
- job: Verify
  steps:
  - script: npm run verify
- job: Publish
  dependsOn: Verify
  condition: >-
    and(succeeded(),
    ${branchTest})
  steps:
  - script: npm run publish:preview
`,
[[`and(succeeded(),\n    ${branchTest})`, branchTest]],
[
  scenario('Main fails', { branch: main, fail: 'Verify' }),
  scenario('Main passes', { branch: main }),
  scenario('Release passes', { branch: release }),
  scenario('Release fails', { branch: release, fail: 'Verify' }),
  scenario('Canceled on main', { branch: main, cancel: 'Verify' }),
  scenario('Another release', { branch: 'refs/heads/releases/spring', reason: 'Manual' }),
  scenario('Similar prefix', { branch: 'refs/heads/releases-old/winter' }),
  scenario('Release text inside feature', { branch: 'refs/heads/feature/releases/spring' }),
  scenario('Nested main', { branch: 'refs/heads/feature/main' }),
  scenario('Tag named main', { branch: 'refs/tags/main' }),
  scenario('Pull request', { branch: 'refs/pull/42/merge', reason: 'PullRequest' }),
  scenario('Longer branch name', { branch: 'refs/heads/mainline' })
])

const ciTest = "in(variables['Build.Reason'], 'IndividualCI', 'BatchedCI')"
const strict = exercise({
  id: 'strict', topic: '3.4', minutes: 8, level: 'Applied',
  title: 'Require a clean CI run',
  brief: 'A style check may report a warning without blocking the rest of the build. The ticket API team will promote only clean builds triggered by continuous integration.',
  lesson: 'With continueOnError enabled, a failed advisory step can leave a job SucceededWithIssues. The succeeded() function accepts this result. A comparison with the exact dependency result can distinguish it.',
  objective: 'Keep lint advisory. Promote only after a fully successful Check triggered by IndividualCI or BatchedCI. Exclude manual, scheduled and pull request runs.',
  hints: [
    'Read the job result for a lint warning. Compare it with the result for a failed payment test.',
    'Use dependencies.Check.result to distinguish clean success from partial success.',
    'Combine the exact result comparison and the two permitted Build.Reason values with and().'
  ],
  rule: 'Use the exact result when warnings matter. Use Build.Reason for how a run started.',
  sources: [expressions, variables, conditions]
},
`jobs:
- job: Check
  steps:
  - script: npm run test:payments
  - script: npm run lint
    continueOnError: true
- job: Promote
  dependsOn: Check
  condition: >-
    and(eq(dependencies.Check.result, 'Succeeded'),
        ${ciTest})
  steps:
  - script: npm run promote:api
`,
[["eq(dependencies.Check.result, 'Succeeded')", 'succeeded()'], [ciTest, "ne(variables['Build.Reason'], 'PullRequest')"]],
[
  scenario('Advisory warning', { reason: 'IndividualCI', fail: 'npm run lint' }),
  scenario('One push', { reason: 'IndividualCI' }),
  scenario('Grouped pushes', { reason: 'BatchedCI' }),
  scenario('Batch with warning', { reason: 'BatchedCI', fail: 'npm run lint' }),
  scenario('Payment test fails', { reason: 'BatchedCI', fail: 'npm run test:payments' }),
  scenario('Canceled test', { reason: 'IndividualCI', cancel: 'npm run test:payments' }),
  scenario('Manual queue', { reason: 'Manual' }),
  scenario('Nightly schedule', { reason: 'Schedule' }),
  scenario('Pull request policy', { reason: 'PullRequest', branch: 'refs/pull/110/merge' }),
  scenario('Build completion', { reason: 'BuildCompletion' }),
  scenario('Upstream pipeline', { reason: 'ResourceTrigger' })
])

const cleanup = exercise({
  id: 'cleanup', topic: '3.2', minutes: 8, level: 'Applied',
  title: 'Clean up after cancellation',
  brief: 'A receipt test rents a temporary workspace. Support needs diagnostics only on failure. The rental must be released even if someone cancels the test.',
  lesson: 'Step status is cumulative within a job. A successful diagnostic step leaves the original failure visible. Here the agent stays online and the cancellation grace period is long enough for cleanup.',
  objective: 'Run capture only after an actual test failure. Run purge after success, failure and cancellation. Preserve the test outcome.',
  hints: [
    'A cancellation and a failed assertion are different outcomes. Which one should generate evidence?',
    'Compare failed() with not(succeeded()) on the canceled test.',
    'always() includes cancellation. A skipped parent job would still prevent all its child steps.'
  ],
  rule: 'Choose failed() for failure handling. Choose always() for cleanup that should still be attempted during cancellation.',
  sources: [conditions, expressions, jobs]
},
`jobs:
- job: Receipt
  steps:
  - script: npm run test:receipt
  - script: npm run capture
    condition: failed()
  - script: npm run purge
    condition: always()
`,
[['failed()', 'not(succeeded())'], ['always()', 'succeededOrFailed()']],
[
  scenario('Canceled test', { cancel: 'npm run test:receipt' }),
  scenario('Receipt mismatch', { fail: 'npm run test:receipt' }),
  scenario('Clean receipt'),
  scenario('Diagnostics also fail', { fail: ['npm run test:receipt', 'npm run capture'] })
])

const booking = 'src/booking/checkout.ts'
const guide = 'src/booking/docs/fares.md'
const trigger = exercise({
  id: 'trigger', topic: '3.3', minutes: 10, level: 'Applied',
  title: 'Queue only booking changes',
  brief: 'A shared Azure Repos repository rebuilds booking for every push. The team wants faster feedback without losing pull request validation.',
  lesson: 'A CI trigger decides whether a push queues a run. At least one changed file must survive the path filters on an included branch. In this project implied CI is enabled. A separate Azure Repos policy queues pull request validation.',
  objective: 'Queue pushes on main and releases/* when src/booking/ changes. Exclude its docs/ subtree. A mixed change still counts. Keep manual and policy runs.',
  hints: [
    'Use trigger at the top level. A false job condition still leaves a queued pipeline.',
    'Branch names here are short, unlike Build.SourceBranch. Keep the slash before the wildcard.',
    'Limit paths.include to the booking tree and paths.exclude to the docs tree inside it. Use ** for nested files.'
  ],
  rule: 'Branch and path filters work together. Excluding one changed file does not veto another matching file in the same push.',
  sources: [
    source('Azure Repos Git triggers', 'repos/azure-repos-git'),
    source('Trigger YAML reference', 'yaml-schema/trigger', 'azure-pipelines')
  ]
},
`trigger:
  branches:
    include: [main, 'releases/*']
  paths:
    include: ['src/booking/**']
    exclude: ['src/booking/docs/**']
jobs:
- job: Booking
  steps:
  - script: npm run test:booking
`,
[
  ["[main, 'releases/*']", "['*']"],
  ["['src/booking/**']", "['src/**']"],
  ["['src/booking/docs/**']", "['docs/**']"]
],
[
  scenario('Docs only', { branch: main, files: [guide] }),
  scenario('Main booking change', { branch: main, files: [booking] }),
  scenario('Mainline push', { branch: 'refs/heads/mainline', files: [booking] }),
  scenario('Release change', { branch: release, files: [booking] }),
  scenario('Docs and code', { branch: 'refs/heads/releases/spring', files: [guide, 'src/booking/colors.css'] }),
  scenario('Booking readme', { branch: main, files: ['src/booking/README.md'] }),
  scenario('Other project', { branch: main, files: ['src/maps/map.ts'] }),
  scenario('Case mismatch', { branch: main, files: ['src/Booking/checkout.ts'] }),
  scenario('Feature push', { branch: 'refs/heads/feature/checkout', files: [booking] }),
  scenario('Similar branch name', { branch: 'refs/heads/releases-old/winter', files: [booking] }),
  scenario('Nested code', { branch: main, files: ['src/booking/api/v2/price.ts'] }),
  scenario('Nested docs', { branch: release, files: ['src/booking/docs/es/tarifas.md'] }),
  scenario('Docs image', { branch: main, files: ['src/booking/docs/seat-map.svg'] }),
  scenario('Sibling folder', { branch: main, files: ['src/booking-old/fare.ts'] }),
  scenario('Manual queue', { branch: 'refs/heads/feature/map', reason: 'Manual', files: [] }),
  scenario('Pull request policy', { branch: 'refs/pull/42/merge', reason: 'PullRequest', files: [guide] })
])

const parallel = exercise({
  id: 'parallel', topic: '3.8', minutes: 8, level: 'Applied',
  title: 'Save three build minutes',
  brief: 'The seat map takes 11 minutes to bundle. The Compile script publishes its build and each test script fetches it on its own agent. Neither suite consumes the other’s output.',
  lesson: 'Scheduling needs both an eligible agent and an available parallel job in the organization. With room for two tests, the longer suite determines when packaging can begin.',
  objective: 'Finish in 8 minutes with two agents and two parallel jobs. Keep both tests after Compile and before Bundle. Do not mask failures. Expect 11 minutes with one slot.',
  hints: [
    'Find the first unnecessary wait in the two-agent trace.',
    'Give the two tests the same prerequisite. Which job needs both outcomes?',
    'The fastest valid route takes 2 + max(3, 5) + 1 minutes. A one-slot queue still serializes the suites.'
  ],
  rule: 'Remove unnecessary dependencies first. Extra parallel jobs help only when the graph and agent pool both allow overlap.',
  sources: [jobs, source('Concurrent jobs', 'licensing/concurrent-jobs'), source('How runs request agents', 'process/runs')]
},
`jobs:
- job: Compile
  steps:
  - script: npm run compile
- job: Unit
  dependsOn: Compile
  steps:
  - script: npm run test:unit
- job: Contract
  dependsOn: Compile
  steps:
  - script: npm run test:contract
- job: Bundle
  dependsOn: [Unit, Contract]
  steps:
  - script: npm run bundle
`,
[
  ['job: Contract\n  dependsOn: Compile', 'job: Contract\n  dependsOn: Unit'],
  ['[Unit, Contract]', 'Contract']
],
[
  scenario('Two free agents'),
  scenario('One eligible agent', { agents: 1 }),
  scenario('One parallel job', { parallel: 1 }),
  scenario('Slow unit tests', { minutes: { Unit: 6, Contract: 2 } }),
  scenario('Compile fails', { fail: 'Compile' }),
  scenario('Unit test fails', { fail: 'Unit' }),
  scenario('Contract test fails', { fail: 'Contract' }),
  scenario('Bundle fails', { fail: 'Bundle' })
],
{ timed: true, minutes: { Compile: 2, Unit: 3, Contract: 5, Bundle: 1 } })

const output = exercise({
  id: 'output', topic: '3.4', minutes: 10, level: 'Applied',
  title: 'Send a decision to another job',
  brief: 'A classifier sets the local variable decision to yes, no or pending. The next step copies it. The partner feed cannot see the value, and integrity checks sometimes fail after the copy.',
  lesson: 'A named step can export a variable with isOutput=true. In the same stage, a dependent job reads the output using the producer job, step and variable names. An emitted value can outlive a later failure.',
  objective: 'Publish the classifier value as an output. Run Share only when Inspect succeeds and the output is yes. Keep all other decisions private.',
  hints: [
    'Inspect a positive decision. Did the logging command make it available outside its own job?',
    'The command uses $(decision) after the classifier runs. Keep that macro and change the export flag.',
    "Read dependencies.Inspect.outputs['signal.ready'] and retain succeeded() to guard against a later failure."
  ],
  rule: 'Name the producing step, mark the variable as an output and connect the consumer with dependsOn. Check both the output and the producer result.',
  sources: [conditions, outputs, logging]
},
`jobs:
- job: Inspect
  steps:
  - script: npm run classify
  - bash: |
      echo "##vso[task.setvariable variable=ready;isOutput=true]$(decision)"
    name: signal
  - script: npm run verify:bundle
- job: Share
  dependsOn: Inspect
  condition: >-
    and(succeeded(),
        eq(dependencies.Inspect.outputs['signal.ready'], 'yes'))
  steps:
  - script: npm run publish:partner
`,
[
  ['isOutput=true', 'isOutput=false'],
  ["and(succeeded(),\n        eq(dependencies.Inspect.outputs['signal.ready'], 'yes'))", "eq(dependencies.Inspect.outputs['signal.ready'], 'yes')"]
],
classifierCases)

const parameter = exercise({
  id: 'parameter', topic: '3.4', minutes: 10, level: 'Applied',
  title: 'Omit an optional test suite',
  brief: 'The seat-selection team wants the coach tests present only on request. The current pipeline still lists the disabled step as skipped and can run it after a failed build.',
  lesson: 'Queue-time parameters are typed. Template expansion happens before jobs run. Conditional insertion selects the steps in the plan. A runtime condition controls a step that is already in that plan.',
  objective: 'Default includeCoach to false. Insert the coach tests only when opted in. Run them after a successful build, and save the preview only if all selected steps passed.',
  hints: [
    'Compare the number of steps with the parameter off. The compiled plan should contain just the build and save steps.',
    'Move the Boolean test to a list item beginning with ${{ if … }} and put the optional step in the nested list.',
    'Keep save:preview outside the conditional list. The default step condition already checks earlier results.'
  ],
  rule: 'Use template insertion to choose what exists. Use a step condition to decide what may run.',
  sources: [source('Runtime parameters', 'process/runtime-parameters'), source('Conditional insertion', 'process/template-expressions'), conditions]
},
`parameters:
- name: includeCoach
  type: boolean
  default: false
jobs:
- job: Preview
  steps:
  - script: npm run build
  - \${{ if eq(parameters.includeCoach, true) }}:
    - script: npm run test:coach
  - script: npm run save:preview
`,
[
  ['  - ${{ if eq(parameters.includeCoach, true) }}:\n    - script: npm run test:coach',
   '  - script: npm run test:coach\n    condition: ${{ eq(parameters.includeCoach, true) }}']
],
[
  scenario('Default queue', { parameter: null }),
  scenario('Explicitly disabled', { parameter: false }),
  scenario('Opted in', { parameter: true }),
  scenario('Build fails', { parameter: true, fail: 'npm run build' }),
  scenario('Coach tests fail', { parameter: true, fail: 'npm run test:coach' }),
  scenario('Base preview fails', { parameter: false, fail: 'npm run build' })
])

const artifact = exercise({
  id: 'artifact', topic: '3.1', minutes: 10, level: 'Applied',
  title: 'Test the exact build',
  brief: 'The booking website builds into dist/. A second job runs on a fresh agent. Its verifier looks for the named package in the pipeline workspace.',
  lesson: 'A dependency orders two jobs. A pipeline artifact carries their files. Build.BuildId identifies this run, and the download shortcut can select a named artifact from the current run.',
  objective: 'Publish dist as booking- followed by the current build ID. Have Verify wait for Build and download that exact named artifact for every run. Keep the two scripts.',
  hints: [
    'Build writes dist/. A fresh agent has no copy of that folder.',
    'Use the macro $(Build.BuildId) in both artifact names. A literal number will work for only one run.',
    'Check the source of the download and the dependency. The consuming job needs both.'
  ],
  rule: 'Build once. Pass a named artifact to the dependent job and test the same bytes across agents.',
  sources: [source('Pipeline artifacts', 'artifacts/pipeline-artifacts'), variables, jobs]
},
`jobs:
- job: Build
  steps:
  - script: npm run build:web
  - publish: dist
    artifact: booking-$(Build.BuildId)
- job: Verify
  dependsOn: Build
  steps:
  - download: current
    artifact: booking-$(Build.BuildId)
  - script: npm run test:artifact
`,
[
  ['artifact: booking-$(Build.BuildId)', 'artifact: booking-7021'],
  ['artifact: booking-$(Build.BuildId)', 'artifact: booking-latest'],
  ['dependsOn: Build', 'dependsOn: []']
],
[
  scenario('First run', { buildId: 7021 }),
  scenario('Next run', { buildId: 7022 }),
  scenario('Build fails', { buildId: 7023, fail: 'npm run build:web' }),
  scenario('Canceled build', { buildId: 7024, cancel: 'npm run build:web' }),
  scenario('Verifier rejects site', { buildId: 7025, fail: 'npm run test:artifact' })
])

export const exercises = [
  join, results, guard, trigger, strict, cleanup, output, parallel, parameter, artifact, ...releases
]
