export const authoring = {
  id: '3.4',
  title: 'The missing ski pass',
  brief: 'A new pass went into the fares repository at 06:10. The ticket shop still lists yesterday’s prices. When Bea queues a run by hand, the shop updates before the price check finishes.',
  stakes: 'Restore automatic updates for the two folders that affect prices. Hold each change until the fare check approves it and the shop bundle is ready.',
  primer: {
    title: 'Read an Azure pipeline in three passes',
    text: 'A trigger decides whether a push creates a run. Within a stage, independent jobs can run together. A job waits for the jobs in dependsOn, then evaluates its condition. A custom condition replaces the default success check.',
    example: `- job: Notify
  dependsOn: Test
  condition: and(succeeded(),
    eq(dependencies.Test.outputs['check.send'], 'yes'))`,
    why: 'Test is the job. Its step named check published an output variable called send. Notify waits for Test, checks its status and reads that value at run time.',
  },
  evidence: [
    {
      id: 'a',
      label: 'Run 822',
      caption: 'Manual replay on main, job summary for stage Shop',
      body: `06:23:00  Pack      started
06:23:00  Validate  started
06:23:00  Metrics   started
06:23:46  Pack      succeeded
06:23:47  Publish   started
06:24:08  Validate  succeeded
06:26:10  Metrics   sent usage report

# Current job header
- job: Publish
  dependsOn: Pack`,
    },
    {
      id: 'b',
      label: 'Change 604',
      caption: 'Azure Repos push and current trigger in azure-pipelines.yml',
      body: `branch    main
changed   offers/winter/pass.json
owner     Fare inputs live under offers/ and shop/
          Ignore other folders, including docs/

trigger:
  branches:
    include: [main]
  paths:
    include: ['shop/**']`,
    },
    {
      id: 'c',
      label: 'Pool activity',
      caption: 'Hosted agents, local time',
      body: `06:09–06:22   3 parallel jobs available
06:23:00      3 jobs acquired agents
06:23:47      1 job acquired an agent
Queue delay   under 2 seconds`,
    },
    {
      id: 'd',
      label: 'Validator log',
      caption: 'Script excerpt and output from a successful review run',
      body: `- job: Validate
  steps:
  - bash: |
      set -e
      decision=$(./check-fares)
      echo "##vso[task.setvariable variable=allow;isOutput=true]$decision"
    name: verdict

# The checker exits 0 for both yes and no.
verdict.allow = no
Reason = adult price below child price`,
    },
  ],
  steps: [
    {
      prompt: 'Which change would have queued the missed push and still ignored a docs-only edit?',
      choices: [
        { label: "include: ['shop/**', 'Offers/**']", feedback: 'Git paths are case-sensitive. Offers and offers refer to different folders.' },
        { label: "include: ['shop/**', 'offers/**']", feedback: 'The push matches main and a file now matches the second pattern. Documentation remains outside both folders.' },
        { label: "include: ['shop/**', 'offers/*/base.json']", feedback: 'The second pattern covers base.json one folder down. The new pass has a different filename.' },
      ],
      correct: 1,
      evidence: 'b',
      clue: 'Change 604 names the branch, the only changed file and the two allowed folders. The existing include list misses offers/winter/pass.json.',
      hint: 'Compare the full changed path, including case, with each include list.',
      outcome: 'A replay of the push now queues a run. A docs-only push does nothing.',
    },
    {
      prompt: 'Which Publish header waits for the required inputs without delaying the shop for usage reporting?',
      choices: [
        { label: 'dependsOn: [Metrics, Validate]', feedback: 'A slow Pack could still finish after Publish starts. Waiting for the usage report cannot guarantee the bundle is ready.' },
        { label: 'dependsOn: [Pack, Metrics]', feedback: 'This happened to take longer than Validate in run 822. A faster report next time could still let an unchecked fare through.' },
        { label: 'dependsOn: [Pack, Validate]', feedback: 'Pack and Validate can start together. Publish waits for both required results and leaves Metrics independent.' },
      ],
      correct: 2,
      evidence: 'a',
      clue: 'Run 822 shows Publish starting one second after Pack and 21 seconds before Validate finished. Its header names only Pack.',
      hint: 'Draw an arrow from every job whose result Publish needs.',
      outcome: 'Publish waits for the last producer. A completed check can still carry a rejection.',
    },
    {
      prompt: 'Which Publish condition accepts the positive verdict and retains the normal success requirement?',
      choices: [
        { label: "and(succeeded(), eq(dependencies.Validate.outputs['verdict.allow'], 'yes'))", feedback: 'This reads the named step’s output in the same stage. Both a successful run so far and the value yes are required.' },
        { label: "or(succeeded(), eq(dependencies.Validate.outputs['verdict.allow'], 'yes'))", feedback: 'A healthy checker can return no. With or, the successful job status alone would release the bad price.' },
        { label: "and(succeeded(), eq(dependencies.Validate.outputs['allow.verdict'], 'yes'))", feedback: 'The lookup key puts the step first. This reverses the output name and the step name, so a valid approval would be missed.' },
      ],
      correct: 0,
      evidence: 'd',
      clue: 'The script names its step verdict and exports allow. Exit code 0 proves the checker ran, even when its answer is no.',
      hint: 'Read the logging command. Which part names the variable, and which YAML property names the step?',
      outcome: 'The bad fare stays out of the shop. Bea corrects the prices and the next approved bundle goes live.',
    },
  ],
  recall: {
    prompt: 'Explain to Bea why a push, a finished job and a successful job each tell you something different.',
    model: 'A push queues a run only if the trigger matches. Publish needs explicit dependencies to wait for both jobs. Validate can finish successfully and still reject a price, so Publish must test succeeded() and the verdict.allow output.',
    points: ['Connect the branch and file path to queueing.', 'Name both jobs Publish waits for.', 'Distinguish a successful check from a yes verdict.'],
  },
  transfer: {
    prompt: 'Publish moves to the next stage. Its condition stays on the job. Which reference now reads the same output?',
    exhibit: `- stage: Shop
  # Pack and Validate run here
- stage: Release
  dependsOn: Shop
  jobs:
  - job: Publish
    # condition goes here`,
    choices: [
      { label: "dependencies.Shop.outputs['Validate.verdict.allow']", feedback: 'Use that form in a condition on the Release stage itself. The question puts the condition inside a job.' },
      { label: "dependencies.Validate.outputs['verdict.allow']", feedback: 'That finds a job in the current stage. Validate belongs to the preceding stage now.' },
      { label: "stageDependencies.Shop.Validate.outputs['verdict.allow']", feedback: 'At job scope, stageDependencies selects the earlier stage, then the producing job and its step output.' },
    ],
    correct: 2,
  },
  rule: 'Match the trigger, wait for every producer and check both job status and business approval at the right scope.',
  sources: [
    { label: 'Azure Repos CI path filters', url: 'https://learn.microsoft.com/en-us/azure/devops/pipelines/repos/azure-repos-git?view=azure-devops' },
    { label: 'Azure Pipelines conditions', url: 'https://learn.microsoft.com/en-us/azure/devops/pipelines/process/conditions?view=azure-devops' },
    { label: 'Outputs within and across stages', url: 'https://learn.microsoft.com/en-us/azure/devops/pipelines/process/expressions?view=azure-devops' },
  ],
}
