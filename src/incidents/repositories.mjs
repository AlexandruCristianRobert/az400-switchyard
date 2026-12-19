export const repositories = {
  id: '2.2',
  title: 'The festival poster lost its captions',
  brief: 'A shared Git commit removed the French captions from a festival poster and fixed the station address in the same change. The print team wants the captions back, a record of the approved revision and a better home for future artwork.',
  stakes: 'Preserve the address fix and shared history. Mark the approved commit even though main has moved, then keep large design files versioned without adding full binaries to ordinary Git history.',
  primer: {
    title: 'Choose a file, a change or a reference',
    text: 'Git restore can copy one path from an older revision into the working tree for inspection. Git revert creates a new commit that reverses an earlier change. An annotated tag records a release name, message and tagger against a particular object.',
    example: `git restore --source=HEAD~1 -- poster.txt
git diff -- poster.txt`,
    why: 'These commands restore one file from the previous revision and show the unstaged difference. For large binaries, Git LFS keeps a small pointer in the repository and stores the content separately.',
  },
  evidence: [
    {
      id: 'a',
      label: 'Artwork intake',
      caption: 'Design repository, Git LFS installed and enabled on the remote',
      body: `Incoming    new .psd originals, about 180 MB each
History     no .psd files yet
Required    versioned artwork available to fresh clones
Avoid       storing each binary as an ordinary Git blob
Rule        share the tracking configuration in this repo`,
    },
    {
      id: 'b',
      label: 'Print approval',
      caption: 'After recovery, approved tag name is unused and repository tag signing is off',
      body: `Approved commit     e2750d2
Current HEAD        d340afb  next festival draft
Required tag        print-7
Tag metadata        tagger, date and message
Message             Winter proof
Create locally for review before publishing.`,
    },
    {
      id: 'c',
      label: 'History excerpt',
      caption: 'Current repair branch starts clean at 6ce910a',
      body: `6ce910a  remove French entries in text/fr.yml
         correct address in text/address.yml
1b03a0d  last complete French captions

Owner request
Restore text/fr.yml in the working tree only.
Inspect before staging. Keep the address change.`,
    },
    {
      id: 'd',
      label: 'Remote references',
      caption: 'Last fetch before the print manager opened the review',
      body: `origin/main          d340afb
origin/release/6     4a312f0
Last published tag   print-6
Working tree         clean`,
    },
  ],
  steps: [
    {
      prompt: 'Which command prepares just the requested repair for inspection before staging?',
      choices: [
        { label: 'git revert 6ce910a', feedback: 'Reverting the entire shared commit would also undo the correct address and create a commit before the requested inspection.' },
        { label: 'git restore --source=1b03a0d -- text/fr.yml', feedback: 'The source selects the complete captions. The path limits the repair, and without --staged it updates only the working tree.' },
        { label: 'git restore --source=1b03a0d --staged -- text/fr.yml', feedback: 'This selects the right content but places it in the index. The working tree would still contain the broken version.' },
      ],
      correct: 1,
      evidence: 'c',
      clue: 'The history identifies the last good revision and shows the mixed change. The owner asks for one unstaged path, keeping the other edit.',
      hint: 'Check the source revision, target path and whether the command writes the index.',
      outcome: 'The designer inspects the French diff. The team commits the repaired file with the address fix intact and approves that revision.',
    },
    {
      prompt: 'Which local command records the requested annotated tag against the approved revision?',
      choices: [
        { label: 'git tag -a print-7 -m "Winter proof" HEAD', feedback: 'HEAD points at the current draft. The message fits, but the tag would reference a newer commit than the approved proof.' },
        { label: 'git tag print-7 e2750d2', feedback: 'The commit is right, but this creates a lightweight tag without the requested annotation in this repository.' },
        { label: 'git tag -a print-7 -m "Winter proof" e2750d2', feedback: 'The explicit commit avoids the newer draft. The annotation records the release message, date and tagger.' },
      ],
      correct: 2,
      evidence: 'b',
      clue: 'The approval gives a commit distinct from HEAD and requires metadata beyond the tag name.',
      hint: 'Would this still mark the right proof after a new commit lands?',
      outcome: 'The print manager verifies the annotated tag locally before the team publishes it.',
    },
    {
      prompt: 'What should the designers configure before adding the first original artwork?',
      choices: [
        { label: 'Ignore *.psd and commit the shared .gitignore file.', feedback: 'Ignoring the originals prevents normal tracking. Fresh clones would have no versioned originals to retrieve.' },
        { label: 'Enable sparse checkout and include only the artwork folder.', feedback: 'Sparse checkout changes what is present in a working tree. It does not change how committed binary contents are stored.' },
        { label: 'Run git lfs track "*.psd" and commit .gitattributes.', feedback: 'The shared rule lets LFS record pointers for newly added artwork. Commit the originals through LFS so other LFS-enabled clones can fetch them.' },
      ],
      correct: 2,
      evidence: 'a',
      clue: 'The artwork has never entered the repository. The requirement concerns how to store new binaries and share the tracking rule across clones.',
      hint: 'Check whether the chosen mechanism changes the storage of a versioned binary.',
      outcome: 'Each poster revision has a Git reference and large originals are stored through LFS. No history migration is needed.',
    },
  ],
  recall: {
    prompt: 'Explain to a designer why recovering text, marking an approval and adding artwork call for three different Git operations.',
    model: 'Restore only the French file from the known good commit so the address survives. Annotate the approved commit explicitly because HEAD moved. Track new PSDs with Git LFS and commit .gitattributes so fresh clones get the same rule.',
    points: ['Restore one path without staging or moving history.', 'Specify the approved commit and annotated tag.', 'Share the LFS tracking rule before adding originals.'],
  },
  transfer: {
    prompt: 'On another branch, the entire published commit is wrong. Which command records its inverse and keeps later shared history?',
    exhibit: `Clean repair branch
a1bc28d   newer unrelated edit to another file
45ab012   one ordinary commit, every change unwanted
193ada0   last good base
Create a new corrective commit without rewriting history.`,
    choices: [
      { label: 'git restore --source=193ada0 -- .', feedback: 'Restoring the whole old tree would also discard the later edit from the worktree and would create no inverse commit by itself.' },
      { label: 'git revert 45ab012', feedback: 'Revert records a new inverse commit for the unwanted patch. It leaves the later unrelated edit and prior shared history in place.' },
      { label: 'git cherry-pick 45ab012', feedback: 'Cherry-pick reapplies a selected change. The requested correction needs the inverse of that change.' },
    ],
    correct: 1,
  },
  rule: 'Restore a selected path, revert an unwanted shared change, annotate the exact approved commit and track new large binaries through LFS.',
  sources: [
    { label: 'Git restore options', url: 'https://git-scm.com/docs/git-restore' },
    { label: 'Git revert and shared history', url: 'https://git-scm.com/docs/git-revert' },
    { label: 'Git tag objects and annotations', url: 'https://git-scm.com/docs/git-tag' },
    { label: 'Configure Git LFS for file patterns', url: 'https://docs.github.com/en/repositories/working-with-files/managing-large-files/configuring-git-large-file-storage' },
    { label: 'How Git LFS pointers work', url: 'https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-git-large-file-storage' },
  ],
}
