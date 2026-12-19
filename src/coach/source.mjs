export default [
  [
    "cp-author-vote", "2.1", "Countable review votes", "guide/2.1/2",
    "Separate the minimum reviewer count from the requester’s eligibility to supply one of the votes.", ["cp-reset-vote","cp-review-path"],
    "An Azure Repos PR needs two approvals and the requester’s vote is excluded. The requester and one teammate vote yes. How many more independent approvals are required?",
    "One more. Only the teammate’s vote counts toward the minimum of two."
  ],
  [
    "cp-reset-vote", "2.1", "Invalidating approval votes", "investigate/2.1",
    "Identify what changed after review and decide which previous votes must remain visible.", ["cp-author-vote","cp-stale-check"],
    "An Azure Repos PR has two approvals and one rejection. Under the policy that resets approval votes only, what remains after another source push?",
    "The two approvals are cleared and the rejection remains. Fresh approval and resolving blocking feedback are separate requirements."
  ],
  [
    "cp-validation", "2.1", "Pre-merge build validation", "review/peer/peer-2.1-b",
    "Identify the protected target and the paths for which validation must complete before merge.", ["cp-stale-check","cp-pr-trigger"],
    "A test suite runs only after a push to main. What change would stop a failing Azure Repos PR before it enters main?",
    "Make a validation build required on the target branch. A post-merge failure signals that the branch has already changed."
  ],
  [
    "cp-review-path", "2.1", "Path-specific reviewers", "guide/2.1/2",
    "Identify the team that must review the change and restrict its required-reviewer policy to the relevant files.", ["cp-validation","cp-author-vote"],
    "Two general reviewers approve a change under billing. Finance has not reviewed it. What additional policy would make the finance vote compulsory for billing changes?",
    "Require the finance reviewer group on the relevant paths. An ordinary minimum can be met by other people."
  ],
  [
    "cp-owners", "2.1", "Last matching owner rule", "review/peer/peer-2.1-a",
    "Read `CODEOWNERS` from top to bottom and keep the last matching line for the changed path.", ["cp-multi-owner","cp-protection"],
    "An API file matches a specific `@payments` rule, then a later wildcard with `@platform`. Assuming both are eligible, who owns the file?",
    "`@platform`. The last matching line controls ownership. Place the more specific exception later if it should win."
  ],
  [
    "cp-strategy-match", "2.1", "Branch lifetime", "guide/2.1/1",
    "Compare how long a change needs isolation with how long a production version must receive fixes.", ["cp-flow-path","cp-release-fix","cp-backport-review"],
    "The team ships daily from main but must patch last year’s supported version independently. Can short-lived feature branches coexist with a maintained release branch?",
    "Yes. Integrate current changes frequently while preserving a separate supported line for targeted fixes."
  ],
  [
    "cp-release-fix", "2.1", "Selective backports", "build/git",
    "Start from the destination release line and bring across only the verified fix.", ["cp-backport-review","cp-pick-order"],
    "Main has a critical fix followed by three unrelated features. A maintenance release needs only that independent fix. What belongs in its PR?",
    "Create a branch from the maintenance tip, cherry-pick the fix and test that change against the destination before merging."
  ],
  [
    "cp-squash", "2.1", "One commit per PR", "guide/2.1/3",
    "Count how many commits should remain visible on the target after completion.", ["cp-linear","cp-policy-combination"],
    "The team changes its requirement. Keep all seven commits individually on main, replaying them in a linear history. Which Azure Repos completion method fits?",
    "Use rebase and fast-forward. Squashing would collapse the series. Replaying can give the seven commits new IDs."
  ],
  [
    "cp-linear", "2.1", "Linear history", "guide/2.1/3",
    "Draw the parents of the resulting commits and check whether any commit would have two parents.", ["cp-squash","cp-policy-combination"],
    "A team rebases its branch and deliberately creates a merge commit. What violates the linear history requirement?",
    "The final merge still has multiple parents. A rebase followed by fast-forward, or a squash, can keep the target linear."
  ],
  [
    "cp-protection", "2.1", "Required code owner review", "review/peer/peer-2.1-a",
    "Identify the owner of the changed path and check whether branch rules make an owner’s approval mandatory.", ["cp-owners","cp-multi-owner","cp-policy-combination"],
    "The correct team appears as a requested reviewer. The PR still merges without a code owner vote. What enforcement should you check?",
    "Inspect the target’s branch protection or ruleset for required code owner review. A request alone only asks for feedback."
  ],
  [
    "cp-merge-group", "2.1", "Merge queue checks", "investigate/2.1",
    "Identify the commit that the queue proposes to merge and the event that runs checks on it.", ["cp-validation","cp-stale-check"],
    "The PR’s required check is green. The queued merge candidate combines it with an earlier PR. Which additional GitHub event lets the check run against that candidate?",
    "Add `merge_group` to the relevant workflow. The new combined commit needs its own reported check."
  ],
  [
    "cp-multi-owner", "2.1", "Alternative code owners", "review/peer/peer-2.1-a",
    "Check which matching line survives and whether it lists all intended eligible owners.", ["cp-owners","cp-protection"],
    "A matching GitHub `CODEOWNERS` line lists `@legal` and `@risk` together. Does the standard required code owner review rule by itself require one approval from each?",
    "No. An eligible owner from either can supply that required review. Independent approvals from both groups need an additional control."
  ],
  [
    "cp-policy-combination", "2.1", "Overlapping GitHub rulesets", "guide/2.1/3",
    "Combine every applicable restriction before choosing the permitted target history.", ["cp-linear","cp-protection","cp-squash"],
    "One active ruleset requires one approval. A second requires two and a linear history. With no bypasses, what must change in a proposal with two approvals and a merge commit?",
    "The approvals satisfy the stricter count. Use an allowed linear completion method such as a squash to avoid the merge commit."
  ],
  [
    "cp-stale-check", "2.1", "Stale merge validation", "investigate/2.1",
    "Ask whether the source changed after review or whether another PR moved the target used by validation.", ["cp-validation","cp-reset-vote","cp-merge-group"],
    "Azure Repos expires validation immediately on a protected-target update. A different PR lands on main while this source branch stays unchanged. What must run again?",
    "Validate against the updated target. The source branch stayed the same, but the code in the proposed merge can differ."
  ],
  [
    "cp-backport-review", "2.1", "Separate release-line reviews", "brief/3.5-06",
    "Choose each supported branch tip independently, then revalidate the fix on both lines.", ["cp-release-fix","cp-strategy-match","cp-pick-order"],
    "A cherry-pick applies cleanly to `release/5` after passing tests on `release/6`. What remains to establish that it is safe for `release/5`?",
    "Run the required checks for `release/5`. A clean textual application alone cannot establish runtime compatibility."
  ],
  [
    "cp-rail-start", "2.1", "Choosing a repair branch base", "build/git",
    "Locate the supported production tip before bringing in the single required change.", ["cp-release-fix","cp-backport-review","cp-strategy-match"],
    "The production release branch has a separate hotfix missing from main. Where should a patch branch start to preserve that hotfix?",
    "Use the current production release tip. Bring the required mainline fix onto it and validate the resulting patch."
  ],
  [
    "cp-rail-review", "2.1", "Automated and human checks", "review/peer/peer-2.1-b",
    "Select the paths that need validation and decide which reviewer policy is required in addition to the build.", ["cp-review-path","cp-validation","cp-stale-check"],
    "Finance approves a fares change but the integration tests fail. Which independent Azure Repos control should still stop the PR?",
    "A required build validation policy. Finance approval meets a human review requirement and cannot replace a failed automated check."
  ],
  [
    "cp-pointers", "2.2", "Recognizing a Git LFS pointer", "brief/2.2-02",
    "Read the pointer metadata, then identify where the full object is stored.", ["cp-large-audio"],
    "A checkout shows an LFS pointer even though Git itself cloned successfully. What two things should you verify before assuming the image is corrupt?",
    "Check the local Git LFS setup and access to the matching LFS object store. The pointer describes where the real content can be retrieved."
  ],
  [
    "cp-large-audio", "2.2", "Sharing LFS tracking rules", "guide/2.2/4",
    "Locate the versioned file that tells every checkout which binary paths use LFS.", ["cp-pointers"],
    "A colleague tracks new WAV files locally but forgets to commit `.gitattributes`. What is missing from everyone else’s clone?",
    "The shared pattern that selects the LFS filter. Commit the tracking rule so later additions use the same handling."
  ],
  [
    "cp-sparse", "2.2", "Narrowing a working tree", "brief/2.2-03",
    "Separate the paths you need to see from the amount of history the clone should transfer.", ["cp-monorepo"],
    "A developer wants two service folders with access to full commit history. Which mechanism limits the visible paths while keeping that history?",
    "Sparse checkout selects the paths to populate. A shallow clone restricts historical depth."
  ],
  [
    "cp-monorepo", "2.2", "Large repository maintenance", "brief/2.2-03",
    "Distinguish maintaining repository performance from choosing a subset of paths for one developer.", ["cp-sparse"],
    "The team has already limited each working tree with sparse checkout. Which Git tool can still help configure large-repository defaults and background maintenance?",
    "Scalar. It addresses maintenance and performance settings, a separate need from the local folder selection."
  ],
  [
    "cp-release-tag", "2.2", "Annotated tag metadata", "investigate/2.2",
    "Check which object records the release message and whether it names the approved commit.", ["cp-publish-one"],
    "An engineer creates a lightweight tag on the correct commit. Which additional information would an annotated tag carry?",
    "An annotated tag can carry its own tagger identity, date and release message. A lightweight tag is only a reference."
  ],
  [
    "cp-revert", "2.2", "Undoing a published change", "compare/git",
    "Decide whether the branch needs the inverse of an existing change or a selected change from elsewhere.", ["cp-revert-merge"],
    "A shared branch has A, B and C in order. B is wrong, C is needed. What does reverting B preserve?",
    "The original commits stay in published history and a new commit applies B’s inverse. Resolve any overlap with C and test both behaviors."
  ],
  [
    "cp-unstage", "2.2", "Unstaging an edit", "guide/2.2/1",
    "Name the working tree, index and source version before choosing a restore command.", ["cp-restore-index","cp-restore-path"],
    "The tracked file `draft.md` has version A in `HEAD` and B both staged and on disk. What remains after `git restore --staged -- draft.md`?",
    "The index returns to A while the working file stays B. The local edit remains available to review."
  ],
  [
    "cp-lost-ref", "2.2", "Recovering a local commit", "guide/2.2/3",
    "Look for the old reference on the machine that held it, then preserve the recovered commit.", [],
    "A commit existed only on a colleague’s laptop before a local branch pointer moved. Where should the team search for the old reference first?",
    "Search the original laptop’s local reflog. Create a reference while the commit is still available, since a new clone does not inherit that local history."
  ],
  [
    "cp-restore-path", "2.2", "Recovering one file", "investigate/2.2",
    "Pick the source revision and one path, then check what would change in the working tree.", ["cp-restore-index","cp-unstage"],
    "The index holds a staged change to `guide.md`. You run `git restore --source=v4 -- guide.md` after saving local changes. Which copy becomes v4?",
    "The working copy becomes v4. The staged version remains in the index because the command did not target it."
  ],
  [
    "cp-pick-order", "2.2", "Dependent cherry-picks", "build/git",
    "Identify prerequisites before deciding whether a single cherry-pick is safe.", ["cp-release-fix","cp-backport-review"],
    "The maintenance line already contains the required helper. The next fix is otherwise independent. What should you replay?",
    "Confirm compatibility, apply only the missing fix and validate it against the existing helper."
  ],
  [
    "cp-range-read", "2.2", "Two-dot commit ranges", "review/peer/peer-2.2-a",
    "Distinguish the commits selected by git log from the snapshots that git diff compares.", [],
    "The main and ticket branches diverged. What changes if `git log main..ticket` becomes `git log ticket..main`?",
    "The direction reverses. The new range lists commits reachable from main but absent from ticket."
  ],
  [
    "cp-publish-one", "2.2", "Publishing exactly one tag", "investigate/2.2",
    "Identify the reviewed tag and keep local creation separate from remote publication.", ["cp-release-tag"],
    "Several unapproved tags exist locally alongside `v7`. Which explicit source reference should you push to publish only the approved tag?",
    "Use the explicit ref `refs/tags/v7` in the push to the intended remote. A blanket `--tags` would include the other tags too."
  ],
  [
    "cp-worktree-hotfix", "2.2", "An independent Git checkout", "guide/2.2/1",
    "Identify which local edits must remain untouched when urgent work begins elsewhere.", [],
    "A tracked file has an unfinished staged edit. Can a linked worktree for an unused maintenance branch have a different index without duplicating all Git objects?",
    "Yes. Each linked worktree has its own checkout and index while sharing the repository’s object store."
  ],
  [
    "cp-revert-merge", "2.2", "Selecting a mainline parent", "compare/git",
    "Determine which line of development must be kept before undoing the merge’s contribution.", ["cp-revert"],
    "A merge’s second parent is the baseline you must keep. Which mainline parent number identifies that baseline to `git revert`?",
    "Use `-m 2`. The parent number identifies the version against which Git determines the merge change to reverse."
  ],
  [
    "cp-restore-index", "2.2", "Reading the staged version", "guide/2.2/1",
    "Track what version is present in `HEAD`, the index and the working copy before selecting a source.", ["cp-unstage","cp-restore-path"],
    "`HEAD` holds A, the index B and the working file C. You need to inspect B without losing C. Is a working-tree restore a safe first step?",
    "No. It would replace C with B. Inspect the staged content directly, for example with `git show :plan.yml` for the tracked path `plan.yml`."
  ],
  [
    "cp-rail-pick", "2.2", "Replaying only the approved fix", "build/git",
    "Check out the maintenance-based repair branch and identify the one change to replay.", ["cp-pick-order","cp-release-fix","cp-backport-review"],
    "An independent fare fix already exists on main. What changes if the team merges all of main instead of cherry-picking only that fix?",
    "The merge can carry other work from main. A targeted cherry-pick replays the selected change on the repair line."
  ],
  [
    "cp-rail-undo", "2.2", "Repairing published release history", "compare/git",
    "Preserve the accepted commits and isolate the inverse change needed in the repair PR.", ["cp-revert","cp-revert-merge"],
    "A bad release commit is followed by a useful log improvement that touches the same lines. What should the team watch for during a targeted revert?",
    "Overlapping edits can conflict. Resolve the inverse change with the log behavior intact and test both paths."
  ]
]
