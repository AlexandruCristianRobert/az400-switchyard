export const agents = {
  id: '3.3',
  title: 'The printer that works only upstairs',
  brief: 'A new luggage label fits on screen but clips the valley name on paper. The station office has a private print simulator. Two Azure Pipelines jobs must check labels in different languages before the courier arrives.',
  stakes: 'Run both checks together on suitable machines. Keep the simulator private and leave unrelated jobs on the managed pool.',
  primer: {
    title: 'Find a machine, then a free slot',
    text: 'An agent is the worker that runs a job. A pool is a set of workers. In a self-hosted pool, a demand matches an advertised capability. Each parallel job lets the organization run one more job at the same time.',
    example: `pool:
  name: Office
  demands:
  - Agent.OS -equals Linux
  - Scanner`,
    why: 'Both demands must match. Scanner alone asks whether the capability exists. Two suitable agents can still run only one job at once if the organization has one self-hosted parallel job.',
  },
  evidence: [
    {
      id: 'a',
      label: 'Job request',
      caption: 'Proposed pool header for two independent print jobs',
      body: `pool:
  name: Loft
  demands:
  - Agent.OS -equals Linux
  - LabelKit

# Installed capabilities in Loft
L1   Linux    LabelKit=4
L2   Linux    LabelKit=4
L3   Linux    LabelKit=3
L4   Windows  LabelKit=4
# Current format requires Linux and version 4.`,
    },
    {
      id: 'b',
      label: 'Label sample',
      caption: 'French language preview',
      body: `Destination  Vallée des Mélèzes
Paper        72 mm
Font         Station Sans
Preview      1 line, no clipping`,
    },
    {
      id: 'c',
      label: 'Connectivity test',
      caption: 'Existing pools, same credentials and simulator address',
      body: `Microsoft-hosted Ubuntu    no private route
Self-hosted Loft           simulator responds
Self-hosted Studio         no private route

No public endpoint allowed.
Only the two print jobs need this connection.`,
    },
    {
      id: 'd',
      label: 'Queue snapshot',
      caption: 'Azure DevOps Services, 10:15, after matching the two correct agents',
      body: `Loft L1         French running
Loft L2         idle, eligible for German
German          waiting for parallelism
Organization
  Self-hosted parallel jobs        1 used of 1
  Microsoft-hosted parallel jobs   0 used of 2`,
    },
  ],
  steps: [
    {
      prompt: 'Which job placement fixes the timeout with the smallest change to the rest of the pipeline?',
      choices: [
        { label: 'Keep both jobs hosted and add a service connection.', feedback: 'A service connection supplies an identity. It cannot provide a missing network route to the private simulator.' },
        { label: 'Run the print jobs in Loft and keep other jobs hosted.', feedback: 'Loft already has a working private route. A pool override on those two jobs leaves ordinary builds managed.' },
        { label: 'Use Studio for printing and install the simulator client.', feedback: 'The client would still need to reach the remote service. Studio has no route to it.' },
      ],
      correct: 1,
      evidence: 'c',
      clue: 'Identical credentials work from only one pool. The reachability test also identifies which jobs need a private route.',
      hint: 'Compare the network paths before changing any credentials.',
      outcome: 'The simulator responds, but some labels still render differently depending on which worker picks up the job.',
    },
    {
      prompt: 'Keep the Linux demand. Which second demand leaves every compatible worker eligible and rules out the older renderer?',
      choices: [
        { label: 'LabelKit -equals 4', feedback: 'The equality check keeps L1 and L2, while the Linux demand removes L4. Version 3 no longer qualifies.' },
        { label: 'LabelKit', feedback: 'Existence alone matches version 3 too. That is why a job on L3 can yield an older layout.' },
        { label: 'Agent.Name -equals L1', feedback: 'Pinning one known good machine excludes the equally suitable L2 and prevents concurrent checks.' },
      ],
      correct: 0,
      evidence: 'a',
      clue: 'The current job asks only for the presence of LabelKit. The inventory shows different values on workers that pass the Linux test.',
      hint: 'A capability can be present with a value that the job cannot use.',
      outcome: 'Both remaining workers match the label format. One of them still sits idle while the German job waits.',
    },
    {
      prompt: 'What change permits both jobs to run at once with the machines already in place?',
      choices: [
        { label: 'Add a third Linux agent with LabelKit 4.', feedback: 'Another eligible worker does not increase the organization’s self-hosted concurrency limit.' },
        { label: 'Increase Microsoft-hosted parallel jobs to three.', feedback: 'Hosted capacity belongs to a different category and two of those slots are already free.' },
        { label: 'Increase self-hosted parallel jobs to two.', feedback: 'Two eligible agents plus two available self-hosted slots let the independent jobs overlap.' },
      ],
      correct: 2,
      evidence: 'd',
      clue: 'L2 is eligible and idle, while the organization has used its one self-hosted slot. The queue names parallelism as the limiting factor.',
      hint: 'An idle machine rules out one bottleneck. Which quota is full?',
      outcome: 'The two languages render together. The German preview now reproduces the clipped destination before printing.',
    },
  ],
  recall: {
    prompt: 'A colleague wants to add three machines. Explain how you would first diagnose a timeout, a wrong renderer and a queued job.',
    model: 'Check the route from the agent to the simulator. Match Linux and the exact LabelKit version with demands. If an eligible agent is idle, check whether the organization has an available self-hosted parallel job.',
    points: ['Separate network reachability from authentication.', 'Match both OS and version.', 'Check the right concurrency quota before adding machines.'],
  },
  transfer: {
    prompt: 'The print job moves to GitHub Actions. Which runs-on list selects every suitable runner and no others?',
    exhibit: `All are self-hosted and have the private route.
R1   linux    x64    kit4
R2   linux    ARM64  kit4
R3   linux    x64    kit3
R4   windows  x64    kit4
Both CPU architectures are supported.`,
    choices: [
      { label: 'runs-on: [self-hosted, x64, kit4]', feedback: 'This selects a Windows runner and excludes the supported Linux ARM64 runner.' },
      { label: 'runs-on: [self-hosted, linux, kit4]', feedback: 'GitHub requires every listed label on a single runner. R1 and R2 both qualify regardless of CPU.' },
      { label: 'runs-on: [self-hosted, linux, x64]', feedback: 'This includes R3 with the older renderer and omits R2. Architecture is the wrong filter.' },
    ],
    correct: 1,
  },
  rule: 'Check network access, match the required capabilities and verify parallel capacity before buying more agents.',
  sources: [
    { label: 'Azure Pipelines agent options', url: 'https://learn.microsoft.com/en-us/azure/devops/pipelines/agents/agents?view=azure-devops' },
    { label: 'Pool demands in YAML', url: 'https://learn.microsoft.com/en-us/azure/devops/pipelines/yaml-schema/pool-demands?view=azure-pipelines' },
    { label: 'Parallel jobs in Azure DevOps Services', url: 'https://learn.microsoft.com/en-us/azure/devops/pipelines/licensing/concurrent-jobs?view=azure-devops' },
    { label: 'Self-hosted GitHub runner labels', url: 'https://docs.github.com/en/actions/how-tos/manage-runners/self-hosted-runners/use-in-a-workflow' },
  ],
}
