export default [
  [
    "a01", "3.4", "Required GitHub checks", "lab/gh-filters",
    "Try a docs-only pull request and explain why the required check might have no run to report.", [],
    "A PR into main touches `README.md` and `src/fares.ts`. With paths set to `src/*`, what in the diff determines whether GitHub starts the workflow?",
    "The `src/fares.ts` change is sufficient because the target branch also matches. A README-only change would leave a required check from this filtered workflow pending."
  ],
  [
    "a02", "1.1", "GitHub project auto-add", "review/peer/peer-1.1-b",
    "Test a matching update below, then see how an update affects another GitHub Projects automation.", [],
    "An open issue already matched when auto-add began. A maintainer edits it the next day and it still matches. Which event lets it enter the project?",
    "The edit supplies the matching update. Plan a separate import for older matches that may never be updated."
  ],
  [
    "a03", "2.2", "Removing a tracked path", "guide/2.2/1",
    "Name which copy a Git operation changes before you touch the index or the working file.", ["cp-unstage","cp-restore-index"],
    "A tracked build log gets an entry in `.gitignore`. You edit the log and Git still shows a change. Why?",
    "The path is already tracked. Remove it from the index with `git rm --cached` while keeping the local copy. Commit the removal and ignore rule."
  ],
  [
    "a04", "4.1", "Service connection roles", "guide/4.1/3",
    "Check the author’s role, the pipeline allowlist and Azure permissions separately.", ["cp-connection"],
    "The authors have User on the connection. A different pipeline outside the allowlist tries to use it. Which permission is missing?",
    "Authorize the new pipeline for that connection if it is an approved consumer. The authors’ personal access is a separate decision."
  ],
  [
    "a05", "3.4", "Required pipeline templates", "lab/approval",
    "Locate the protected resource and separate the control its owner enforces from what the YAML author requests.", [],
    "A team copies the governed template verbatim into its own YAML. What relationship must its pipeline declare to satisfy the service connection’s Required template check?",
    "The pipeline must extend the specified template. Identical copied steps do not establish that relationship."
  ],
  [
    "a06", "3.3", "Managed pool networking", "brief/3.3-04",
    "List the network conditions a new private build worker must satisfy before it can run tests.", ["cp-private-agent"],
    "Two subnets have working DNS and a route to the build target. One holds app VMs and one is empty. Which should the team use for the pool and what delegation must it add?",
    "Use the empty, dedicated subnet and delegate it to `Microsoft.DevOpsInfrastructure/pools`. Routing and DNS alone do not satisfy the subnet requirement."
  ],
  [
    "a07", "3.2", "Asynchronous quality checks", "lab/approval",
    "Find the stage boundary where a protected resource must finish its checks before deployment can begin.", [],
    "The function returns HTTP 200 immediately to acknowledge a queued simulation. Which event supplies the authoritative decision in Callback mode?",
    "The subsequent callback supplies the final decision. Set the time between evaluations to zero for a single definitive verdict."
  ],
  [
    "a08", "3.5", "App Service warm-up", "brief/3.6-03",
    "Probe the candidate’s readiness endpoint and specify the response that permits a swap.", ["cp-swap-order"],
    "Only 200 should permit a swap. One instance replies 202 and the allowed statuses are 200,202. What needs to change?",
    "Keep the readiness path and set `WEBSITE_SWAP_WARMUP_PING_STATUSES` to 200 alone. The current list explicitly accepts 202."
  ],
  [
    "a09", "1.2", "Missing work item links", "investigate/1.1",
    "Inspect which evidence connects a work item to a test and what a link alone proves.", [],
    "A story has a child task, a related bug and a Tested By link to a Test Case. Which relationship determines its result in a missing-test-links query?",
    "Its Tested By relationship excludes the story from the results. The child and bug links have no bearing on that filter."
  ],
  [
    "a10", "2.1", "Review ownership on the base branch", "review/peer/peer-2.1-a",
    "Choose the receiving branch’s `CODEOWNERS` file before applying its path patterns.", ["cp-owners","cp-multi-owner"],
    "A PR originally targeted `release/4` and now targets main. Which file determines the code owners for a fresh evaluation?",
    "The `CODEOWNERS` file on main. The new base branch would receive the change, even though the source branch stayed the same."
  ],
  [
    "a11", "3.1", "Feed retention exceptions", "brief/3.8-05",
    "Test each old version against both retention limits, then inspect its promoted views.", ["cp-promote"],
    "A feed exceeds its version limit. The oldest package version has no recent downloads but was promoted only to `@Prerelease`. Is it exempt from automatic retention?",
    "Yes. Promotion to a view exempts the version. The view does not have to be `@Release`."
  ],
  [
    "a12", "4.3", "Tracing a container build", "brief/4.3-07",
    "Place CodeQL initialization, compilation and analysis in the same supported job container.", ["cp-codeql"],
    "The manual CodeQL steps now run beside the compiler in an Alpine Linux container with musl. Which compatibility issue remains?",
    "The CodeQL CLI requires a supported environment such as a glibc-based Linux image. Sharing the compiler’s container solves the tracing-location issue."
  ],
  [
    "a13", "5.2", "Missing telemetry in KQL", "compare/signal",
    "Identify the request rows you want to keep and the dependency rows you will search for.", ["cp-trace-join","cp-dependency-join"],
    "Failed requests have operation IDs A, B and C. Recorded dependencies have A, A and C. What does a leftanti join on operation ID return?",
    "Only request B. Its missing match may reflect telemetry loss or sampling. This result alone cannot prove the request made no outgoing call."
  ],
  [
    "a14", "1.1", "Release traceability", "build/flow",
    "Rebuild the chain from work item to deployed artifact and follow it backward for the audit.", ["cp-boards-link"],
    "Two pipelines deploy to one environment. The newest run built a package but never deployed it. Where do you start to identify what reached the environment?",
    "Open the environment’s deployment history and inspect the deployment’s work items and commits. A successful build alone cannot confirm delivery."
  ],
  [
    "a15", "3.4", "Stage output keys", "lab/signal",
    "Trace the producing stage, regular job, named step and output variable in order.", ["cp-stage-result","cp-output-job","cp-runtime-structure"],
    "The `Gate` stage depends on `Scan`. Inside `Scan`, regular job `Audit` has step `emit` publishing `ok` with `isOutput=true`. Which output path belongs in Gate’s stage condition?",
    "`dependencies.Scan.outputs['Audit.emit.ok']`. The stage selects the output collection. The regular job, step and variable make up the key."
  ],
  [
    "a16", "3.6", "SQL publish safeguards", "brief/3.6-04",
    "Find the database change that must block application rollout and identify whose data it could affect.", ["cp-expand"],
    "A SQL publish profile blocks possible data loss and sets `DropObjectsNotInSource` to true. Which edit protects target-only objects while keeping the first safeguard?",
    "Set `DropObjectsNotInSource` to false and keep `BlockOnPossibleDataLoss` enabled. The two settings govern separate risks."
  ],
  [
    "a17", "4.2", "Secure file download timing", "guide/4.2/3",
    "Locate the restricted signing file and decide which stage may first receive it.", ["cp-file-boundary","cp-secure-upload"],
    "`DownloadSecureFile@1` appears after a review script in the same job. When does the download run, and how should a mandatory prior review be enforced?",
    "The task runs at the start of its stage. Place it in a later stage that requires successful review."
  ],
  [
    "a18", "3.8", "Pipeline duration outliers", "guide/3.8/1",
    "Compare task durations across similar runs and separate queueing from execution time.", ["cp-p95"],
    "A step’s median and p95 move from 20 and 35 seconds to 35 and 50 seconds. How much does their spread change?",
    "Zero seconds. Both gaps are 15 seconds. The typical run slowed down, but this measure of spread stayed constant."
  ],
  [
    "a19", "2.2", "Annotated and lightweight tags", "investigate/2.2",
    "Relate a release tag to its exact commit and check which kind of tag was created.", ["cp-release-tag","cp-publish-one"],
    "The current commit has only a lightweight tag, v9. An older commit has annotated v8. Which command returns v9 alone?",
    "Use `git describe --tags --abbrev=0`. The tags option includes the lightweight match and the zero abbreviation asks for just the tag."
  ],
  [
    "a20", "3.7", "Machine configuration drift", "brief/3.7-04",
    "Separate assigning a baseline to existing machines from correcting later drift inside the guest.", ["cp-guest-policy"],
    "After the initial remediation, the team switches to `ApplyAndMonitor`. What happens when a setting drifts again?",
    "The service reports later drift. Select `ApplyAndAutoCorrect` when it must automatically restore the configured value as well."
  ],
  [
    "a21", "1.3", "Teams workflow continuity", "brief/1.3-07",
    "Identify the Teams delivery channel and separately name the person responsible for its workflow.", [],
    "A departing workflow owner appoints two new channel administrators. Which separate assignment protects the existing notification flow?",
    "Add a co-owner to the workflow itself and check that its connections can keep working when the original owner leaves."
  ],
  [
    "a22", "3.2", "Stopping a failing load test", "review/peer/peer-3.2-b",
    "Identify the measurement, threshold and scope each load-test rule evaluates.", ["cp-load-threshold"],
    "The safeguard changes to 90% errors over four minutes. What values belong in `autoStop`, and does it replace the post-run latency check?",
    "Set `errorPercentage` to 90 and `timeWindow` to 240 seconds. Keep the separate latency criterion for the result of the run."
  ],
  [
    "a23", "3.9", "Bicep module scope", "build/bicep",
    "Identify the group that contains the resource and construct its Bicep scope expression.", ["cp-other-group","cp-lookup-group","cp-module-choice"],
    "The target group in this subscription is now named by a parameter called stagingGroup. Which property selects it for a resource-group module?",
    "Set `scope: resourceGroup(stagingGroup)`. The module deployment name is a separate property."
  ],
  [
    "a24", "3.1", "GitHub package inheritance", "lab/gh-token",
    "Compare a workflow token’s package permissions with the repository or package grants that must also allow access.", ["cp-packages-scope"],
    "A private granular package was linked to a repository after publication. A new repository reader still cannot read it. What should you check before adding another individual grant?",
    "Check whether the package inherits access from the linked repository. A later link alone does not turn inheritance on."
  ],
  [
    "a25", "3.4", "GitHub trigger handoffs", "trace",
    "Trace which event starts a run before investigating its branch filter or job conditions.", [],
    "An automation push using `GITHUB_TOKEN` succeeds, but a second push workflow never starts. Which type of handoff could explicitly request that second workflow?",
    "Use an intentional dispatch such as `workflow_dispatch` with appropriate permissions. Broadening the branch filter cannot fix token-based push suppression."
  ],
  [
    "a26", "4.1", "Reusable workflow permission limits", "lab/gh-token",
    "Check the maximum token permission granted to the calling job before reading downstream permissions.", ["cp-token-narrow","cp-packages-scope"],
    "The caller grants packages write. An intermediate reusable workflow reduces it to read. What is the maximum that the nested job can inherit?",
    "Read. Permissions can stay level or decrease along the call chain. The intermediate workflow must pass through write if the nested job needs it."
  ],
  [
    "a27", "5.1", "Upstream workflow outcomes", "brief/5.1-09",
    "Distinguish when an alert step should run from who should receive the eventual notification.", [],
    "A `workflow_run` event arrives with action completed and conclusion cancelled. Which condition keeps a failure-only page silent?",
    "Use `github.event.workflow_run.conclusion == 'failure'`. A cancelled run has completed but does not meet the required outcome."
  ],
  [
    "a28", "2.1", "Azure Repos policy bypass", "guide/2.1/2",
    "Review which branch protections remain enforceable for each path into main.", [],
    "Emergency leads lose PR-completion bypass but retain bypass when pushing and can contribute. Can they still sidestep policy?",
    "Yes. A direct push can still bypass policy. Restrict the push bypass separately if an emergency change must always use a PR."
  ],
  [
    "a29", "3.3", "Runner group workflow access", "guide/3.3/2",
    "Check runner group authorization before checking whether the runner labels match.", [],
    "A caller stays on main and the reusable workflow defining the runner job moves from v3 to v4. Which selected-workflow entry changes?",
    "The reusable workflow entry must identify its new allowed ref, v4. Authorizing just the unchanged caller does not cover the separately defined job."
  ],
  [
    "a30", "3.6", "Feature targeting exclusions", "investigate/3.6",
    "Write down who the targeting filter includes, then apply any explicit exclusion before estimating exposure.", ["cp-flag-filter"],
    "Mara is named as a pilot and belongs to a group that receives 100%. The filter also excludes her. Which rule wins and what does she see?",
    "The explicit exclusion wins. Mara does not see the feature despite both positive matches."
  ],
  [
    "a31", "1.2", "Reopened item cycle time", "compare/metrics",
    "Mark the first transition to active work and the last transition to completion.", ["cp-flow-delay","cp-wait"],
    "An item becomes active on May 1, closes May 3, reopens May 6 and closes May 8. All changes happen at noon. How long is its Azure Boards cycle time?",
    "Seven elapsed days. The widget spans May 1 to May 8, including the time between the first closure and the reopening."
  ],
  [
    "a32", "3.5", "Rolling deployment retries", "guide/3.5/2",
    "Compare how rolling updates limit unavailable capacity before deciding what a retry can safely revisit.", ["cp-rolling"],
    "Ten healthy VMs must keep at least eight serving. A batch takes its VMs completely offline. What is the largest safe batch and why check setup state on every retry?",
    "At most two VMs at a time. An Azure Pipelines rolling stage retry can revisit all VMs, so setup must be safe to run again."
  ],
  [
    "a33", "2.2", "Skipping an untestable revision", "guide/2.2/2",
    "After isolating a verified bad commit, consider how to reverse it safely on a shared branch.", [],
    "An unrelated build failure makes one revision untestable. Why is returning exit code 1 from a `git bisect run` script dangerous?",
    "Git would classify that revision as bad for the regression being investigated. Return 125 to skip it and acknowledge that adjacent skips can leave several candidates."
  ],
  [
    "a34", "4.3", "Security scan baselines", "brief/4.3-04",
    "Find the default branch, the PR target and the validation build that produces annotations.", ["cp-codeql"],
    "The default branch main has a baseline. A PR targets `release/2`, which has never been scanned. Which branch needs the missing baseline before rerunning validation?",
    "Establish the missing `release/2` baseline first, then scan the PR branch."
  ],
  [
    "a35", "3.5", "Container Apps revision labels", "review/peer/peer-3.5-a",
    "Identify which revision a tester must reach and which revision the normal app URL should serve.", [],
    "In multiple revision mode, the ordinary app URL routes 100% to a named stable revision. You move a separate preview label from trial A to trial B. What changes?",
    "The label URL now reaches trial B. The ordinary app URL remains on the explicitly named stable revision."
  ],
  [
    "a36", "3.6", "Container Apps traffic weights", "review/peer/peer-3.5-a",
    "Decide whether each traffic target is a fixed revision name or a label that may be moved later.", [],
    "The stable and trial labels are live and sample. The team wants a 90% and 10% split by label. Which CLI argument expresses that split?",
    "Use `--label-weight live=90 sample=10`. Use `--revision-weight` when the targets are revision names instead."
  ],
  [
    "a37", "5.1", "Revision console messages", "guide/5.1/1",
    "Identify the service’s collection mode and the workspace that holds its logs before selecting a table.", [],
    "Two Container Apps revisions emit identical stderr messages under direct Log Analytics integration. Which field separates them within `ContainerAppConsoleLogs_CL`?",
    "Filter `RevisionName_s`. `ContainerAppName_s` alone includes both revisions of the same app."
  ],
  [
    "a38", "5.2", "Nested JSON in KQL", "build/kql",
    "Choose the field that should define one result group and place that expression after the filters.", ["cp-kql-group","cp-kql-order"],
    "After parsing a JSON object into detail, the store moves under `detail.order.location`. Which expression groups by its text value?",
    "Use `tostring(detail.order.location.store)`. Follow the actual nesting and convert the dynamic property to a string."
  ],
  [
    "a39", "3.4", "Ordered GitHub filters", "lab/gh-filters",
    "Walk through the branch patterns in order, then evaluate the changed paths separately.", ["cp-trigger-case","cp-path-filter"],
    "A later positive pattern adds `release/pay-rc` back after an exclusion. The push touches only `api/help.md` and the paths list excludes `api/*.md`. Does it run?",
    "No. Re-including the branch satisfies only the branch filter. The changed file still fails the path filter."
  ],
  [
    "a40", "3.8", "Classic release migration", "brief/3.8-06",
    "Reconstruct the release controls and choose a cutover that avoids two active publishers.", ["cp-classic"],
    "A team exports the Classic build to YAML. Which work remains for the separate Classic release stages and approvals?",
    "Reconstruct the release from its tasks, stages and controls. Verify the YAML path before handing over publishing."
  ]
]
