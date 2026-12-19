export const maintenance = {
  id: '3.8',
  title: 'The brochure nobody can reproduce',
  brief: 'The winter brochure takes fourteen minutes to build. Publishing sometimes picks up the previous release, and last month’s approved PDF disappeared with its run. The travel desk needs a fix before the next print order.',
  stakes: 'Save time on repeat downloads, deliver exactly the approved PDF and keep the evidence for each production run.',
  primer: {
    title: 'Decide what can be rebuilt',
    text: 'A pipeline cache speeds up work that can be repeated after a miss. A pipeline artifact carries a particular output between jobs. A retention lease protects a selected run from automatic cleanup for a chosen duration.',
    example: `Repeatable   downloaded npm packages
Required     brochure.pdf from the approved run
History      producing run and its artifacts`,
    why: 'Azure Pipelines cache entries are immutable. Use a key that changes with the inputs. A file that must match the test result belongs to a specific run.',
  },
  evidence: [
    {
      id: 'a',
      label: 'Bundle trace',
      caption: 'Two jobs in one Azure DevOps Services YAML pipeline',
      body: `Proof    run 412 wrote and tested out/brochure.pdf
Print    dependsOn: Proof
Print    downloaded latest successful run, number 411
Result   previous ticket prices

Required  PDF from Proof in this run, no rebuild`,
    },
    {
      id: 'b',
      label: 'Cleanup notice',
      caption: 'Print audit requirement',
      body: `Project default    runs expire after 14 days
Production         keep run and PDF at least 90 days
Other builds       keep normal policy
Approval service   knows runId and definitionId
Use timed protection, no manual cleanup`,
    },
    {
      id: 'c',
      label: 'Hosted job profile',
      caption: 'Ten runs on the same branch, same operating system',
      body: `npm ci                   8 minutes
Render and test          6 minutes
package-lock.json        unchanged
npm_config_cache         $(Pipeline.Workspace)/.npm
Cache@2 path             $(npm_config_cache)
Current key              npm | "$(Build.BuildId)"
Exact cache hits         0 of 10`,
    },
    {
      id: 'd',
      label: 'Render history',
      caption: 'Proof test outcomes for the latest ten runs',
      body: `Price table             10 passed
French accents          10 passed
Image links             10 passed
Retries                  0
Median agent queue       3 seconds`,
    },
  ],
  steps: [
    {
      prompt: 'Which Cache@2 key reuses downloads across identical builds and creates a new entry when locked packages change?',
      choices: [
        { label: 'npm | "$(Agent.OS)" | package-lock.json', feedback: 'The operating system scopes the entry and the file segment hashes the lockfile. Keep running npm ci so a miss can rebuild dependencies.' },
        { label: 'npm | "$(Agent.OS)" | "$(Build.BuildId)"', feedback: 'Every run gets a new ID, even with identical packages. Adding the OS does not fix that source of misses.' },
        { label: 'npm | "$(Agent.OS)" | "package-lock.json"', feedback: 'The quoted filename becomes a literal string in the key. It will stay the same when the lockfile contents change.' },
      ],
      correct: 0,
      evidence: 'c',
      clue: 'The profile shows eight minutes in npm ci, a stable lockfile and a unique key on every run. The cache path already points at npm downloads.',
      hint: 'Which key segment can Azure Pipelines recognize as a file and hash by its contents?',
      outcome: 'A successful run fills the cache. The next run can reuse downloads while npm ci still follows the lockfile.',
    },
    {
      prompt: 'What should Proof and Print do so the correct PDF crosses the job boundary?',
      choices: [
        { label: 'Cache out/ by branch and restore it in Print.', feedback: 'That may miss or restore a file from an earlier run. Print requires a specific, tested document.' },
        { label: 'Publish an artifact and use download: current in Print.', feedback: 'Proof publishes the tested PDF. The dependent job can select that named artifact from this run even while the run is still in progress.' },
        { label: 'Publish an artifact and select the latest completed run.', feedback: 'This run is still executing Print. The latest completed run could still be 411.' },
      ],
      correct: 1,
      evidence: 'a',
      clue: 'The trace connects two different run numbers to the stale prices. Print already waits for Proof, so timing alone cannot select the document.',
      hint: 'Which run owns the reviewed document when Print begins?',
      outcome: 'Print consumes the exact file reviewed in run 412. Its prices match the proof.',
    },
    {
      prompt: 'Which retention change meets the audit window without extending the life of routine runs?',
      choices: [
        { label: 'Set project run retention to 90 days.', feedback: 'That affects ordinary builds across the project. The longer window is limited to production.' },
        { label: 'Add a 90-day lease to each production run.', feedback: 'A lease keyed to the producing run protects it from automatic deletion for the requested period. Its pipeline artifact stays with it.' },
        { label: 'Retain the production pipeline definition for 90 days.', feedback: 'The definition describes how to build. Keeping it alone does not preserve the run and its published PDF.' },
      ],
      correct: 1,
      evidence: 'b',
      clue: 'The audit notice requires timed protection for a subset of runs and already provides the identifiers needed by the lease API.',
      hint: 'Distinguish a project setting from a time-limited exception tied to one run.',
      outcome: 'The travel desk can retrieve the production proof for the audit. Routine runs continue to expire normally.',
    },
  ],
  recall: {
    prompt: 'Explain what should happen when a cache entry is missing, a PDF is missing or a production run is nearing cleanup.',
    model: 'A cache miss means npm ci downloads dependencies again. A missing approved artifact should stop Print because only the current run’s proof is acceptable. Add a timed lease to preserve that production run and its PDF.',
    points: ['Let the lockfile invalidate reusable downloads.', 'Identify the current run as the only acceptable PDF source.', 'Scope the retention lease to production runs.'],
  },
  transfer: {
    prompt: 'Only dependency timing changes after the registry moves closer. What should the team do for the fastest repeat builds?',
    exhibit: `Without cache    npm ci takes 15 seconds
With exact hit   restore 24 seconds, npm ci 6 seconds
Other jobs       unchanged
Artifact policy  unchanged`,
    choices: [
      { label: 'Keep caching because npm ci alone got faster.', feedback: 'The install step saves nine seconds but restoration adds 24. End-to-end time is what matters.' },
      { label: 'Use a single fixed cache key for every version.', feedback: 'The timing already assumes an exact hit. A broader key cannot remove that restore cost.' },
      { label: 'Drop the npm cache and keep the PDF artifact.', feedback: 'The cached path takes 30 seconds versus 15 without it. The required artifact still serves a different purpose.' },
    ],
    correct: 2,
  },
  rule: 'Cache only when it saves total time, pass required outputs as artifacts and extend retention for the exact runs that matter.',
  sources: [
    { label: 'Pipeline caching, keys and npm', url: 'https://learn.microsoft.com/en-us/azure/devops/pipelines/release/caching?view=azure-devops' },
    { label: 'Publish and download pipeline artifacts', url: 'https://learn.microsoft.com/en-us/azure/devops/pipelines/artifacts/pipeline-artifacts?view=azure-devops' },
    { label: 'Azure Pipelines retention leases', url: 'https://learn.microsoft.com/en-us/azure/devops/pipelines/policies/retention?view=azure-devops' },
    { label: 'Add a build lease', url: 'https://learn.microsoft.com/en-us/rest/api/azure/devops/build/leases/add?view=azure-devops-rest-7.1' },
  ],
}
