export const traceability = {
  id: '1.1',
  title: 'The bug with no trail',
  brief: 'A traveler reported that the journey planner drops the bicycle option after a language switch. Support found an active Azure Boards bug. The patch looks ready, but the test lead cannot trace it to a test.',
  stakes: 'Connect the report to its GitHub pull request, show the order of work and give the test lead a traceable acceptance check.',
  primer: {
    title: 'Give each relationship a meaning',
    text: 'A work item records the need or defect. After Azure Boards connects to a GitHub repository, AB# followed by a work item number can link a change to that record. Typed links between work items express relationships such as ordering and test coverage.',
    example: `Commit message   Restore language preference AB#115
Verified by      a linked test case with a recorded run`,
    why: 'A source link shows where code changed. A predecessor identifies work that must finish first. A test case link records intended coverage. A test result tells you whether a particular run passed.',
  },
  evidence: [
    {
      id: 'a',
      label: 'PR 96',
      caption: 'Connected GitHub repository, default branch main',
      body: `Azure Boards work item    614
GitHub PR title           Keep bicycle option AB#614
PR description            Restore translated option
Latest PR comment         Related to AB#614
Development links         none
Request                   add link only, no state change`,
    },
    {
      id: 'b',
      label: 'Support replay',
      caption: 'Customer service confirmation',
      body: `Route          Linden to Rose Pass
Initial view   English, bicycle selected
Changed to     French
Observed       bicycle option cleared`,
    },
    {
      id: 'c',
      label: 'Quality record',
      caption: 'The lead is editing bug 614',
      body: `Test Case 922
Select bicycle, then switch from English to French.
Expected     bicycle remains selected
Run result   pending

Report needs the test case that validates this bug.
Keep the bug open until the run actually passes.`,
    },
    {
      id: 'd',
      label: 'Queue handoff',
      caption: 'You are editing bug 614 in Azure Boards',
      body: `Task 608   restore bicycle codes in the translation file
Bug 614    preserve bicycle option after language switch

608 must finish before 614 can be verified.
Neither item is a subdivision or duplicate of the other.`,
    },
  ],
  steps: [
    {
      prompt: 'Which edit to PR 96 creates the missing Azure Boards link without requesting a state transition?',
      choices: [
        { label: 'Add “Related to AB#614” to the PR description.', feedback: 'In a connected repository a plain AB# reference in the PR description creates the link and leaves the work item state alone.' },
        { label: 'Move “AB#614” to the beginning of the PR title.', feedback: 'Changing position within the title does not help. A PR title or comment alone does not create this Azure Boards work item link.' },
        { label: 'Add “Closed AB#614” to the PR description.', feedback: 'This requests a state transition on a qualifying merge. The team needs the reference alone until testing is complete.' },
      ],
      correct: 0,
      evidence: 'a',
      clue: 'The repository is connected. The only existing mentions are in the title and a comment, leaving the recognized description field empty of the reference.',
      hint: 'Check both where the reference is written and which words come immediately before it.',
      outcome: 'Support opens PR 96 directly from bug 614. The bug remains active for verification.',
    },
    {
      prompt: 'Starting on bug 614, which link to task 608 records the required order?',
      choices: [
        { label: 'Add 608 as a Child of 614.', feedback: 'A child represents a subdivision of work. It does not record that one independent item must finish first.' },
        { label: 'Add 608 as a Successor of 614.', feedback: 'That reverses the order. The linked successor would be expected to finish after the current item.' },
        { label: 'Add 608 as a Predecessor of 614.', feedback: 'From the bug, the linked predecessor is the task that must finish first. A dependency query can now expose the ordering.' },
      ],
      correct: 2,
      evidence: 'd',
      clue: 'The handoff specifies both the record currently being edited and the item that must finish first. Direction depends on that starting point.',
      hint: 'Read the proposed relationship aloud from the open work item’s perspective.',
      outcome: 'The board shows why the bug is waiting on translation work. The link documents the dependency without changing either state.',
    },
    {
      prompt: 'Which relationship should the lead add from bug 614 to show its intended test coverage?',
      choices: [
        { label: 'Bug 614 Tests case 922.', feedback: 'Tests is the direction from the test case toward the item it verifies. This reverses their roles.' },
        { label: 'Bug 614 is Related to case 922.', feedback: 'A generic association loses the specific testing relationship the report consumes.' },
        { label: 'Bug 614 is Tested By case 922.', feedback: 'Tested By points from the bug to its validating case. The pending result remains separate from the coverage link.' },
      ],
      correct: 2,
      evidence: 'c',
      clue: 'The quality record identifies case 922 as the check for this bug and marks the actual execution pending.',
      hint: 'Which item is being tested, and which item describes the test?',
      outcome: 'The lead can find the acceptance check from the bug. Support waits for a passing run before confirming the fix.',
    },
  ],
  recall: {
    prompt: 'Explain to support what the PR link, dependency link and test link prove, and what still needs to happen.',
    model: 'AB#614 in the PR description links the code review without closing the bug. Task 608 is its predecessor. Case 922 tests the bug, so the bug is Tested By 922. A link alone cannot substitute for a passing test result.',
    points: ['Use the recognized GitHub field without a transition keyword.', 'Choose Predecessor from the correct direction.', 'Distinguish a test case link from its execution result.'],
  },
  transfer: {
    prompt: 'A different fix uses a transition keyword but merges into a maintenance branch. What should the owner expect from the PR integration?',
    exhibit: `Description    Closed AB#725
Default branch main
Merged into    release/7
Closed         valid state in this process
No other automation is configured.`,
    choices: [
      { label: 'The work item links and closes on this merge.', feedback: 'The integration can recognize the state name, but the merge did not target the default branch.' },
      { label: 'The work item links and keeps its current state.', feedback: 'A nondefault target permits the link. The PR state transition rule applies on a merge into the default branch.' },
      { label: 'Neither a link nor a state change is recorded.', feedback: 'The target branch restricts the state transition. A valid reference in the description can still create the link.' },
    ],
    correct: 1,
  },
  rule: 'Link source changes in a recognized field, record dependencies in the right direction and verify test results separately from coverage links.',
  sources: [
    { label: 'Link GitHub work to Azure Boards', url: 'https://learn.microsoft.com/en-us/azure/devops/boards/github/link-to-from-github?view=azure-devops' },
    { label: 'Azure Boards link types and directions', url: 'https://learn.microsoft.com/en-us/azure/devops/boards/queries/link-type-reference?view=azure-devops' },
    { label: 'Connect a GitHub repository to Azure Boards', url: 'https://learn.microsoft.com/en-us/azure/devops/boards/github/connect-to-github?view=azure-devops' },
  ],
}
