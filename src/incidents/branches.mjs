export const branches = {
  id: '2.1',
  title: 'The fix stuck in the merge queue',
  brief: 'Weekend tickets show the wrong return date on the supported kiosk release. Main already contains a fix alongside unfinished spring fares. A backport passed its pull request checks, then stalled in the GitHub merge queue.',
  stakes: 'Ship only the date correction, require review of the final change and get the queued combination tested.',
  primer: {
    title: 'Know which code a check approved',
    text: 'A release branch supports one shipped line while main moves on. A backport applies a selected change to that older line. A pull request (PR) proposes the change. A merge queue can test the result against the latest target and changes ahead in the queue.',
    example: `main          A → B → C → D
release/7     A → B
backport      A → B → D′`,
    why: 'If D is independent, cherry-picking it reapplies its change as D′. Reviews cover a particular change. A passing PR check alone may say nothing about the combined commit the queue is testing.',
  },
  evidence: [
    {
      id: 'a',
      label: 'Review capacity',
      caption: 'North office staffing',
      body: `Eligible reviewers    5
Reviewers online      4
Typical review time   11 minutes
Escalations           none`,
    },
    {
      id: 'b',
      label: 'Branch log',
      caption: 'Independent, single-parent commits on main, newest first',
      body: `c716ef0  corrected weekend date, self-contained
b425dac  spring discount engine, awaiting approval
a2941bb  new fare table, awaiting approval
0dd7c21  release/7 tip and production version

Target release/7 requires a PR. No new fares.`,
    },
    {
      id: 'c',
      label: 'Checks timeline',
      caption: 'GitHub Actions workflow and queue records',
      body: `name: Verify
on: [pull_request]
# job kiosk-tests is required

PR head       kiosk-tests passed
Queue group   waiting for kiosk-tests
Queue event   merge_group / checks_requested
Runs created  0 for the queue group`,
    },
    {
      id: 'd',
      label: 'Review standard',
      caption: 'Current protection requires two approvals on release/7',
      body: `After any push that changes the diff
- Dismiss every previous approval.
- Obtain both approvals again.
- Do not let a single final reviewer carry older votes.

Latest activity
10:00  two approvals
10:08  date parser edited and pushed`,
    },
  ],
  steps: [
    {
      prompt: 'Which branch and PR plan delivers the smallest eligible change to the kiosks?',
      choices: [
        { label: 'Branch from main, revert c716ef0 and open a PR to release/7.', feedback: 'That removes the wanted correction from a branch that still contains the two unapproved fare changes.' },
        { label: 'Branch from release/7, cherry-pick c716ef0 and target release/7.', feedback: 'The fix is self-contained. Reapplying that one commit to the supported line avoids bringing either fare change into the PR.' },
        { label: 'Branch from release/7, merge main and open a PR to release/7.', feedback: 'A merge brings the intervening fare changes with the fix. The branch name alone cannot isolate the patch.' },
      ],
      correct: 1,
      evidence: 'b',
      clue: 'The branch log locates the supported tip below two unapproved changes and identifies a self-contained correction above them.',
      hint: 'Start with the exact production line and count how many new commits the release is allowed to accept.',
      outcome: 'The PR contains only the weekend correction. A reviewer spots one more date format and the author updates the patch.',
    },
    {
      prompt: 'Keep two required reviews. Which additional GitHub protection enforces the review standard after the edit?',
      choices: [
        { label: 'Dismiss stale approvals when new commits change the PR diff.', feedback: 'The diff changed after the two reviews. Dismissing stale approvals makes both required votes apply to the updated work.' },
        { label: 'Require someone else to approve the most recent reviewable push.', feedback: 'That can preserve earlier reviews and require only a final independent approval. This standard requires both approvals again.' },
        { label: 'Require every conversation to be resolved before merging.', feedback: 'Resolving comments does not invalidate votes that approved an earlier version of the diff.' },
      ],
      correct: 0,
      evidence: 'd',
      clue: 'The edit happened after both votes. The standard requires every old approval to be dismissed when the reviewed diff changes.',
      hint: 'Compare the number of renewed approvals with the number of approvals required in total.',
      outcome: 'Both reviewers approve the changed patch. The PR reaches the queue with its review requirement satisfied.',
    },
    {
      prompt: 'Which workflow trigger list keeps PR validation and makes the required check run on the queued combination?',
      choices: [
        { label: 'on: [pull_request, merge_group]', feedback: 'The PR check still runs and the separate merge_group event starts a check against the queue’s candidate commit.' },
        { label: 'on: [pull_request, pull_request_review]', feedback: 'A review event concerns the PR. It cannot cover the different commit assembled by the merge queue.' },
        { label: 'on: [pull_request, workflow_dispatch]', feedback: 'Manual dispatch adds an operator action. The workflow would still ignore the queue event requesting checks.' },
      ],
      correct: 0,
      evidence: 'c',
      clue: 'The requested check exists and passed for the PR. Zero workflows started for the later checks_requested event on the group.',
      hint: 'Compare the event in the queue record with the names in the workflow trigger list.',
      outcome: 'The queue receives a result for the combined commit. The reviewed patch can reach release/7 without the spring fares.',
    },
  ],
  recall: {
    prompt: 'Tell the release manager how you kept the fare changes out and why the final code needed two kinds of verification.',
    model: 'Start from release/7 and cherry-pick only the independent fix into a PR. Dismiss stale approvals when the diff changes so both reviewers approve the current patch. Run the required workflow on merge_group to test the combination the queue proposes.',
    points: ['Isolate the fix on a branch based on the release.', 'Relate the two new approvals to the changed diff.', 'Distinguish a PR head check from a queue check.'],
  },
  transfer: {
    prompt: 'A second repository keeps two required approvals but changes its review policy. Which GitHub option now fits?',
    exhibit: `Keep prior approvals when code changes.
Require someone other than the latest pusher
to approve the most recent reviewable push.
Do not reset every reviewer.`,
    choices: [
      { label: 'Require approval for the latest reviewable push.', feedback: 'This requires an independent review of the most recent push while allowing earlier approvals to remain.' },
      { label: 'Dismiss all stale PR approvals on a changed diff.', feedback: 'This would invalidate previous approvals and force both votes to be renewed.' },
      { label: 'Require two reviews with no extra push restriction.', feedback: 'Two old reviews could still count without anyone checking the most recent change.' },
    ],
    correct: 0,
  },
  rule: 'Backport only the approved change, invalidate reviews as required and test the commit the merge queue actually proposes.',
  sources: [
    { label: 'Release branch strategy and porting fixes', url: 'https://learn.microsoft.com/en-us/azure/devops/repos/git/git-branching-guidance?view=azure-devops' },
    { label: 'Git cherry-pick', url: 'https://git-scm.com/docs/git-cherry-pick' },
    { label: 'GitHub branch protections and reviews', url: 'https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches' },
    { label: 'GitHub merge queue checks', url: 'https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/managing-a-merge-queue' },
  ],
}
