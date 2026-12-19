import { workshops } from './menu.mjs'

const az = (label, path) => ({
  label,
  url: 'https://learn.microsoft.com/en-us/azure/devops/pipelines/' + path +
    '?view=' + (path.startsWith('yaml-schema/') ? 'azure-pipelines' : 'azure-devops')
})
const github = (label, path) => ({ label, url: 'https://docs.github.com/en/actions/' + path })
const workflow = anchor => github('Workflow syntax for GitHub Actions', 'reference/workflows-and-actions/workflow-syntax#' + anchor)

const worked = (solution, ...walk) => ({
  solution, walk: walk.map(([lines, title, body]) => ({ lines, title, body }))
})
const guided = (task, starter, solution, concept, syntax) => ({ task, starter, solution, hints: [concept, syntax] })
const independent = (task, solution, concept, syntax) => guided(task, '', solution, concept, syntax)

// Each editor takes a small fragment. The surrounding pipeline, tools, resources
// and trust relationships are fixed by the brief. All scripts are inert markers.
const lessons = {
  pool: {
    brief: 'A fare compiler is installed on only two agents. Pick an eligible machine before the job starts. Write only the pool settings for one job.',
    example: worked(
`pool:
  name: RailBuilders
  demands:
  - Agent.OS -equals Linux
  - FareCompiler`,
      [[1, 2], 'Choose the fleet', 'The job uses the private pool `RailBuilders`. An image name would select a Microsoft-hosted image.'],
      [[3, 4], 'Require an exact capability value', 'A Linux machine must advertise `Agent.OS` with the requested value. This is a capability name, so it needs no variable syntax.'],
      [[5], 'Check for a tool', 'The bare name checks for presence. A Linux agent missing `FareCompiler` is still ineligible.']
    ),
    guided: guided(
      'Finish the `pool` block for `SeatBuilders`. Require `Agent.OS` equal to `Linux` and the presence of `TicketSDK` at any version.',
`pool:
  name: SeatBuilders
  demands:
  # Add both constraints here.`,
`pool:
  name: SeatBuilders
  demands:
  - Agent.OS -equals Linux
  - TicketSDK`,
      'One agent must satisfy both tests. A machine with the tool but the wrong operating system must be excluded.',
      'Give `demands` two list items. Use `-equals` between a capability and its required value. Use the other capability name alone.'
    ),
    independent: independent(
      'Write only `pool` for the private pool `RefundAgents`. Require the custom capability `NetworkZone` equal to `finance` and any installed `ReceiptTools` capability. Use exactly those two demands.',
`pool:
  name: RefundAgents
  demands:
  - NetworkZone -equals finance
  - ReceiptTools`,
      'The zone has a required value. The version of the tool can vary. Which one needs an equality test?',
      'Put `name` and a `demands` list inside `pool`. Each list item is a string. The comparison operator is `-equals`.'
    ),
    rule: 'A private agent must meet every demand. Use a bare capability for presence and `-equals` for a required value. Eligibility alone cannot guarantee an immediate start.',
    sources: [az('Choose a pool', 'yaml-schema/pool'), az('Demand an agent capability', 'yaml-schema/pool-demands')]
  },
  'gh-join': {
    brief: 'A trusted, private release workflow uses isolated self-hosted runners with default and custom labels. Add one job beneath an existing `jobs` map. Earlier jobs already exist. The echo step is a rehearsal marker.',
    example: worked(
`pack:
  needs: [lint, unit]
  runs-on: [self-hosted, linux, x64, fare-sdk]
  steps:
  - run: echo pack-fares`,
      [[1, 2], 'Join the successful checks', 'Start at the new job ID. With the default condition, a failure in either `lint` or `unit` skips this job.'],
      [[3], 'Match all the labels', 'Start with `self-hosted`. A Linux x64 runner still needs the custom `fare-sdk` label. Additional labels narrow eligibility.'],
      [[4, 5], 'Give the runner work', 'GitHub uses a list of steps. A shell command belongs under `run`. An echo marks where packaging would happen.']
    ),
    guided: guided(
      'Complete the `bundle` job. Wait for `unit` and `contracts` to succeed. Require exactly `self-hosted`, `linux`, `x64` and `ticket-sdk`, with `self-hosted` first. Add one run step containing `echo bundle-tickets`.',
`bundle:
  needs: [unit, contracts]
  # Select the runner and add the marker.`,
`bundle:
  needs: [unit, contracts]
  runs-on: [self-hosted, linux, x64, ticket-sdk]
  steps:
  - run: echo bundle-tickets`,
      'The checks determine when this job is eligible. Runner labels determine where it can run.',
      'Align `runs-on` and `steps` with `needs`. Put the labels in one list and `run` in a separate step list.'
    ),
    independent: independent(
      'Under the existing `jobs` map, write just the job `seal`, starting at its ID. Require successful `build`, `scan` and `smoke` jobs. Use exactly the runner labels `self-hosted` first, then `linux`, `ARM64` and `refund-sdk`. Add one run step containing `echo seal-refunds`.',
`seal:
  needs: [build, scan, smoke]
  runs-on: [self-hosted, linux, ARM64, refund-sdk]
  steps:
  - run: echo seal-refunds`,
      'Keep the three job names in one list and the four runner labels in another. No custom condition is needed.',
      'Beneath the job ID, use `needs`, `runs-on` and `steps`. Start the step with `- run`.'
    ),
    rule: 'Use `needs` to wait for other jobs and `runs-on` to select a runner. Keep untrusted code off private runners even when a workflow has environment approvals.',
    sources: [
      workflow('jobsjob_idneeds'),
      github('Choose self-hosted runners', 'how-tos/manage-runners/self-hosted-runners/use-in-a-workflow'),
      github('Protect self-hosted runners', 'reference/security/secure-use#hardening-for-self-hosted-runners')
    ]
  },
  template: {
    brief: 'Three services run the same quality checks. Their callers supply different inputs to a step template. Each path is relative to the calling file. Preserve native YAML input types in this workshop.',
    example: worked(
`steps:
- template: templates/check.yml
  parameters:
    component: fares
    strict: true`,
      [[1, 2], 'Insert steps into a job', 'Use `template` first in a list item. The referenced file supplies a sequence of steps when the pipeline is expanded.'],
      [[3], 'Supply arguments at the call', 'The `parameters` map is a sibling of `template`. The template file owns the parameter declarations and their types.'],
      [[4, 5], 'Preserve the types', 'The component is text. The strictness switch is a Boolean. Quoting `true` would make it text in YAML before service conversion.']
    ),
    guided: guided(
      'Complete this `steps` call to `templates/test.yml`. Set the string `service` to `tickets` and the Boolean `includeLoad` to false. Use a YAML Boolean literal.',
`steps:
- template: templates/test.yml
  parameters:
    # Add the two input values.`,
`steps:
- template: templates/test.yml
  parameters:
    service: tickets
    includeLoad: false`,
      'The template already declares two types. Your job is to supply a value for each input.',
      'Add two named fields under `parameters`. Leave the Boolean unquoted.'
    ),
    independent: independent(
      'Write a `steps` block with a single call to `templates/gate.yml`. Pass the string `suite` as `refunds`, the Boolean `enforce` as true and the number `attempts` as 2. Use literal YAML types.',
`steps:
- template: templates/gate.yml
  parameters:
    suite: refunds
    enforce: true
    attempts: 2`,
      'This file calls a template. Put the values together inside the step that references the file.',
      'Start the step with `template`. Align `parameters` with it and indent the three argument names. Leave the Boolean and number unquoted.'
    ),
    rule: 'Insert a step template under `steps`. Pass values in the same list item. The referenced template declares the names and types it accepts.',
    sources: [az('Reuse a set of steps', 'yaml-schema/steps-template'), az('Typed template parameters', 'process/template-parameters')]
  },
  'gh-call': {
    brief: 'A team shares whole jobs with GitHub Actions. The called files declare `workflow_call` inputs in the same GitHub.com repository. Use a local reference at the caller’s commit. These calls need no secrets.',
    example: worked(
`jobs:
  verify:
    uses: ./.github/workflows/check.yml
    with:
      area: fares
      strict: true`,
      [[1, 2], 'Make the call a job', 'A reusable workflow owns its jobs and runner choices. Give the calling job an ID.'],
      [[3], 'Stay on this commit', 'Local references begin with `./` or, on GitHub.com, `$/`. Both use the caller’s commit. Leave off a branch or tag suffix.'],
      [[4, 5, 6], 'Match the input contract', 'The called workflow reads its declared inputs through the `inputs` context. Use the same names and types under `with`.']
    ),
    guided: guided(
      'Finish the `jobs` block. The job `inspect` calls the local file `.github/workflows/inspect.yml`. Supply string input `module` as `seats` and Boolean input `extended` as false.',
`jobs:
  inspect:
    uses: ./.github/workflows/inspect.yml
    # Pass the two inputs here.`,
`jobs:
  inspect:
    uses: ./.github/workflows/inspect.yml
    with:
      module: seats
      extended: false`,
      'A whole workflow is called at job level. Its own file chooses the runner and defines the steps.',
      'Place `with` beside `uses`. Indent a mapping of the two named values. Write the Boolean without quotes.'
    ),
    independent: independent(
      'Write only `jobs` with one job named `verify_refunds`. Call the local reusable workflow `.github/workflows/verify.yml` at this commit. Pass string input `suite` as `refunds` and number input `shards` as 3.',
`jobs:
  verify_refunds:
    uses: ./.github/workflows/verify.yml
    with:
      suite: refunds
      shards: 3`,
      'A local workflow call is the job itself. The callee already owns the runner, so omit the runner and steps.',
      'Under the job ID, use `uses` with a path starting `./.github/workflows/` and a sibling `with` map. Pass the number without quotes.'
    ),
    rule: 'A reusable GitHub workflow is called from a job with `uses` and `with`. A step template in Azure Pipelines uses `template` and `parameters` inside `steps`.',
    sources: [
      github('Call a reusable workflow', 'how-tos/reuse-automations/reuse-workflows'),
      workflow('jobsjob_iduses')
    ]
  },
  groups: {
    brief: 'Release settings live in Azure Pipelines Library groups. This pipeline is authorized to use them. Keep one local nonsecret setting read-only so a later step cannot overwrite it.',
    example: worked(
`variables:
- group: RailShared
- name: serviceName
  value: fares
  readonly: true`,
      [[1, 2], 'Link the group', 'List syntax lets variables and group references coexist. The group is already authorized for this pipeline.'],
      [[3, 4], 'Add a local setting', 'Start a separate item with `name`. Give the local setting its own `value`.'],
      [[5], 'Prevent later changes', 'Mark this variable read-only. This protects the value from reassignment. It remains visible, so keep secrets out of the file.']
    ),
    guided: guided(
      'Complete `variables`. Reference `TicketShared` first. Then add the read-only local variable `releaseRing` with the text value `staff`.',
`variables:
- group: TicketShared
- name: releaseRing
  # Supply the value and lock this variable.`,
`variables:
- group: TicketShared
- name: releaseRing
  value: staff
  readonly: true`,
      'The group reference and local setting are separate items. The lock applies to the local setting.',
      'Put `value` and `readonly` alongside `name`. Use the Boolean `true` to lock it.'
    ),
    independent: independent(
      'Write only `variables`. Load the groups `RailShared` then `RefundShared` in that order. After both, add a read-only local variable `deployRegion` with the text value `northeurope`.',
`variables:
- group: RailShared
- group: RefundShared
- name: deployRegion
  value: northeurope
  readonly: true`,
      'Use one sequence with three entries. A variable dictionary would treat group names as ordinary settings.',
      'Begin the first two items with `group`. Start the last with `name` and add `value` and `readonly` to the same item.'
    ),
    rule: 'Use list syntax to combine variable groups and individual settings. Group references need pipeline authorization. Keep sensitive values in a protected store.',
    sources: [az('Variable list syntax', 'yaml-schema/variables'), az('Read-only variables', 'yaml-schema/variables-name'), az('Authorize a variable group', 'library/variable-groups')]
  },
  upstream: {
    brief: 'A release pipeline in Azure Repos Git should start when a build succeeds. The pipelines share a project and repository. No other triggers, policy builds or UI overrides are configured. Write only the two top-level sections.',
    example: worked(
`trigger: none
resources:
  pipelines:
  - pipeline: fareBuild
    source: Fares-CI
    trigger:
      branches:
        include: [refs/heads/releases/*]
        exclude: [refs/heads/releases/demo]`,
      [[1], 'Stop push CI', 'The release pipeline ignores direct pushes. Otherwise a commit could start it once on push and again after the upstream build.'],
      [[2, 3, 4, 5], 'Identify the producer', 'The `pipeline` field gives this resource a local alias. The `source` field identifies the actual build pipeline.'],
      [[6, 7, 8, 9], 'Filter the completion event', 'This second trigger belongs to the resource. Successful release-branch builds qualify, except the demo branch. The singular `branch` property would set a default for manual or scheduled runs.']
    ),
    guided: guided(
      'Disable push CI and finish the pipeline resource with alias `ticketBuild` and source `Tickets-CI`. Trigger after successful completion on `refs/heads/main` only. Use the full ref.',
`trigger: none
resources:
  pipelines:
  - pipeline: ticketBuild
    source: Tickets-CI
    # Add a completion trigger here.`,
`trigger: none
resources:
  pipelines:
  - pipeline: ticketBuild
    source: Tickets-CI
    trigger:
      branches:
        include: [refs/heads/main]`,
      'The upper trigger handles pushes. Put the completion filter on the resource representing the build.',
      'Align a second `trigger` with `source`. Nest `branches` under it and put the full ref in an `include` list.'
    ),
    independent: independent(
      'Write only `trigger` and `resources`. Disable push CI. Use alias `refundBuild` for `Refunds-CI`. Trigger after success on `refs/heads/main` or `refs/heads/hotfix/*`, except `refs/heads/hotfix/demo`. Use these full refs.',
`trigger: none
resources:
  pipelines:
  - pipeline: refundBuild
    source: Refunds-CI
    trigger:
      branches:
        include: [refs/heads/main, refs/heads/hotfix/*]
        exclude: [refs/heads/hotfix/demo]`,
      'Keep the release pipeline quiet on pushes. Its resource needs one local ID, the real build name and a filter on the completion event.',
      'Under `resources`, make `pipelines` a list. Start its one item with `pipeline` and align `source` and `trigger` with it. Put `include` and `exclude` under `trigger.branches`.'
    ),
    rule: 'A top-level trigger controls push CI. A pipeline resource trigger responds to upstream runs. When a branch filter seems wrong, inspect the YAML on the default branch for manual and scheduled builds.',
    sources: [
      az('Push triggers', 'yaml-schema/trigger'),
      az('Pipeline resources', 'yaml-schema/resources-pipelines-pipeline'),
      az('Resource branch filters', 'yaml-schema/resources-pipelines-pipeline-trigger'),
      az('Pipeline completion and default branches', 'process/pipeline-triggers')
    ]
  },
  download: {
    brief: 'A completed build has triggered the release pipeline. Its artifact must follow the exact run into a regular verification job. The pipeline resource is already declared. This job needs explicit downloads.',
    example: worked(
`steps:
- download: fareBuild
  artifact: service
  patterns: '**/*.zip'`,
      [[1, 2], 'Choose the run', 'The alias `fareBuild` points to the resource run that triggered this release. The keyword `current` would select this release pipeline’s own run.'],
      [[3], 'Choose the artifact', 'The producer publishes several artifacts. Name just `service` so the job leaves the other artifacts behind.'],
      [[4], 'Select files inside it', 'The pattern is relative to the named artifact. Quote a leading star so YAML reads it as text.']
    ),
    guided: guided(
      'Complete the `steps` block with one download from resource `ticketBuild`. Select artifact `contracts` and only the files matching the literal glob `**/*.json`.',
`steps:
- download: ticketBuild
  # Choose the artifact and restrict the files.`,
`steps:
- download: ticketBuild
  artifact: contracts
  patterns: '**/*.json'`,
      'The alias already identifies a run. One field should name the artifact and another should filter the files inside it.',
      'Align `artifact` and `patterns` with `download`. Quote the glob because it begins with a star.'
    ),
    independent: independent(
      'Write `steps` with two download shortcuts in order. First fetch all of `audit`, published earlier in this same run. Then fetch `service` from the triggering resource `refundBuild`, using the exact pattern `linux/**/*.zip`. Omit a pattern on the first step.',
`steps:
- download: current
  artifact: audit
- download: refundBuild
  artifact: service
  patterns: 'linux/**/*.zip'`,
      'The audit came from this release. The service came from a different pipeline. Each download needs its own run selector.',
      'Use `current` for this run and the resource alias for the producer. Start each step with `download`. Put `patterns` only on the second step.'
    ),
    rule: 'Choose the run first and the artifact second. A pipeline resource alias selects that resource’s run. A normal job must request the download explicitly.',
    sources: [az('Download step', 'yaml-schema/steps-download'), az('Resource versions and artifact downloads', 'process/resources')]
  },
  environment: {
    brief: 'The booking team is rehearsing an Azure Pipelines deployment. The named environment already exists and has an approval check. The stage inherits its pool. An echo marks where the real deployment would go.',
    example: worked(
`jobs:
- deployment: ReleaseFares
  environment: fares-prod
  strategy:
    runOnce:
      deploy:
        steps:
        - download: none
        - script: echo release-fares`,
      [[1, 2, 3], 'Request the protected resource', 'Start the list item with `deployment` and use the exact environment name. Its owner manages checks outside YAML. The stage waits for required checks.'],
      [[4, 5, 6], 'Choose the deployment hook', 'Use `runOnce` to execute the selected lifecycle hooks once. The deployment steps belong under the `deploy` hook.'],
      [[7, 8, 9], 'Control artifact downloads', 'The deploy hook normally downloads artifacts automatically. The rehearsal only prints a marker, so `download: none` suppresses that transfer.']
    ),
    guided: guided(
      'Complete `jobs` for the deployment job `PreviewSeats` targeting `seats-preview`. Use `runOnce`. Keep automatic downloads and put just one script step containing `echo preview-seats` in the deploy hook.',
`jobs:
- deployment: PreviewSeats
  environment: seats-preview
  strategy:
    runOnce:
      # Add the hook and its step.`,
`jobs:
- deployment: PreviewSeats
  environment: seats-preview
  strategy:
    runOnce:
      deploy:
        steps:
        - script: echo preview-seats`,
      'The approval is already configured on the environment. The job still needs a lifecycle hook containing its work.',
      'Add `deploy` beneath `runOnce`. Nest a `steps` list inside it. Use a single `script` item and leave automatic downloads alone.'
    ),
    independent: independent(
      'Write only `jobs` with the deployment job `ReleaseRefunds` targeting `refunds-prod`. Use `runOnce` and only its deploy hook. Disable automatic artifact downloads there, then add a script step containing `echo release-refunds`. Keep the existing environment checks.',
`jobs:
- deployment: ReleaseRefunds
  environment: refunds-prod
  strategy:
    runOnce:
      deploy:
        steps:
        - download: none
        - script: echo release-refunds`,
      'A deployment job records history against the named environment. Put the opt-out and marker in the same hook.',
      'Start the list item with `deployment`. Follow `strategy` → `runOnce` → `deploy` → `steps`. Begin the steps with `download: none`.'
    ),
    rule: 'Use a deployment job to target the environment. The resource owner sets approvals. The strategy and its lifecycle hooks control the work after those checks pass.',
    sources: [
      az('Deployment jobs', 'yaml-schema/jobs-deployment'),
      az('Environment name and resource scope', 'yaml-schema/jobs-deployment-environment'),
      az('The runOnce strategy', 'yaml-schema/jobs-deployment-strategy-run-once'),
      az('Approval checks', 'process/approvals')
    ]
  },
  rolling: {
    brief: 'The deployment job already targets a group of virtual machines. Write only its strategy. These echo markers show when a real rollout and health check would run. They leave the machines unchanged.',
    example: worked(
`strategy:
  rolling:
    maxParallel: 2
    deploy:
      steps:
      - script: echo update-fares
    postRouteTraffic:
      steps:
      - script: echo check-fares`,
      [[1, 2, 3], 'Bound each batch', 'Azure Pipelines can roll this job across VM resources. A count of 2 limits the number of VM targets updated in parallel.'],
      [[4, 5, 6], 'Mark the deployment', 'Each batch reaches the deploy hook. Real deployment work would replace this marker.'],
      [[7, 8, 9], 'Check the batch after routing', 'The later hook is a sibling of `deploy`. A real check should detect failure and stop a bad rollout. An echo cannot verify health.']
    ),
    guided: guided(
      'Complete the rolling `strategy` with an absolute cap of 3 VMs at a time. Keep `echo update-seats` in deploy. Add one script containing `echo check-seats` in the hook after traffic routing. Include just those two hooks.',
`strategy:
  rolling:
    maxParallel: 3
    deploy:
      steps:
      - script: echo update-seats
    # Add the after-routing hook.`,
`strategy:
  rolling:
    maxParallel: 3
    deploy:
      steps:
      - script: echo update-seats
    postRouteTraffic:
      steps:
      - script: echo check-seats`,
      'The second command belongs to a later lifecycle phase. Putting both scripts in deploy would run the check too early.',
      'Align `postRouteTraffic` with `deploy`. Give it its own `steps` list and one `script` item.'
    ),
    independent: independent(
      'Write only a rolling `strategy` for VM targets. Cap parallel updates at `25%` as the fleet grows. Put `echo update-refunds` in deploy and `echo check-refunds` after traffic routing. Use one script step per hook and only those two hooks.',
`strategy:
  rolling:
    maxParallel: 25%
    deploy:
      steps:
      - script: echo update-refunds
    postRouteTraffic:
      steps:
      - script: echo check-refunds`,
      'A cap that scales with fleet size needs a percent sign. The release step and the check belong to separate hooks.',
      'Inside `strategy.rolling` align `maxParallel`, `deploy` and `postRouteTraffic`. Give each hook a `steps` list.'
    ),
    rule: 'A rolling VM strategy limits a batch by count or percentage. Verify each batch before continuing. A batch limit on its own cannot establish application health.',
    sources: [az('Rolling strategy', 'yaml-schema/jobs-deployment-strategy-rolling'), az('VM deployments and lifecycle hooks', 'process/deployment-jobs')]
  },
  'gh-token': {
    brief: 'A trusted deployment job uses GitHub OpenID Connect (OIDC) to sign in to Azure. The named environments, protections, federated trust, Azure roles and package access are already configured. Write just the environment and permissions fields inside this job.',
    example: worked(
`environment: fares-preview
permissions:
  id-token: write
  contents: read`,
      [[1], 'Select the trusted environment', 'The job references `fares-preview`. Its protection rules must pass before GitHub sends the job to a runner.'],
      [[2, 3], 'Allow an identity request', 'The `id-token` permission allows a request for an OIDC token. Azure still evaluates the configured trust and roles.'],
      [[4], 'Limit repository access', 'This job also reads the repository. Explicit permissions leave unspecified scopes at `none`.']
    ),
    guided: guided(
      'Complete the settings for `tickets-preview`. Allow an OIDC token request and read access to a private GitHub Packages image. No repository checkout is needed. Grant no other access.',
`environment: tickets-preview
permissions:
  id-token: write
  # Allow the package download.`,
`environment: tickets-preview
permissions:
  id-token: write
  packages: read`,
      'Reading a package and reading source code use different permissions. The image is already accessible to this workflow repository.',
      'Set `packages` to `read` alongside `id-token`. Leave out `contents`.'
    ),
    independent: independent(
      'Write only the job-level settings for protected environment `refunds-prod` and its permissions. Allow an Azure OIDC token request, a repository checkout and a private GitHub Packages image download. Grant only the access needed for those operations.',
`environment: refunds-prod
permissions:
  id-token: write
  contents: read
  packages: read`,
      'Separate the identity request from the two read operations. No GitHub content or package will change.',
      'Place `environment` beside `permissions`. The permission names are `id-token`, `contents` and `packages`. Only the token request needs `write`.'
    ),
    rule: 'Scope permissions to the job. The OIDC request needs `id-token: write`. Repository contents and package access are separate. Azure roles control changes to Azure resources.',
    sources: [
      workflow('jobsjob_idpermissions'),
      github('Configure OpenID Connect in Azure', 'how-tos/secure-your-work/security-harden-deployments/oidc-in-azure'),
      github('Environment protections', 'how-tos/deploy/configure-and-manage-deployments/control-deployments'),
      { label: 'Package access for workflows', url: 'https://docs.github.com/en/packages/learn-github-packages/about-permissions-for-github-packages' }
    ]
  }
}

export const exercises = workshops.map(meta => ({ ...meta, ...lessons[meta.id] }))
