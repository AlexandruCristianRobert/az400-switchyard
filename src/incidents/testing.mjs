export const testing = {
  id: '3.2',
  title: 'One seat, two tickets',
  brief: 'Two families booked the same window seat. Replaying a checkout test in Azure Pipelines exposes a failed assertion, yet one run is green and another has an empty Tests tab.',
  stakes: 'Make both runs tell the truth. Then keep changes with too little test coverage out of main.',
  primer: {
    title: 'Separate execution, reporting and enforcement',
    text: 'A test runner executes assertions and may write a results file. A publishing task turns that file into a report. A branch policy decides which signals must pass before a pull request can merge.',
    example: `Runner exit 0      the process reports success
JUnit failures 1   one assertion failed
Diff coverage 3/5  tests ran 60% of changed lines`,
    why: 'These numbers answer different questions. A report can contain a failure that the command never returned, and even a green test suite can leave changed code untested.',
  },
  evidence: [
    {
      id: 'a',
      label: 'PR 148',
      caption: 'Azure Repos, .NET project, SeatCI pipeline',
      body: `# azurepipelines-coverage.yml
coverage:
  status:
    diff:
      target: 85%

SeatCI               succeeded (required)
SeatCI/codecoverage  failed (advisory)
Full coverage        92%
Changed lines        16 of 20 covered`,
    },
    {
      id: 'b',
      label: 'Run 391',
      caption: 'New adapter, same test job and results path',
      body: `09:02  SeatTests      exit 1
09:02  results.xml    written, 1 failure
09:02  Publish tests  skipped by default condition

Report on passing and failing runs.
Do not start reporting after cancellation.`,
    },
    {
      id: 'c',
      label: 'Replay data',
      caption: 'Test fixture reserved for the checkout suite',
      body: `Coach      Vista
Order one  A12
Order two  A12
Expected   one reservation plus one rejection
Cleanup    successful`,
    },
    {
      id: 'd',
      label: 'Run 390',
      caption: 'Legacy adapter and its publishing task',
      body: `SeatTests exit 0    legacy adapter always returns 0
results.xml header  <testsuite tests="24" failures="1">
Tests tab           23 passed, 1 failed
Job                 Succeeded

- task: PublishTestResults@2
  inputs:
    testResultsFormat: JUnit
    testResultsFiles: results.xml`,
    },
  ],
  steps: [
    {
      prompt: 'The legacy adapter must stay in service this week. Which publisher input should make a reported assertion failure fail the job?',
      choices: [
        { label: 'failTaskOnFailureToPublishResults: true', feedback: 'That guards against an upload error. The Tests tab already shows a successful upload.' },
        { label: 'failTaskOnMissingResultsFile: true', feedback: 'The file exists and the publisher read it. This option only catches a search that finds no results file.' },
        { label: 'failTaskOnFailedTests: true', feedback: 'PublishTestResults@2 can fail when it reads failed tests. The default is false, which explains the green run.' },
      ],
      correct: 2,
      evidence: 'd',
      clue: 'Run 390 combines exit 0, one failed assertion in a published file and no setting that turns that failure into task failure.',
      hint: 'Find the run where the file reached the Tests tab. Which part of the process actually failed?',
      outcome: 'The legacy job goes red and the failed assertion is still visible.',
    },
    {
      prompt: 'Which condition belongs on the publisher for the new adapter, given the team’s cancellation rule?',
      choices: [
        { label: 'condition: succeededOrFailed()', feedback: 'The publisher runs after either test outcome in this job. Cancellation excludes it, and the runner’s original failure still counts.' },
        { label: 'condition: always()', feedback: 'This can start the publisher during cancellation too. The team explicitly ruled that out.' },
        { label: 'condition: failed()', feedback: 'The failed replay would be reported, but every passing run would lose its test history.' },
      ],
      correct: 0,
      evidence: 'b',
      clue: 'Run 391 wrote the XML before returning a failing status. The publisher was skipped, and this run note also states the cancellation rule.',
      hint: 'Separate a failed test command from a canceled run.',
      outcome: 'The new adapter keeps its failed exit code and its report now appears alongside the job log.',
    },
    {
      prompt: 'How can main enforce the existing coverage target even when all assertions pass?',
      choices: [
        { label: 'Require the successful SeatCI build again.', feedback: 'The build is already required and passed. That requirement never checks the separate coverage status.' },
        { label: 'Require the SeatCI/codecoverage PR status.', feedback: 'Only 80% of changed lines ran. Making the published coverage status required blocks the merge until the 85% target is met.' },
        { label: 'Raise the diff target and keep it advisory.', feedback: 'A tougher advisory threshold still permits a manual merge despite a failed coverage status.' },
      ],
      correct: 1,
      evidence: 'a',
      clue: 'PR 148 shows the diff target and two independent statuses. A successful build and 92% full coverage coexist with a failed advisory check.',
      hint: 'Find which status describes changed lines, then inspect its enforcement setting.',
      outcome: 'The pull request waits for tests that exercise at least 17 of the 20 changed lines.',
    },
  ],
  recall: {
    prompt: 'A teammate says the Tests tab, a green pipeline and permission to merge all mean the same thing. Walk them through the two replays and PR 148.',
    model: 'The old adapter exits 0, so tell the publisher to fail on failed tests. The new one exits 1, so let the publisher run on success or failure. Require the separate diff coverage status because 16 of 20 misses 85%.',
    points: ['Connect failed assertions to failTaskOnFailedTests.', 'Keep the failure and publish the XML except on cancellation.', 'Apply the required coverage status to the changed lines.'],
  },
  transfer: {
    prompt: 'The legacy adapter now exits 0 without creating any XML. Which additional input catches that specific failure?',
    exhibit: `Search results.xml    0 matches
failTaskOnFailedTests: true
Expected               at least one result file`,
    choices: [
      { label: 'failTaskOnMissingResultsFile: true', feedback: 'This fails the task when the file pattern matches nothing, before any assertions could be read.' },
      { label: 'failTaskOnFailureToPublishResults: true', feedback: 'An upload failure is different from finding no input. This case needs the missing-file check.' },
      { label: 'failIfCoverageEmpty: true', feedback: 'That input belongs to the coverage publisher. The missing document here contains test results.' },
    ],
    correct: 0,
  },
  rule: 'Publish results after either test outcome, fail on the right signal and require the specific status that protects the merge.',
  sources: [
    { label: 'PublishTestResults@2 inputs', url: 'https://learn.microsoft.com/en-us/azure/devops/pipelines/tasks/reference/publish-test-results-v2?view=azure-pipelines' },
    { label: 'Step status and cancellation', url: 'https://learn.microsoft.com/en-us/azure/devops/pipelines/process/conditions?view=azure-devops' },
    { label: 'Diff coverage and branch protection', url: 'https://learn.microsoft.com/en-us/azure/devops/pipelines/test/review-code-coverage-results?view=azure-devops' },
    { label: 'PublishCodeCoverageResults@2 inputs', url: 'https://learn.microsoft.com/en-us/azure/devops/pipelines/tasks/reference/publish-code-coverage-results-v2?view=azure-pipelines' },
  ],
}
