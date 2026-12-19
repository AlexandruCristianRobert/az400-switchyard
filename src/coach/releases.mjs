export default [
  [
    "cp-join", "3.4", "Joining Azure jobs", "lab/join",
    "Compare the earliest possible package start with the finish time of every required check.", ["cp-actions-dep","cp-depends-empty","cp-condition-regression"],
    "Unit takes two minutes, Contract takes seven and Ship takes one. With two free agents, both tests independent and Ship waiting for both, when can Ship finish at the earliest?",
    "Minute eight. The tests overlap and Ship must wait until the slower check ends at minute seven."
  ],
  [
    "cp-branch-only", "3.4", "Branch and status conditions", "lab/guard",
    "Test the release condition on the correct branch with a failing dependency.", ["cp-condition-regression","cp-publish-condition"],
    "A main-only release has an explicit dependency that failed. Its condition tests only equality with `refs/heads/main`. What requirement was lost?",
    "The default success check was replaced. Combine `succeeded()` and the branch comparison with `and()` to require both."
  ],
  [
    "cp-depends-empty", "3.4", "Independent Azure stages", "lab/stages",
    "Locate each stage dependency separately from its condition and decide which predecessor may be skipped.", ["cp-join","cp-stage-result"],
    "Stage `Lint` follows `Build` in Azure YAML, sets `dependsOn: []` and consumes no build outputs. Can it start while `Build` is still running?",
    "Yes, provided resources are available. The empty list removes the normal dependency on the preceding stage."
  ],
  [
    "cp-matrix", "3.4", "Counting matrix combinations", "build/workflow",
    "Identify the job being expanded and draw one copy for every eligible input combination.", ["cp-matrix-time"],
    "A GitHub matrix crosses three operating systems, two runtime versions and two database versions. It excludes one exact combination and adds none. How many jobs remain?",
    "Eleven. The full product gives 3 × 2 × 2 = 12 and the exact exclusion removes one."
  ],
  [
    "cp-actions-dep", "3.4", "GitHub job dependencies", "lab/gh-needs",
    "Name every prerequisite under needs and test what happens if one of them fails.", ["cp-join","cp-condition-regression"],
    "A GitHub release job lists only `build` under `needs`. The independent `scan` later fails. Could release already have started?",
    "Yes. The omitted scan was never a prerequisite. Use `needs: [build, scan]` so the normal success requirement covers both."
  ],
  [
    "cp-path-filter", "3.4", "Combined CI filters", "lab/trigger",
    "Check the branch first, then inspect every changed path against both inclusion and exclusion rules.", ["cp-trigger-case"],
    "A CI trigger requires main and a matching path under src. One push to a feature branch changes `src/fares.ts` and another to main changes `docs/help`. Which starts CI?",
    "Neither push. The first has the right path and the second has the right branch. Each push must independently meet both requirements."
  ],
  [
    "cp-pr-trigger", "3.4", "Azure Repos PR validation", "review/peer/peer-2.1-b",
    "Locate the target branch’s build validation policy before changing push-trigger YAML.", ["cp-validation","cp-stale-check","cp-path-filter"],
    "An Azure Repos YAML pipeline sets `trigger: none` and has a required automatic build validation policy on main. Can an eligible PR into main still queue a run?",
    "Yes. The target branch policy queues PR validation independently of the push-based CI trigger."
  ],
  [
    "cp-reuse", "3.4", "Reusable Azure YAML steps", "brief/3.4-08",
    "Identify the repeated task sequence and the single input that varies between consumers.", ["cp-runtime-structure","cp-expression-time"],
    "A signing template needs a directory known before execution. What happens if a caller expects a value discovered by a later task to change the template’s structure?",
    "The structure has already expanded. Use a typed parameter for known structure and a runtime variable for values consumed later by tasks."
  ],
  [
    "cp-expression-time", "3.4", "Azure expression timing", "timing",
    "Predict what is fixed during template expansion and what the next task can still read.", ["cp-runtime-structure","cp-output-job"],
    "A value starts as winter and task 1 sets it to spring. Task 2 reads both a template expression and a macro for it. Which one can see spring?",
    "The macro can see spring when task 2 starts. The template value was already expanded to winter during compilation."
  ],
  [
    "cp-output-job", "3.4", "Same-stage output variables", "lab/output",
    "Name the job, emitting step and published output before writing the consumer’s runtime expression.", ["cp-stage-result","cp-runtime-structure"],
    "Job `Verify` depends on `Pack` in the same stage. Step `emit` in `Pack` publishes `digest` with `isOutput=true`. Which runtime expression maps that output in `Verify`?",
    "`$[ dependencies.Pack.outputs['emit.digest'] ]`. The step must publish the value as an output and Pack must be a dependency."
  ],
  [
    "cp-stage-result", "3.4", "Cross-stage job variables", "lab/signal",
    "Compare the key used by a stage condition with the path a job uses to map the same output.", ["cp-output-job","cp-runtime-structure"],
    "Stage `Release` depends on `Build`. Its job `Send` needs `id` published with `isOutput=true` by step `emit` of the regular job `Pack` in `Build`. What should `Send` map?",
    "`$[ stageDependencies.Build.Pack.outputs['emit.id'] ]`. The job-level mapping names the stage and job before the output collection."
  ],
  [
    "cp-condition-regression", "3.4", "Replacing the success condition", "lab/guard",
    "Run the same branch condition once with a successful build and once after a failed dependency.", ["cp-branch-only","cp-publish-condition","cp-join"],
    "A job accepts success OR the main branch. Can it run on main after an upstream failure?",
    "Yes. The branch test alone satisfies the OR condition. Use `and()` when both success and the branch restriction are mandatory."
  ],
  [
    "cp-schedule-shadow", "3.4", "YAML schedule precedence", "lab/trigger",
    "Distinguish a trigger that creates the run from a job condition evaluated later.", [],
    "A team removes the last Azure Pipelines UI schedule. Which follow-up activates the YAML schedule and what lets it run without source changes?",
    "Push a change so the service evaluates the YAML schedule. Set `always: true` on that schedule for runs even when nothing changed."
  ],
  [
    "cp-trigger-case", "3.4", "Path case and exclusions", "lab/trigger",
    "Test a mixed push with one excluded document and one included source file.", ["cp-path-filter"],
    "A main push includes `src/web/app.cs` and `src/Web/docs/a.md`. The paths include `src/Web/**` and exclude `src/Web/docs/**`. Does the pipeline run?",
    "No. The first path uses lowercase `web` and the second is excluded. Changing the first path to `src/Web/app.cs` would qualify the push."
  ],
  [
    "cp-runtime-structure", "3.4", "Compile time versus runtime", "lab/parameter",
    "Decide whether the value exists early enough to change which jobs are present in the compiled plan.", ["cp-expression-time","cp-output-job","cp-stage-result"],
    "A scan discovers during execution whether another job needs to audit a release. When should the audit job enter the graph, and when should its eligibility be decided?",
    "Include the job during compilation. Depend on the scan and use a runtime `condition` on its output to decide whether the audit runs."
  ],
  [
    "cp-dock-join", "3.4", "Parallel checks before packaging", "build/jobs",
    "Keep the test jobs independent and add the two dependency edges only at packaging.", ["cp-join","cp-actions-dep","cp-depends-empty"],
    "Unit and Contract are independent. If Contract is made dependent on Unit and Ship waits for Contract, which behavior changes?",
    "The checks become serial. Preserve parallel testing by making Ship depend directly on both checks instead."
  ],
  [
    "cp-dock-approve", "3.4", "Protected release decisions", "lab/approval",
    "Locate the resource whose administrator must own the approval and confirm it is actually consumed by the stage.", ["cp-enforce-check","cp-protected-input","cp-file-boundary"],
    "Production can be reached through a second, unprotected connection. What should operations verify before relying on the approval check on the usual connection?",
    "Restrict alternate access to production and protect the required resource paths. A check governs only stages that request its resource."
  ],
  [
    "cp-rollout-match", "3.5", "Choosing a rollout strategy", "guide/3.5/1",
    "Match each rollout to its audience, then decide when you need explicit release rings.", ["cp-ring-order","cp-two-stacks","cp-experiment"],
    "A release must first reach staff, then named pilot organizations, then everyone else. Which design expresses those groups explicitly?",
    "Use deployment rings. Each group can have its own observation window and promotion rule."
  ],
  [
    "cp-canary-errors", "3.5", "Candidate failure rate", "rollout",
    "Divide failures by requests for each version separately before acting on the candidate.", ["cp-traffic-mixture","cp-regional-health","cp-blast"],
    "The candidate fails six of 300 requests and stable fails 18 of 9,000. The candidate must stay below 1%. Which group breaches that limit?",
    "Candidate errors are 2% compared with 0.2% on stable. Hold expansion despite the candidate’s smaller raw failure count."
  ],
  [
    "cp-two-stacks", "3.5", "Blue-green rollback", "lab/rollback",
    "Identify the old stack and the condition that would make routing back unsafe.", ["cp-swap-back","cp-rollout-match","cp-expand"],
    "The previous stack is still ready, but a migration removed a column it reads. What should operations resolve before routing back?",
    "Restore compatibility or follow the data recovery plan first. Fast routing changes cannot repair incompatible shared state."
  ],
  [
    "cp-ring-order", "3.5", "Evidence before expansion", "lab/ring",
    "Follow the pilot outcome to the exact decision that permits a wider audience.", ["cp-rollout-match","cp-regional-health","cp-canary-errors"],
    "The staff ring is healthy but the partner ring has collected only half its required observations. Which evidence is missing before public rollout?",
    "Complete the partner ring’s own observation requirement first. Evidence from a different audience does not satisfy that gate."
  ],
  [
    "cp-experiment", "3.5", "A/B testing versus a canary", "guide/3.5/1",
    "Name the outcome you want to compare and decide how to keep groups comparable.", ["cp-rollout-match","cp-flag-filter"],
    "A new booking screen shows a lower error rate in a 5% canary. Does this show that customers are more likely to complete purchases?",
    "No. Define a conversion measure and compare it across appropriately randomized, stable groups. Operational health answers a different question."
  ],
  [
    "cp-slot-settings", "3.5", "Slot-specific connections", "slot",
    "Track the connection value for each slot through preview, completion and rollback.", ["cp-swap-order","cp-swap-back","cp-preview-blocker"],
    "Staging uses the test database and production the live database. Both connection strings are slot-specific. Once the swap completes, which database should the new production code use?",
    "The live database. The production slot retains its own slot-specific connection string even as the application version changes."
  ],
  [
    "cp-swap-order", "3.5", "Checks around a slot swap", "build/rollout",
    "Separate validation of the staged candidate from verification after public routing changes.", ["cp-slot-settings","cp-swap-back","cp-preview-blocker"],
    "A candidate passes its staging probe and the swap completes. Which request still matters before declaring the release healthy?",
    "Probe the production endpoint. Confirm the expected build and production behavior under the effective configuration and public route."
  ],
  [
    "cp-swap-back", "3.5", "Reversing a completed swap", "slot",
    "Check where the previous build is running and verify data compatibility before restoring its route.", ["cp-two-stacks","cp-swap-order","cp-slot-settings"],
    "Production fails immediately after a swap. Staging has since been overwritten with a different build. Why might a second swap fail to restore service?",
    "A swap uses the versions currently in the two slots. Restore the known-good compatible build to staging and validate it before swapping back."
  ],
  [
    "cp-rolling", "3.5", "Kubernetes rolling capacity", "review/peer/peer-3.5-b",
    "Calculate the minimum available replicas and extra replacement capacity during an update.", [],
    "A Deployment desires six replicas, `maxUnavailable` is zero and `maxSurge` is one. What are its availability target and allowance for an extra replacement?",
    "Keep six replicas available during the controlled update and allow one extra replacement while it becomes ready."
  ],
  [
    "cp-blast", "3.5", "Traffic exposed to a canary", "rollout",
    "Convert the proposed percentage into candidate request volume before choosing how much traffic to risk.", ["cp-traffic-mixture","cp-canary-errors"],
    "A candidate can handle about 200 of 8,000 requests per minute. What weighted allocation meets that target on average?",
    "Use 2.5% for the candidate and 97.5% for stable. Real traffic can vary, so enforce hard capacity limits separately."
  ],
  [
    "cp-canary-phases", "3.5", "Canary hook sequence", "guide/3.5/1",
    "Identify the work that happens once and the steps that repeat as each audience increment becomes eligible.", ["cp-increment-scope","cp-canary-quantity","cp-lifecycle"],
    "An Azure Pipelines canary on its successful path has four increments. How many times do `preDeploy` and `postRouteTraffic` run?",
    "`preDeploy` runs once. `postRouteTraffic` runs once after each increment, for four executions."
  ],
  [
    "cp-canary-quantity", "3.5", "Per-increment activity counts", "lab/ring",
    "Draw the sequence of expansion checks and total the records emitted at each repeated phase.", ["cp-canary-phases","cp-increment-scope"],
    "A successful Azure canary writes one initialization record, one record per `routeTraffic`, one per `postRouteTraffic` and one final success record. With four increments, how many records appear?",
    "Ten. Count one initialization, four pairs of per-increment records and one final result."
  ],
  [
    "cp-regional-health", "3.5", "Regional rollout criteria", "rollout",
    "Check sample volume, error rate and tail latency independently for each regional candidate.", ["cp-canary-errors","cp-traffic-mixture","cp-load-threshold"],
    "A ring needs 1,000 requests or more, errors below 1% and p95 below 400 ms. It reports 10 failures in 1,000 requests and p95 of 320 ms. Which requirement fails?",
    "Its error rate is exactly 1%. It meets the volume and latency conditions but misses the strict error threshold."
  ],
  [
    "cp-traffic-mixture", "3.5", "Version-specific health", "rollout",
    "Keep a separate denominator for the candidate so stable traffic cannot dilute the signal.", ["cp-canary-errors","cp-regional-health","cp-blast"],
    "Stable handles 90% of requests at 0.1% errors, while a 10% canary has 3% errors. The candidate limit is 1%. Why is the blended 0.39% misleading?",
    "The candidate itself has 3% errors. Its smaller share of total traffic hides the breach in the blended metric."
  ],
  [
    "cp-preview-blocker", "3.5", "Preview swap prerequisites", "slot",
    "Identify the source, target and applicable preview restrictions before testing with production settings.", ["cp-slot-settings","cp-swap-order"],
    "App Service site authentication is enabled on production only. Why is swap with preview unavailable even though staging has it off?",
    "Site authentication on either slot prevents swap with preview. Choose an appropriate validation approach that preserves required authentication."
  ],
  [
    "cp-dock-canary", "3.5", "Stopping a failing rollout", "rollout",
    "Compute the candidate’s own error rate and apply the pre-agreed stop rule.", ["cp-canary-errors","cp-regional-health","cp-traffic-mixture"],
    "The stop rule is a candidate failure rate above 1%. Candidate has 11 failures among 1,000 requests and stable has 50 among 20,000. What does the rule require?",
    "Stop the candidate rollout. Its failure rate is 1.1%, above the limit, despite stable having a larger failure count."
  ],
  [
    "cp-dock-retry", "3.5", "Advancing only one step", "lab/ring",
    "Check how many full observation windows have passed since the fix, then choose the next allowed exposure.", ["cp-ring-order","cp-regional-health","cp-canary-errors"],
    "A corrected version passes the 5% window. The policy requires separate 5%, 25% and 50% windows. Which allocation comes next?",
    "Advance to 25% and observe that window before considering 50%. Retain the rollback path during the rollout."
  ],
  [
    "cp-dark-launch", "3.6", "Deploying before release", "guide/3.6/3",
    "Locate the feature flag evaluation in the running application and identify what updates it.", ["cp-flag-stale","cp-flag-switch","cp-flag-filter"],
    "A feature is already in production behind a remote flag. Existing instances read settings only at startup. What needs to happen for them to pick up Tuesday’s scheduled flag edit?",
    "Running instances must refresh and evaluate the new configuration, or be restarted under a controlled plan."
  ],
  [
    "cp-flag-filter", "3.6", "Targeted feature exposure", "investigate/3.6",
    "Choose the audience filter that identifies who may see the feature, then add the time condition.", ["cp-dark-launch","cp-flag-stale","cp-flag-switch"],
    "A pilot must include only the named accounting group next Tuesday. Which two dimensions must the feature policy test?",
    "Require both group targeting and a time window. With the `All` requirement, the accounting group and date must both qualify."
  ],
  [
    "cp-flag-stale", "3.6", "Refreshing feature settings", "guide/3.6/3",
    "Verify both that the application loads feature flags and that running instances refresh them.", ["cp-dark-launch","cp-flag-switch","cp-flag-lifetime"],
    "A flag changes in the store and a newly started worker sees it. Existing workers do not. What should you inspect before changing the flag again?",
    "Check how running workers refresh their feature definitions and when they next evaluate the flag. Startup success does not prove runtime refresh."
  ],
  [
    "cp-flag-lifetime", "3.6", "Removing a rollout flag", "guide/3.6/4",
    "List active versions and viable rollback candidates before removing configuration they may still need.", ["cp-flag-stale","cp-dark-launch","cp-expand"],
    "A new build no longer reads a flag, but the approved fallback still requires it. When can the team retire that setting?",
    "Keep it until supported consumers and rollback candidates can operate without it. Retire the obsolete branch and setting once that dependency is gone."
  ],
  [
    "cp-flag-switch", "3.6", "Disabling a failing feature", "guide/3.6/3",
    "Identify the guarded behavior, then verify refresh and recovery on every serving instance.", ["cp-flag-stale","cp-dark-launch","cp-flag-filter"],
    "The switch is off in the portal but one instance still produces new-path errors. What should operations verify?",
    "Check the effective flag value and refresh on that instance, then monitor whether traffic and errors actually return to the expected path."
  ],
  [
    "cp-deployment-job", "3.6", "Deployment job semantics", "lab/approval",
    "Locate the deployment job’s named environment and determine what gets checked before the stage can enter it.", ["cp-lifecycle","cp-enforce-check","cp-protected-input"],
    "A regular Azure Pipelines job called `DeployProduction` runs a rollout script. What YAML structure binds it to the production environment’s deployment history?",
    "Declare `deployment: DeployProduction` with `environment: production` and the release strategy. A job name alone does not bind it to a resource."
  ],
  [
    "cp-lifecycle", "3.6", "Deployment hook ordering", "lab/rollback",
    "Place application deployment, routing and a live health probe in the order their evidence becomes available.", ["cp-deployment-job","cp-canary-phases","cp-increment-scope"],
    "A verification step must inspect newly routed user traffic. Which deployment hook should carry this check?",
    "Run the check in `postRouteTraffic` after the new version is installed and traffic is routed."
  ],
  [
    "cp-image-digest", "3.6", "Immutable container references", "brief/3.6-02",
    "Compare the manifest identifier tested by CI with the image actually resolved by the deployment.", ["cp-registry-running","cp-image-scan"],
    "A tag still says approved, but its registry manifest changed after testing. Which reference identifies the exact reviewed manifest?",
    "Use the reviewed digest in the deployment reference. A mutable tag can resolve to a different manifest later."
  ],
  [
    "cp-expand", "3.6", "Compatible schema rollout", "brief/3.6-04",
    "Check that both the current application and its fallback can use the database at every stage.", ["cp-migration-retry","cp-swap-back","cp-flag-lifetime"],
    "An old worker still writes the legacy column while new workers dual-write. Is it time to remove that column?",
    "No. Finish migrating data and consumers first. Delay removal until active clients and approved rollback versions no longer need it."
  ],
  [
    "cp-migration-retry", "3.6", "Retrying a database migration", "brief/3.6-04",
    "Identify the durable evidence that a migration completed before deciding to apply it again.", ["cp-expand"],
    "A deployment loses its connection just after sending a migration. The database journal already shows the intended version as committed. How should the retry handle the recorded work?",
    "Verify the committed state and skip completed work. A lost acknowledgement does not mean the transaction failed."
  ],
  [
    "cp-ordered-releases", "3.6", "Exclusive lock behavior", "lab/approval",
    "Separate the environment check that controls admission from the policy for waiting releases.", [],
    "Three Azure release runs contain non-skippable migrations. Which policy makes all waiting runs eligible to acquire an existing exclusive environment lock?",
    "Use `lockBehavior: sequential`. A dependency inside one run cannot choose the queue policy for several runs."
  ],
  [
    "cp-protected-input", "3.6", "Branch control on linked resources", "lab/approval",
    "List all resources consumed by the stage and check each branch before relying on an approval.", ["cp-enforce-check","cp-deployment-job"],
    "A release definition comes from allowed main, but its linked artifact originates on a protected branch outside the allowed list. Can a later approval override the failed branch check?",
    "No. The linked resource must also satisfy the static branch-control check before the stage can proceed to approvals."
  ],
  [
    "cp-environment-review", "3.6", "GitHub environment reviewers", "lab/gh-review",
    "Identify the job that needs the protected environment and who is eligible to grant its approval.", ["cp-secret-boundary"],
    "A GitHub environment lists two reviewers and prevents self-review. One reviewer initiates a deployment. Who can grant the required review?",
    "The initiator cannot satisfy the review. The other eligible reviewer can approve the deployment under the standard required-reviewer rule."
  ],
  [
    "cp-secret-boundary", "3.6", "Environment secret access", "lab/gh-review",
    "Place the signing operation inside the job that actually waits for environment approval.", ["cp-environment-review","cp-file-boundary"],
    "A GitHub build job runs before approval. Where should the signing secret be stored and where should the unsigned artifact go?",
    "Pass the unsigned artifact to the deployment job. Keep the signing secret in the protected environment for use after its rules pass."
  ],
  [
    "cp-increment-scope", "3.6", "Canary increment scope", "guide/3.5/1",
    "Map the current increment to the deployment, routing and verification steps that repeat for each stage of exposure.", ["cp-canary-phases","cp-canary-quantity","cp-lifecycle"],
    "An Azure canary script reads `strategy.increment` during `preDeploy`. Why might the value be unavailable there?",
    "Initialization runs before the increments. Use the value in `deploy`, `routeTraffic` or `postRouteTraffic` for the current increment."
  ]
]
