// Each span marks exactly the text the learner recalls. Removing its delimiters
// produces a readable excerpt. No exercise dispatches either provider's YAML.
function side(snippet, cue, source, accept = []) {
  const answer = snippet.match(/‹‹([^‹›\n]+)››/)[1]
  return { snippet, cue, answer, accept, source }
}
function learn(label, path) {
  const schema = path.startsWith('yaml-schema/') || path.startsWith('tasks/reference/')
  return { label, url: 'https://learn.microsoft.com/en-us/azure/devops/pipelines/' + path +
    '?view=' + (schema ? 'azure-pipelines' : 'azure-devops') }
}
const gh = (label, path) => ({ label, url: 'https://docs.github.com/en/actions/' + path })
const syntax = (label, section) => gh(label, 'reference/workflows-and-actions/workflow-syntax#' + section)
const event = (label, section) => gh(label, 'reference/workflows-and-actions/events-that-trigger-workflows#' + section)
const schema = (label, page) => learn(label, 'yaml-schema/' + page)
const expressions = gh('Status checks in expressions', 'reference/workflows-and-actions/expressions#status-check-functions')
const artifacts = gh('Share files between jobs', 'tutorials/store-and-share-data')

export const contrasts = [
  {
    id: 'main', group: 'Triggers', topic: '3.4', title: 'Build changes on main',
    intent: 'Start CI when commits land on main. Limit the branch filter to that one branch.',
    azure: side(
`‹‹trigger››:
  branches:
    include: [main]`,
      'Name the top-level Azure key for continuous integration on commits.',
      schema('Continuous integration filters', 'trigger')),
    github: side(
`on:
  ‹‹push››:
    branches: [main]`,
      'Which Git event handles updates sent to a branch?',
      syntax('Events and branch filters', 'onpushbranchestagsbranches-ignoretags-ignore')),
    rule: 'Azure puts its CI filter at the root under trigger. GitHub nests the filter under on.push.',
    caution: 'An update to main and a proposed merge into main are different events. Configure PR validation separately.'
  },
  {
    id: 'paths', group: 'Triggers', topic: '3.4', title: 'Ignore sample files',
    intent: 'Watch service code on main. A change confined to the examples directory should leave CI idle.',
    azure: side(
`trigger:
  branches:
    include: [main]
  paths:
    include: [service/**]
    ‹‹exclude››: [service/examples/**]`,
      'Which sibling of include removes a matching subtree?',
      learn('Azure Repos path filters', 'repos/azure-repos-git')),
    github: side(
`on:
  push:
    branches: [main]
    paths:
      - 'service/**'
      - '‹‹!››service/examples/**'`,
      'Type the one-character prefix that makes this second pattern negative.',
      syntax('Path patterns and order', 'onpushpull_requestpull_request_targetpathspaths-ignore')),
    rule: 'Azure separates its positive and negative lists. GitHub can subtract a pattern from a previous match in one ordered list.',
    caution: 'Order matters in GitHub. A later positive pattern can add files back. A change to both real code and examples still qualifies.'
  },
  {
    id: 'proposal', group: 'Triggers', topic: '3.4', title: 'Validate a proposed merge',
    intent: 'Both examples use a GitHub repository. Validate an ordinary pull request targeting main.',
    azure: side(
`‹‹pr››:
  branches:
    include: [main]`,
      'Use the two-letter Azure YAML key for pull request validation on this host.',
      schema('Pull request validation by repository', 'pr')),
    github: side(
`on:
  ‹‹pull_request››:
    branches: [main]`,
      'Which standard event tests the pull request’s changes in the merge context?',
      syntax('Pull request target branches', 'onpull_requestpull_request_targetbranchesbranches-ignore')),
    rule: 'The branch filter checks the destination of the proposed merge. The contributor can work on a branch with another name.',
    caution: 'Azure Repos Git uses a build validation branch policy for this purpose. The Azure YAML form shown here applies to GitHub and Bitbucket Cloud.'
  },
  {
    id: 'weekday', group: 'Triggers', topic: '3.4', title: 'Run before morning departures',
    intent: 'Request a weekday run at 05:17 UTC even when the code is unchanged. The default branch is main.',
    azure: side(
`‹‹schedules››:
- cron: '17 5 * * 1-5'
  branches:
    include: [main]
  always: true`,
      'Name the plural root key containing the list of timed runs.',
      schema('Cron timing and branch filters', 'schedules-cron')),
    github: side(
`on:
  ‹‹schedule››:
    - cron: '17 5 * * 1-5'`,
      'Name the singular event that enables cron runs.',
      event('GitHub cron timing', 'schedule')),
    rule: 'Azure cron uses UTC and the always setting requests runs without source changes. GitHub defaults to UTC and uses the latest commit on its default branch.',
    caution: 'A cron time requests a run. Queue pressure can delay its start. The GitHub workflow file must be present on the default branch.'
  },
  {
    id: 'picker', group: 'Triggers', topic: '3.4', title: 'Offer a release lane',
    intent: 'A person starting a run must be able to pick test or preview. Default to test.',
    azure: side(
`parameters:
- name: lane
  type: string
  default: test
  ‹‹values››: [test, preview]`,
      'Which field restricts this string parameter to the two listed choices?',
      learn('Runtime parameter restrictions', 'process/runtime-parameters')),
    github: side(
`on:
  workflow_dispatch:
    inputs:
      lane:
        type: choice
        default: test
        ‹‹options››: [test, preview]`,
      'Which field lists the entries in this choice input?',
      syntax('Manual workflow inputs', 'onworkflow_dispatchinputs')),
    rule: 'Azure can restrict a typed runtime parameter. GitHub provides a choice input on the manual dispatch event.',
    caution: 'The Azure parameter defines a choice, independent of how the run starts. GitHub needs the dispatch event on the default branch for manual runs.'
  },
  {
    id: 'upstream', group: 'Triggers', topic: '3.4', title: 'Observe an upstream build',
    intent: 'Watch for a finished Seat-CI build in the same project or repository. Decide whether the result is usable before releasing.',
    azure: side(
`trigger: none
resources:
  ‹‹pipelines››:
  - pipeline: seatBuild
    source: Seat-CI
    trigger: true`,
      'Name the resource collection that contains an Azure build producer.',
      learn('Pipeline completion events', 'process/pipeline-triggers')),
    github: side(
`on:
  ‹‹workflow_run››:
    workflows: [Seat-CI]
    types: [completed]`,
      'Name the event raised by another workflow reaching this state.',
      event('Completion and conclusion', 'workflow_run')),
    rule: 'The Azure resource trigger shown here fires on successful completion. The GitHub event shown here can also follow a failed or cancelled run.',
    caution: 'Before promotion on GitHub, check github.event.workflow_run.conclusion for success and verify the build came from a trusted source.'
  },
  {
    id: 'join', group: 'Jobs', topic: '3.4', title: 'Wait for both jobs',
    intent: 'Insert a job after the existing Unit and Smoke checks. Keep default success requirements.',
    azure: side(
`- job: Assemble
  ‹‹dependsOn››: [Unit, Smoke]
  steps:
  - script: echo ready`,
      'Which job property lists both upstream checks in the same stage?',
      schema('Azure job prerequisites', 'jobs-job')),
    github: side(
`Assemble:
  ‹‹needs››: [Unit, Smoke]
  runs-on: ubuntu-latest
  steps:
  - run: echo ready`,
      'Which job property lists the IDs that must succeed first?',
      syntax('GitHub job prerequisites', 'jobsjob_idneeds')),
    rule: 'The two checks can overlap. The downstream job waits for both. Azure job entries are list items and GitHub job IDs are keys in a map.',
    caution: 'A dependency controls order. If another agent needs the files, arrange an artifact transfer as well.'
  },
  {
    id: 'runner', group: 'Jobs', topic: '3.3', title: 'Choose a hosted Linux machine',
    intent: 'Select the hosted Ubuntu image for one ordinary build job.',
    azure: side(
`pool:
  ‹‹vmImage››: ubuntu-latest`,
      'Which pool property selects the Microsoft-hosted machine image?',
      learn('Microsoft-hosted images', 'agents/hosted')),
    github: side(
`‹‹runs-on››: ubuntu-latest
steps:
- run: echo ready`,
      'Which job key selects the GitHub-hosted runner?',
      syntax('GitHub runner selection', 'jobsjob_idruns-on')),
    rule: 'Azure puts its hosted image inside a pool. GitHub selects its runner on the job itself.',
    caution: 'The latest label can change over time. Check actual versions of the tools a build depends on.'
  },
  {
    id: 'capacity', group: 'Jobs', topic: '3.8', title: 'Cap simultaneous tests',
    intent: 'Run a matrix of three test suites. Permit at most two copies of the job at once.',
    azure: side(
`strategy:
  matrix:
    East: { suite: east }
    West: { suite: west }
    North: { suite: north }
  ‹‹maxParallel››: 2`,
      'Name the Azure strategy field that caps simultaneous matrix jobs.',
      schema('Azure matrix jobs', 'jobs-job-strategy')),
    github: side(
`strategy:
  matrix:
    suite: [east, west, north]
  ‹‹max-parallel››: 2`,
      'Name the GitHub strategy field that caps simultaneous matrix jobs.',
      syntax('GitHub matrix concurrency', 'jobsjob_idstrategymax-parallel')),
    rule: 'Azure lists named copies with their variables. GitHub expands the values along an axis. Both caps belong beside the matrix.',
    caution: 'A ceiling of two does not reserve two agents. Runner availability and account limits can reduce actual concurrency.'
  },
  {
    id: 'deadline', group: 'Jobs', topic: '3.8', title: 'Stop a stalled job',
    intent: 'Give an entire smoke-test job a 15-minute budget. Its steps share that budget.',
    azure: side(
`- job: Smoke
  ‹‹timeoutInMinutes››: 15
  steps:
  - script: echo checking`,
      'Type the job field that sets its execution time limit.',
      schema('Azure job limits', 'jobs-job')),
    github: side(
`Smoke:
  runs-on: ubuntu-latest
  ‹‹timeout-minutes››: 15
  steps:
  - run: echo checking`,
      'Type the job field that limits its running time.',
      syntax('GitHub job limits', 'jobsjob_idtimeout-minutes')),
    rule: 'Place the limit alongside steps to cap the job. A property inside one step applies only to that step.',
    caution: 'The provider can impose a shorter execution limit. Raising this setting cannot extend the runner’s allowance.'
  },
  {
    id: 'guard', group: 'Jobs', topic: '3.4', title: 'Protect a branch-only step',
    intent: 'Show the release marker only on main after earlier steps succeed.',
    azure: side(
`- script: echo release
  ‹‹condition››: >-
    and(succeeded(),
        eq(variables['Build.SourceBranch'],
           'refs/heads/main'))`,
      'Name the step field that replaces Azure’s default execution test.',
      learn('Execution conditions', 'process/conditions')),
    github: side(
`- run: echo release
  ‹‹if››: github.ref == 'refs/heads/main'`,
      'Name the two-letter field that evaluates this step expression.',
      expressions),
    rule: 'An Azure condition replaces the default check. GitHub applies its default success check when an expression has no status-check function.',
    caution: 'Removing succeeded() from this Azure example would leave a branch test that could pass after a failure.'
  },
  {
    id: 'cleanup', group: 'Jobs', topic: '3.4', title: 'Collect diagnostics after a failure',
    intent: 'In a running job, allow this step after success or failure. Suppress it when the run is being cancelled.',
    azure: side(
`- script: echo diagnostics
  condition: ‹‹not(canceled())››`,
      'Wrap the zero-argument cancellation check in Azure’s Boolean negation function. Use compact syntax.',
      learn('Azure job status functions', 'process/expressions'),
      ['not( canceled() )']),
    github: side(
`- run: echo diagnostics
  if: \${{ ‹‹!cancelled()›› }}`,
      'Use the one-character negation operator before the GitHub cancellation function. Include its parentheses.',
      expressions, ['! cancelled()']),
    rule: 'Azure spells canceled with one l. GitHub spells cancelled with two. The negation allows ordinary failure while excluding cancellation.',
    caution: 'A step inside a skipped job never gets its turn. For GitHub expressions starting with an exclamation mark, the expression wrapper also avoids YAML tag syntax.'
  },
  {
    id: 'parameter', group: 'Data', topic: '3.4', title: 'Read a manual choice',
    intent: 'The run form already defines a choice named lane. Make the selection available to this Linux step and check it is nonempty.',
    azure: side(
`- bash: test -n "$LANE"
  env:
    LANE: \${{ ‹‹parameters.lane›› }}`,
      'Give the dotted path to the queue-time parameter named lane during template expansion.',
      learn('Template expression contexts', 'process/template-expressions'),
      ["parameters['lane']"]),
    github: side(
`- run: test -n "$LANE"
  env:
    LANE: \${{ ‹‹inputs.lane›› }}`,
      'Give the two-part path to lane in the context shared by manual and reusable workflows.',
      gh('Manual and reusable inputs', 'reference/workflows-and-actions/contexts#inputs-context'),
      ["inputs['lane']"]),
    rule: 'Azure reads this parameter while expanding the template. GitHub exposes manual choices in the same context used by reusable workflows.',
    caution: 'Matching braces can hide different evaluation rules. Azure expands the template before any task in this run can produce an output.'
  },
  {
    id: 'secret', group: 'Data', topic: '4.2', title: 'Give one step a secret',
    intent: 'A trusted, local verifier reads RECEIPT_TOKEN from its environment. Supply an existing secret to just this step.',
    azure: side(
`- bash: ./verify-receipt
  env:
    RECEIPT_TOKEN: ‹‹$(proofKey)››`,
      'Insert the entire Azure macro for the secret variable named proofKey.',
      learn('Map a secret to a step', 'process/set-secret-variables')),
    github: side(
`- run: ./verify-receipt
  env:
    RECEIPT_TOKEN: \${{ ‹‹secrets.PROOF_KEY›› }}`,
      'Give the dotted path to the stored secret named PROOF_KEY.',
      gh('Pass secrets to a step', 'how-tos/write-workflows/choose-what-workflows-do/use-secrets'),
      ["secrets['PROOF_KEY']", 'secrets.proof_key', "secrets['proof_key']"]),
    rule: 'The left side names the environment variable the process reads. The right side looks up the value from each platform’s secret store.',
    caution: 'Keep secret values out of YAML, logs and command arguments. Only pass them to trusted code.'
  },
  {
    id: 'emit', group: 'Data', topic: '3.4', title: 'Send a verdict out of a step',
    intent: 'A Linux step named emit sets ok to yes. Prepare that result for another job.',
    azure: side(
`- bash: |
    echo "##vso[task.setvariable variable=ok;‹‹isOutput››=true]yes"
  name: emit`,
      'Which flag on the logging command marks this variable for a downstream job?',
      learn('Create output variables', 'process/set-variables-scripts')),
    github: side(
`- id: emit
  run: echo "ok=yes" >> "$‹‹GITHUB_OUTPUT››"`,
      'Name the runner variable whose file collects this step’s output values. The dollar sign is supplied.',
      gh('Set an output parameter', 'reference/workflows-and-actions/workflow-commands#setting-an-output-parameter')),
    rule: 'The Azure agent reads a logging command from the named step. A GitHub step appends a key and value to its output file.',
    caution: 'GitHub still needs a job output mapping from steps.emit.outputs.ok. Writing a step output alone leaves it inside that job.'
  },
  {
    id: 'consume', group: 'Data', topic: '3.4', title: 'Read the previous job’s verdict',
    intent: 'This job depends directly on QA. In Azure, step emit in that same-stage job exported ok. In GitHub, QA already exposes the job output ok.',
    azure: side(
`variables:
  verdict: $[ ‹‹dependencies.QA.outputs['emit.ok']›› ]`,
      'Fill the runtime path. Use dots for the job and collection, then one quoted key for the step and variable.',
      learn('Map an output in a dependent job', 'process/set-variables-scripts'),
      ["dependencies['QA'].outputs['emit.ok']", "dependencies.QA['outputs']['emit.ok']",
        "dependencies['QA']['outputs']['emit.ok']"]),
    github: side(
`env:
  VERDICT: \${{ ‹‹needs.QA.outputs.ok›› }}`,
      'Use the dotted path from the direct dependency context to the job’s published value.',
      gh('Read dependency outputs', 'reference/workflows-and-actions/contexts#needs-context'),
      ["needs['QA'].outputs.ok", "needs.QA.outputs['ok']", "needs.QA['outputs'].ok",
        "needs['QA'].outputs['ok']", "needs['QA']['outputs'].ok", "needs.QA['outputs']['ok']",
        "needs['QA']['outputs']['ok']"]),
    rule: 'Azure includes the step name in the output key for these jobs. GitHub uses the name that QA exposed on the job.',
    caution: 'This Azure path assumes two ordinary jobs in one stage. To map an output from another stage into this job, start with stageDependencies.'
  },
  {
    id: 'workspace', group: 'Data', topic: '3.3', title: 'Locate the working files',
    intent: 'Print the platform’s workspace path on Linux after a single default checkout. Decide whether the path points directly at the repository.',
    azure: side(
`- bash: echo "$(‹‹Pipeline.Workspace››)"`,
      'Name the predefined workspace variable for the root containing this build’s folders.',
      learn('Agent and workspace paths', 'build/variables'),
      ['Agent.BuildDirectory']),
    github: side(
`- run: echo "$‹‹GITHUB_WORKSPACE››"`,
      'Name the default runner variable for the checkout directory. The dollar sign is supplied.',
      gh('Default runner variables', 'reference/workflows-and-actions/variables')),
    rule: 'Azure puts the default checkout of a single repository in the s subfolder. GitHub uses the workspace itself for the default checkout.',
    caution: 'A path copied across providers can be one directory off. Custom paths and multiple checkouts can change the layout again.'
  },
  {
    id: 'publish', group: 'Data', topic: '3.1', title: 'Save the tested build',
    intent: 'The dist folder holds client.zip and server.zip. Save both tested packages as a run artifact named tickets for a later job.',
    azure: side(
`- ‹‹publish››: dist
  artifact: tickets`,
      'Use the one-word Azure DevOps Services step shortcut for creating a pipeline artifact.',
      schema('Create a pipeline artifact', 'steps-publish')),
    github: side(
`- uses: actions/‹‹upload-artifact››@cf430e030ddbb5b0abf93d22962f4752f3646cd9
  with:
    name: tickets
    path: dist`,
      'Enter the official action’s repository name for sending these files to the workflow run.',
      artifacts),
    rule: 'Azure puts the source folder directly on the shortcut. GitHub passes the folder and artifact name to an action.',
    caution: 'A cache speeds up repeated work. Use an artifact for a specific build that another job must receive.'
  },
  {
    id: 'checkout', group: 'Delivery', topic: '2.2', title: 'Read the full commit history',
    intent: 'A release tool needs old commits to calculate a version. Disable a shallow fetch during checkout.',
    azure: side(
`- checkout: self
  ‹‹fetchDepth››: 0`,
      'Which checkout property controls how many commits Azure retrieves?',
      schema('Configure a checkout', 'steps-checkout')),
    github: side(
`- uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1
  with:
    ‹‹fetch-depth››: 0`,
      'Which action input controls the number of commits to retrieve?',
      { label: 'Retrieve all history', url: 'https://github.com/actions/checkout#fetch-all-history-for-all-tags-and-branches' }),
    rule: 'Zero requests full history on both platforms. Azure configures its checkout step directly. GitHub puts the setting under the action’s inputs.',
    caution: 'Fetching the entire history can be expensive in large repositories. Choose a smaller depth when the tool only reads recent commits.'
  },
  {
    id: 'reuse', group: 'Delivery', topic: '3.4', title: 'Pass a value to shared checks',
    intent: 'Use existing checks from this repository. They take a string named suite and own the jobs that run it.',
    azure: side(
`jobs:
- template: jobs/test.yml
  ‹‹parameters››:
    suite: tickets`,
      'Which mapping supplies arguments to the job template?',
      schema('Include a job template', 'jobs-template')),
    github: side(
`jobs:
  verify:
    uses: ./.github/workflows/test.yml
    ‹‹with››:
      suite: tickets`,
      'Which caller-job key supplies declared input values to the reusable workflow?',
      gh('Call a reusable workflow', 'how-tos/reuse-automations/reuse-workflows')),
    rule: 'Azure expands a template in the jobs list. GitHub calls a reusable workflow from a job using the file path.',
    caution: 'The called GitHub file must declare workflow_call. Its own jobs select runners. Leave runs-on and steps out of the calling job.'
  },
  {
    id: 'fetch', group: 'Delivery', topic: '3.1', title: 'Retrieve the tested files',
    intent: 'The build job already saved tickets. Fetch it in a dependent, ordinary job in the same run.',
    azure: side(
`- download: ‹‹current››
  artifact: tickets`,
      'Use the reserved value that selects this run as the artifact source.',
      schema('Select a download source', 'steps-download')),
    github: side(
`- uses: actions/‹‹download-artifact››@9000827ccba6bdab643e8b6fd33ac0654aef8333
  with:
    name: tickets`,
      'Enter the official action’s repository name for retrieving a saved artifact.',
      artifacts),
    rule: 'Azure names the run source and the artifact separately. The GitHub action defaults to the same workflow run.',
    caution: 'The Azure shortcut also accepts a declared pipeline resource alias. In GitHub, fetching from a different run requires a run ID and token.'
  },
  {
    id: 'target', group: 'Delivery', topic: '3.6', title: 'Use an approval gate',
    intent: 'Associate a release job with the existing seats-preview environment. Its owners already configured approval rules.',
    azure: side(
`- ‹‹deployment››: ReleaseSeats
  environment: seats-preview
  strategy:
    runOnce:
      deploy:
        steps:
        - script: echo ready`,
      'Which first key declares the Azure job type that records a release against an environment?',
      schema('Jobs that target environments', 'jobs-deployment')),
    github: side(
`runs-on: ubuntu-latest
environment:
  ‹‹name››: seats-preview
steps:
- run: echo ready`,
      'Which property identifies the environment in the expanded object form?',
      syntax('Environment protection', 'jobsjob_idenvironment')),
    rule: 'Azure uses a deployment job and a strategy. GitHub attaches the protected environment directly to the job.',
    caution: 'The name alone cannot create a human review requirement. Azure checks resources before the stage starts. GitHub protection rules gate the job.'
  },
  {
    id: 'queue', group: 'Delivery', topic: '3.6', title: 'Preserve waiting releases',
    intent: 'Three releases contend for production. Run one at a time and keep both waiting runs. An Azure exclusive lock check is already on the resource.',
    azure: side(
`lockBehavior: ‹‹sequential››`,
      'Set the pipeline’s lock policy so each waiting run can take its turn.',
      learn('Exclusive lock behavior', 'process/approvals')),
    github: side(
`concurrency:
  group: ticket-prod
  queue: ‹‹max››`,
      'Choose the GitHub.com value that allows more than one pending run in the group.',
      gh('Queue pending runs', 'how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency')),
    rule: 'Azure normally favors the latest run for this lock. GitHub normally retains one pending run per group in the repository.',
    caution: 'GitHub.com allows up to 100 pending entries with this setting. Setting cancel-in-progress to true alongside it fails validation.'
  },
  {
    id: 'identity', group: 'Delivery', topic: '4.1', title: 'Prepare a federated sign-in',
    intent: 'Trust is already configured in Azure. Connect the Azure CLI task to a federated service connection. In GitHub, allow one login job to request an OIDC token.',
    azure: side(
`- task: AzureCLI@2
  inputs:
    ‹‹azureSubscription››: rail-federated
    scriptType: bash
    scriptLocation: inlineScript
    inlineScript: echo ready`,
      'Which Azure CLI task input takes the Azure Resource Manager service connection name?',
      learn('Azure CLI task inputs', 'tasks/reference/azure-cli-v2'),
      ['connectedServiceNameARM']),
    github: side(
`permissions:
  ‹‹id-token››: write`,
      'Which job permission allows a request to GitHub’s OIDC provider?',
      gh('Azure sign-in through OIDC', 'how-tos/secure-your-work/security-harden-deployments/oidc-in-azure')),
    rule: 'AzureCLI uses the named connection to sign in. The GitHub permission allows a token request. The job still needs a login step to exchange the token.',
    caution: 'Neither setting assigns an Azure role. Limit the trusted identity to the permissions required on the target resource.'
  }
]
