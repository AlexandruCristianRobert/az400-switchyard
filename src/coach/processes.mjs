export default [
  [
    "cp-boards-link", "1.1", "Linking a work item", "investigate/1.1",
    "Check both the field carrying the Azure Boards reference and whether a state transition was requested.", ["cp-link-locations","cp-two-trackers","cp-boards-transitions"],
    "A connected GitHub PR puts `AB#712` in the title and mentions it again in a comment. What is the smallest change that creates a link without requesting a transition?",
    "Add `AB#712` to the PR description. A plain reference links the work item without requesting a new state."
  ],
  [
    "cp-double-fix", "1.1", "Several Boards transitions", "guide/1.1/2",
    "Circle every transition keyword and match each one to the immediately following work item.", ["cp-boards-transitions","cp-two-trackers","cp-boards-link"],
    "A PR merging to the default branch says “`Fixes AB#41, AB#42, Fixes AB#43`”. Which items are linked and which receive transition requests?",
    "All three are linked. The keywords apply to 41 and 43. The plain reference leaves 42 in its existing state."
  ],
  [
    "cp-link-locations", "1.1", "Recognized Boards references", "investigate/1.1",
    "Inspect the text in each record and select a field the GitHub integration actually reads.", ["cp-boards-link","cp-boards-transitions"],
    "A connected repository has `AB#504` in an issue comment. Can moving the same text to the issue description establish the missing work item link?",
    "Yes. The issue description is a supported location, as are commit messages and PR descriptions."
  ],
  [
    "cp-closed-bug", "1.1", "Closing GitHub issues", "guide/1.1/2",
    "Identify the tracking system and target branch before assuming a reference closes an issue.", ["cp-issue-transfer","cp-two-trackers","cp-cross-repo"],
    "A PR description contains “`Closes #52`”. Its target changes from a maintenance branch to the repository’s default branch. What happens when that PR merges?",
    "The closing keyword now applies to GitHub issue 52 on merge. A maintenance-branch merge alone would leave it open."
  ],
  [
    "cp-cross-repo", "1.1", "Cross-repository issue links", "guide/1.1/2",
    "Distinguish a GitHub issue reference from a Boards link before using a transition keyword.", ["cp-issue-transfer","cp-closed-bug","cp-two-trackers"],
    "A PR in `rail/web` should close issue 71 in `rail/api` on its default-branch merge. Which text distinguishes that issue from web issue 71?",
    "Use “`Fixes rail/api#71`” in the PR description. The owner and repository identify the intended tracker."
  ],
  [
    "cp-flow-path", "1.1", "GitHub flow sequence", "build/flow",
    "Rebuild the chain from work item to release and identify where teammates can review the change.", ["cp-draft","cp-strategy-match"],
    "An engineer committed a fix on a local branch. Why can a teammate on GitHub still be unable to review the diff?",
    "The branch may exist only locally. Publish it to the remote and open a PR so the team can review the proposed change."
  ],
  [
    "cp-draft", "1.1", "Draft pull requests", "guide/2.1/1",
    "Choose the point where a short-lived branch should become visible to reviewers.", ["cp-flow-path"],
    "A draft PR has passing checks and positive feedback. What step signals that its author wants to proceed toward merging?",
    "Mark it ready for review, then satisfy any outstanding repository protections before merging."
  ],
  [
    "cp-portfolio", "1.1", "Cross-repository planning", "brief/5.1-07",
    "Filter a GitHub project by the actual population you need to report on.", [],
    "A team wants one board for issues in three repositories, with an editable “Launch train” field. Which GitHub planning tool can supply it?",
    "A GitHub project can bring those repositories’ issues together and provide the shared custom field."
  ],
  [
    "cp-queue", "1.1", "Review bottlenecks", "investigate/1.2",
    "Check whether arrivals are outpacing review completions before starting more upstream work.", ["cp-board-cap","cp-blocker","cp-cfd-band"],
    "The review limit is four. Six reviews are open and two finish. How many new items fit if the team respects its limit?",
    "None yet. Four reviews remain, so the queue is exactly at capacity. Complete another review before pulling a new item."
  ],
  [
    "cp-blocker", "1.1", "Work-in-progress limits", "guide/1.2/2",
    "Interpret a widening state band and decide what the team should do about the queue.", ["cp-board-cap","cp-queue","cp-cfd-band"],
    "The board warns that Review is at five with a limit of three. Has Azure Boards automatically rejected the two additional cards?",
    "No. The visual warning makes the breach visible. The team still needs a working agreement for responding to it."
  ],
  [
    "cp-boards-transitions", "1.1", "Mixed Boards references", "investigate/1.1",
    "Distinguish a plain work item link from text that asks Boards to change the state.", ["cp-double-fix","cp-two-trackers","cp-link-locations"],
    "A PR targeting the default branch should link work items 111 and 112, and request a fix transition only for 112. What belongs in the description?",
    "`AB#111, Fixes AB#112`. The first is a plain link. The transition keyword attaches to the second reference."
  ],
  [
    "cp-two-trackers", "1.1", "GitHub and Azure Boards IDs", "guide/1.1/2",
    "Label each number with its tracker and identify which one has a closing keyword.", ["cp-boards-transitions","cp-closed-bug","cp-cross-repo"],
    "A default-branch PR says “`Closes #16`. Related work `AB#16`.” With both integrations working, what happens to each item?",
    "GitHub issue 16 receives the closing request. Azure Boards item 16 receives a link without a transition request."
  ],
  [
    "cp-issue-transfer", "1.1", "Cross-repository issue closure", "guide/1.1/2",
    "Check the repository qualifier and the merge target as two independent requirements.", ["cp-cross-repo","cp-closed-bug","cp-two-trackers"],
    "The default branch is `main`. A PR into `release/2` correctly names `rail/client#45` with a closing keyword. Does the complete issue reference guarantee automatic closure?",
    "No. The text identifies the right issue, but a PR targeting a non-default branch does not trigger GitHub’s automatic issue closure."
  ],
  [
    "cp-work-item-priority", "1.1", "Grouped query conditions", "investigate/1.2",
    "Identify the item type, state and owner that must all be true before accepting a query result.", ["cp-team-query"],
    "A filter means “Bug OR (Task AND Active)”. Can a closed bug appear, and how should the query require both types to be active?",
    "Yes. Group the types first, as (Bug OR Task) AND Active. The state test now applies to either type."
  ],
  [
    "cp-board-cap", "1.1", "Free review capacity", "investigate/1.2",
    "Examine the reviewer’s existing queue before deciding which item can enter next.", ["cp-queue","cp-blocker","cp-cfd-band"],
    "The limit is six reviews. Seven are open and three leave. Four completed changes wait upstream. How many can move to review now?",
    "Two. Four reviews remain after the departures and the limit is six. Keep the others visible upstream."
  ],
  [
    "cp-rail-track", "1.1", "Maintenance PR issue state", "guide/1.1/2",
    "Check whether the merge target qualifies for automatic closure and verify the issue’s state separately.", ["cp-closed-bug","cp-issue-transfer"],
    "A fix lands on a maintenance branch first, then a different PR with “`Fixes #84`” merges into the default branch. Which merge can automatically close the GitHub issue?",
    "The default-branch PR with the closing keyword. Shipping the maintenance fix alone does not close it."
  ],
  [
    "cp-launch-wip", "1.1", "Managing an overloaded state", "investigate/1.2",
    "Read the queue size and ask what work will actually reduce the bottleneck.", ["cp-queue","cp-blocker","cp-board-cap"],
    "Review starts three over its limit. The team finishes two reviews and starts no more. How much capacity is available now?",
    "None. The state remains one over its limit. Reduce the review queue further before adding work."
  ],
  [
    "cp-launch-link", "1.1", "Link without transition", "build/flow",
    "Follow a PR back to the work item and decide whether the release process still needs its current state.", ["cp-boards-link","cp-link-locations","cp-double-fix"],
    "A GitHub PR into the default branch should link work item 97 while the tester retains ownership of closure. What belongs in the description?",
    "Use the plain `AB#97` reference. A fix keyword would request a state transition before the tester’s separate decision."
  ],
  [
    "cp-flow-delay", "1.2", "Active work duration", "compare/metrics",
    "Mark the first active timestamp and the completion timestamp before counting elapsed days.", ["cp-wait","cp-metrics-sort","cp-flow-scatter"],
    "A ticket opens Monday, starts Wednesday and finishes Friday, each at noon. How long are cycle and lead time in Azure Boards?",
    "Cycle time is two days from Wednesday to Friday. Lead time is four days from Monday to Friday."
  ],
  [
    "cp-wait", "1.2", "Time waiting to start", "investigate/1.2",
    "Compare lead time with cycle time for exactly the same completed tickets.", ["cp-flow-delay","cp-metrics-sort"],
    "Average lead time rises from eight to ten days and cycle time rises from five to seven for matched cohorts. What happened to the wait before activation?",
    "The wait stayed constant at three days. The two extra days occurred after work began."
  ],
  [
    "cp-metrics-sort", "1.2", "Time versus work in progress", "compare/metrics",
    "Identify whether the question needs an elapsed interval or a count at a particular instant.", ["cp-flow-delay","cp-wait","cp-dashboard-pair"],
    "The team has 13 open reviews at noon. Which measure can this one snapshot support without dates for individual items?",
    "Work in progress for the review state. Calculating lead or cycle time requires the relevant start and finish timestamps."
  ],
  [
    "cp-failure-rate", "1.2", "Change failure rate", "brief/1.2-06",
    "Count production deployments needing intervention and divide by all production deployments in that period.", ["cp-weighted-failure"],
    "Among 50 production deployments, two require rollback and a third needs a hotfix. Five test deployments also fail. What is the production change failure rate?",
    "Three of 50, or 6%. The test deployments are outside both the numerator and denominator."
  ],
  [
    "cp-recovery", "1.2", "Recovery clock boundaries", "brief/1.2-07",
    "Identify the precise start event and the point at which the service is restored.", [],
    "Impact begins at 11:00, detection occurs at 11:08 and restoration at 11:26. How does user impact differ from detection-to-restoration time?",
    "User impact lasts 26 minutes. Detection to restoration takes 18 minutes, omitting the eight minutes before detection."
  ],
  [
    "cp-burndown", "1.2", "Remaining sprint scope", "guide/1.2/2",
    "Contrast a chart of work by state with a chart of work remaining against a deadline.", ["cp-dashboard-pair","cp-flow-scatter"],
    "The team swaps its question from “How much is left this sprint?” to “How many points did we finish in each of six sprints?” Which widget now fits?",
    "Velocity compares completed work across iterations. Burndown is useful for tracking the current sprint’s remaining scope over time."
  ],
  [
    "cp-team-query", "1.2", "Viewer-specific queries", "review/peer/peer-1.2-a",
    "Recognize which query values should resolve when the viewer runs the shared query.", ["cp-work-item-priority","cp-iteration"],
    "Two people run the same saved query containing `Assigned To = @Me`. Why can they see different work items with identical permissions?",
    "The macro resolves to each person at execution. Each viewer asks for their own assigned work."
  ],
  [
    "cp-dashboard-pair", "1.2", "Choosing a dashboard view", "investigate/1.2",
    "Match each chart to the decision it supports and identify where individual ticket rows are still needed.", ["cp-burndown","cp-flow-scatter","cp-cfd-band"],
    "The team sees a wider review band in cumulative flow and now needs clickable tickets in that state. What should the dashboard add?",
    "Add Query Results for the saved review-state query. The chart shows the trend and this widget lists the work behind it."
  ],
  [
    "cp-defects", "1.2", "Pass-rate denominator", "brief/1.2-04",
    "Write down the test outcomes the report counts as executed before calculating a percentage.", ["cp-quality-rate"],
    "A test summary lists 48 passed, 12 failed and 40 skipped. What is the pass rate among executed tests?",
    "80%. The denominator is 60 executed tests. The 40 skipped tests never ran."
  ],
  [
    "cp-quality-rate", "1.2", "Comparing failure rates", "brief/1.2-04",
    "Choose the appropriate denominator for each service before comparing failures.", ["cp-defects","cp-failure-trend","cp-failure-rate"],
    "A fails three builds out of 300 and B fails one out of 20. Which exceeds a maximum failure rate of 2%?",
    "B alone. Its rate is 5% while A’s is 1%. A has more failed builds but much higher volume."
  ],
  [
    "cp-weighted-failure", "1.2", "Distinct failed deployments", "brief/1.2-06",
    "Group incidents by the deployment that caused them before computing the rate.", ["cp-failure-rate"],
    "Five alerts trace to one deployment that required intervention. A separate rollout causes one rollback. There were 20 production deployments. What rate needed intervention?",
    "Two of 20, or 10%. Count the two affected deployments once each, regardless of their alert totals."
  ],
  [
    "cp-flow-scatter", "1.2", "Cycle time outliers", "compare/metrics",
    "Choose the measurement start and preserve individual items when you need to see unusually slow work.", ["cp-flow-delay","cp-wait","cp-dashboard-pair"],
    "The team now wants individual durations from work item creation to completion, including backlog wait. Which Azure Boards widget should replace Cycle Time?",
    "Use Lead Time. Its start moves to item creation, so a long prioritization delay remains visible."
  ],
  [
    "cp-cohort", "1.2", "Combined cycle time", "guide/1.2/1",
    "Confirm the same time boundaries for both teams and count the completed items represented by each mean.", ["cp-ratio-window"],
    "Nine items averaged two days and one item took 12 days. What was the mean across all ten?",
    "Three days. The total is 9 × 2 + 12 = 30 item-days, divided by ten items."
  ],
  [
    "cp-iteration", "1.2", "Current sprint by team", "brief/4.1-09",
    "Check which sprint calendar belongs to the team named in a current-iteration query.", ["cp-team-query"],
    "A saved browser query uses a fixed Sprint 6 iteration path. The team starts Sprint 7. What would let the query follow the team’s schedule?",
    "Use `@CurrentIteration` with the intended team in the Azure Boards web query so the filter follows the team’s schedule."
  ],
  [
    "cp-cfd-band", "1.2", "Reading a cumulative flow band", "investigate/1.2",
    "Subtract cumulative departures from arrivals at both snapshots to find the growth in waiting work.", ["cp-queue","cp-board-cap","cp-dashboard-pair"],
    "A review queue starts with five items, receives eight and releases ten, with no returns. How does the review band change?",
    "The queue falls to three, so the band narrows by two even though eight new items arrived."
  ],
  [
    "cp-launch-wait", "1.2", "Separating backlog delay", "compare/metrics",
    "Compare the lead-minus-cycle gap for the same items before and after the change.", ["cp-wait","cp-flow-delay","cp-metrics-sort"],
    "Lead time stays at ten days and cycle time falls from seven to five. How did the average wait before activation change?",
    "It rose from three days to five. The improvement after activation was offset by a longer wait beforehand."
  ],
  [
    "cp-launch-visual", "1.2", "Work accumulating by state", "guide/1.2/2",
    "Look for a growing state band, then verify the queue with its arrivals and departures.", ["cp-cfd-band","cp-dashboard-pair","cp-queue"],
    "Review grows from four to nine open items while testing stays at three. Where would you expect a wider band on a cumulative flow diagram?",
    "Review. The band for testing stays the same thickness. Investigate review flow before blaming a specific cause."
  ],
  [
    "cp-launch-rate", "1.2", "Rates after release volume changes", "brief/1.2-06",
    "Compare proportions using the deployment count in each period, then express the change in percentage points.", ["cp-failure-rate","cp-weighted-failure"],
    "Two of last month’s 20 releases required intervention. This month three of 60 did. How did the failure rate change?",
    "It falls from 10% to 5%, an improvement of five percentage points. The higher count comes with much larger release volume."
  ],
  [
    "cp-notes", "1.3", "Generated release notes", "guide/1.3/1",
    "Choose the release boundaries and inspect which merged pull requests belong in the draft.", ["cp-notes-file","cp-notes-span","cp-release-labelling"],
    "The team wants an editable summary built from contributors and merged PRs before publishing. How can the release author create it?",
    "Generate release notes on GitHub, review the draft and edit it before publishing."
  ],
  [
    "cp-notes-file", "1.3", "Release categories", "guide/1.3/2",
    "Find the GitHub file that assigns pull request labels to sections in generated notes.", ["cp-release-labelling","cp-notes","cp-notes-span"],
    "A team edits `.github/workflows/release.yml` but its generated changelog headings do not change. Which path should it inspect?",
    "`.github/release.yml` holds the release-note configuration. Files under workflows describe Actions workflows."
  ],
  [
    "cp-notes-span", "1.3", "Release comparison boundaries", "brief/1.3-04",
    "Choose the most recent appropriate tag on the same maintenance line before comparing changes.", ["cp-notes","cp-notes-file"],
    "The latest release is 5.0.0, but the current patch is 4.7.2 and follows 4.7.1. Which previous tag should anchor the patch notes?",
    "Use 4.7.1. The comparison should reflect the intended patch interval, even when another line shipped more recently."
  ],
  [
    "cp-diagram", "1.3", "Mermaid layout direction", "review/peer/peer-1.3-a",
    "Check the renderer’s accepted diagram header before changing the direction of any edge.", ["cp-diagram-dependency"],
    "A Mermaid flowchart already has Build → Test → Publish. What changes if the team wants the same dependencies to read left to right?",
    "Use LR for left-to-right layout with a supported header such as `graph LR`. The original arrows still express the dependency order."
  ],
  [
    "cp-template", "1.3", "Pull request checklists", "guide/1.3/2",
    "Separate instructions for PR authors from the label rules used to produce release notes.", ["cp-notes-file"],
    "Which file can prefill the same rollout checklist in each new GitHub PR description?",
    "Use a pull request template such as `.github/pull_request_template.md` on the default branch. The release file organizes generated notes."
  ],
  [
    "cp-event-filter", "1.3", "Webhook subscription scope", "investigate/1.3",
    "Choose the event family at the source, then test the payload action before handling the delivery.", ["cp-hook-service"],
    "The webhook already subscribes only to releases. It reports both edits and new publications. What additional check keeps only publications?",
    "Require the published action on the release payload. A subscription to the event family alone can still deliver several actions."
  ],
  [
    "cp-hook-delay", "1.3", "Prompt webhook acknowledgement", "investigate/1.3",
    "Choose the point where work has been accepted safely enough to acknowledge the delivery.", ["cp-hook-repeat","cp-delivery"],
    "A receiver replies immediately, then crashes before saving the event. What should happen before that success response?",
    "After verifying the event, record it durably or enqueue it successfully. The worker can handle slower processing after acknowledgement."
  ],
  [
    "cp-delivery", "1.3", "Webhook delivery identity", "investigate/1.3",
    "Find the identifier that stays stable across a requested redelivery of one event.", ["cp-hook-repeat","cp-hook-delay"],
    "Two distinct release publications arrive from the same repo. Would deduplicating on repository plus event type preserve both?",
    "No. Use each event’s `X-GitHub-Delivery` value. The original identifier persists on a redelivery and distinct events have distinct identifiers."
  ],
  [
    "cp-hook-service", "1.3", "Azure DevOps service hooks", "brief/5.1-10",
    "Separate the build definition filter on an event from the destination that receives it.", ["cp-event-filter","cp-channel"],
    "A scheduler subscribes to all completed builds but needs only the nightly booking definition. Can it reduce deliveries before they reach its endpoint?",
    "Yes. Narrow the service hook subscription to the relevant build definition. Receiver-only filtering still sends the unwanted events."
  ],
  [
    "cp-channel", "1.3", "Teams and Azure Boards", "brief/1.3-07",
    "Choose the Boards event and the work item filters needed by the destination channel.", ["cp-hook-service"],
    "The operations channel needs only new bugs in the kiosk area. What should the administrator add after connecting the Azure Boards app?",
    "Configure a channel subscription for creation events and constrain it to the bug type and kiosk area."
  ],
  [
    "cp-release-labelling", "1.3", "Release note exclusions", "guide/1.3/2",
    "Apply global exclusions before considering which category a labeled change could enter.", ["cp-notes-file","cp-notes"],
    "A PR has both fix and internal-only labels. It should never appear in customer notes. Which rule prevents every category from including it?",
    "Exclude the internal-only label globally so the fix label or a catch-all category cannot bring the PR into the notes."
  ],
  [
    "cp-markdown-link", "1.3", "Portable Markdown links", "brief/1.3-01",
    "Start from the file containing the link and walk the directory tree to the target.", [],
    "The source is `docs/guide/setup.md` and the target is `docs/runbooks/check.md`. Which relative path works even if the repository moves?",
    "`../runbooks/check.md`. Start in guide, step up to docs, then descend into runbooks."
  ],
  [
    "cp-api-response", "1.3", "OpenAPI response schemas", "brief/1.3-03",
    "Separate the machine-readable response contract from a sample response in the generated API document.", [],
    "A JSON success response has an example but no declared model. Which object under `application/json` should refer to `components/schemas/Ticket`?",
    "Use `schema` with a `$ref` to `#/components/schemas/Ticket`. An example supplies a sample value without establishing the model."
  ],
  [
    "cp-diagram-dependency", "1.3", "Drawing parallel checks", "build/jobs",
    "Draw one path per independent job, then make the final job wait for each prerequisite.", ["cp-join","cp-actions-dep"],
    "The diagram shows Build feeding Test and Scan. Only Test points to Publish. Which edge is missing if publishing needs both checks without serializing them?",
    "Add Scan → Publish. Keep Test and Scan independent, then express the same join in the actual pipeline."
  ],
  [
    "cp-hook-repeat", "1.3", "Concurrent webhook retries", "investigate/1.3",
    "Trace what happens if two handlers inspect the same delivery before either saves its result.", ["cp-delivery","cp-hook-delay"],
    "Two workers both read “unseen” for the same delivery ID and then create a ticket. What operation must become atomic?",
    "Claim the delivery ID once in shared durable storage before processing. Preserve completion state so an interrupted claim can be recovered safely."
  ],
  [
    "cp-launch-notes", "1.3", "Tag and label choices", "brief/1.3-04",
    "Set the comparison interval before organizing the included changes for readers.", ["cp-notes-span","cp-release-labelling","cp-notes-file"],
    "The right sections appear in the changelog, but it contains changes from the wrong maintenance line. Which input should you revisit first?",
    "Check the previous comparison tag. Label categories group the chosen changes and cannot repair an incorrect release boundary."
  ]
]
