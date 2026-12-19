export default [
  [
    "b01", "1.1", "Issue dependency direction", "investigate/1.1",
    "Read each relationship from the selected issue and identify what it must wait for.", [],
    "Issue 40 must finish before issue 50. You are viewing issue 40. How should issue 50 appear?",
    "Issue 40 blocks issue 50. When viewed from 50, the same relationship says that 50 is blocked by 40."
  ],
  [
    "b02", "3.4", "Matrix inclusion rules", "build/workflow",
    "Locate the GitHub job definition and sketch each expanded copy before reasoning about dependent work.", ["cp-matrix"],
    "A matrix has a single axis, `os: [linux, windows]`. An `include` entry adds `{ os: macos, report: true }`. How many jobs run?",
    "Three. The new OS cannot be added to either original combination without replacing an original value, so GitHub adds a separate job."
  ],
  [
    "b03", "2.2", "Partial and shallow clones", "brief/2.2-03",
    "Distinguish files present in the working tree from history and objects transferred to the clone.", ["cp-sparse","cp-monorepo"],
    "A developer wants full commit history, old file contents on demand and a working tree limited to two directories. Which two techniques fit?",
    "Use a partial clone with `--filter=blob:none` for delayed blob transfer on a supporting server. Use sparse checkout for the directory selection."
  ],
  [
    "b04", "3.2", "Test batches by duration", "brief/3.2-04",
    "Balance historical minutes across agents and compare the longest batch with an equal-count split.", [],
    "Tests take 11, 9, 3 and 1 minutes. With every test running once, how can two agents both finish in 12 minutes?",
    "Pair 11 with 1 and 9 with 3. VSTest’s `basedOnExecutionTime` mode uses prior timings to seek balanced batches."
  ],
  [
    "b05", "3.1", "Upstream package resolution", "brief/3.1-01",
    "Separate a previously saved package from a new version that still requires an upstream lookup.", ["cp-feed-sources","cp-upstream","cp-feed-pipeline"],
    "Source B supplied a version last week and the feed saved it. Source A now comes first and also has that version. What supplies a fresh client’s exact-version restore from the feed?",
    "The saved feed copy. Upstream order matters when no direct publication or saved copy satisfies the request."
  ],
  [
    "b06", "4.1", "Cross-project build access", "brief/2.2-05",
    "Find the effective permission on the target repository for the identity actually making the request.", [],
    "The build moves from Portal to Sales in the same organization. With project-scoped tokens, whose repository grants should the team check now?",
    "Check the Sales project’s Build Service identity. Grant only the target-project and repository access the build needs."
  ],
  [
    "b07", "3.4", "Template repository scripts", "brief/3.4-08",
    "Separate the reusable YAML steps inserted into a plan from the files those steps expect on the worker.", ["cp-reuse"],
    "A shared YAML template now uses only inline commands. Under what change would the worker need a checkout of the shared repository?",
    "If a step starts reading files stored there, check out that repository on the agent. Template expansion by itself does not put those files on disk."
  ],
  [
    "b08", "3.3", "Linux job containers", "brief/3.3-04",
    "Decide which tools must be available in the execution image before the first script starts.", [],
    "A standard Linux job image has Bash and a supported runtime. Its entrypoint prints a banner and exits. Why can the job still fail?",
    "The container exits before the agent can execute later steps. Remove that entrypoint so the agent can keep the container running."
  ],
  [
    "b09", "1.2", "Shared Boards charts", "review/peer/peer-1.2-b",
    "Choose which bugs belong in a team query before checking how the dashboard will display it.", ["cp-dashboard-pair","cp-team-query"],
    "A flat-list query works in My Queries. What still needs to change before using it as a team dashboard query chart?",
    "Save it under Shared Queries with the required team access. Its flat shape meets one requirement and its location must meet the other."
  ],
  [
    "b10", "2.1", "Semi-linear Git history", "guide/2.1/3",
    "Draw the target after replaying commits, then decide whether a merge boundary must remain.", ["cp-linear","cp-squash"],
    "The team now wants to replay each change but forbids merge commits. Which Azure Repos completion option fits?",
    "Rebase and fast-forward. It preserves the sequence of replayed commits without adding the final merge boundary."
  ],
  [
    "b11", "3.9", "Bicep registry references", "investigate/3.9",
    "Separate the registry reference that supplies a module’s code from its deployment name.", ["cp-module-choice"],
    "The registry is `rail.azurecr.io`, the module repository is `infra/api` and the approved tag is 3.1.0. With no alias, what goes inside the module path quotes?",
    "`br:rail.azurecr.io/infra/api:3.1.0`. The br scheme selects a Bicep registry and the tag selects the reviewed version."
  ],
  [
    "b12", "5.2", "Missing KQL intervals", "build/kql",
    "Identify the time filter and grouping key before deciding how empty intervals should appear.", ["cp-bucket","cp-five-minute-total"],
    "A make-series count uses default zero, from 10:00 to 10:15 with a 5-minute step. Rows occur at 10:05, 10:06 and 10:15. What is the array?",
    "`[0, 2, 0]`. The middle bucket starts at 10:05. The 10:15 row is exactly on the excluded upper boundary."
  ],
  [
    "b13", "3.6", "Pod-based canaries", "review/peer/peer-3.5-b",
    "Compare rounding rules across Kubernetes rollout strategies before you calculate the extra replicas.", ["cp-rolling"],
    "`KubernetesManifest` uses a pod-based canary with 18 replicas in the manifest and a 20% trial. How many baseline and canary pods are added?",
    "Three of each. The task rounds 3.6 down separately for both. Pod counts alone cannot guarantee an exact request share."
  ],
  [
    "b14", "3.5", "Fresh rollout baselines", "rollout",
    "Compare the candidate to a baseline over the same observation window and check their sample sizes.", ["cp-canary-errors","cp-traffic-mixture"],
    "The new build has 2% errors, a fresh stable-code baseline has 1.8%, and established pods have 0.2%. What is the difference against the fresh baseline?",
    "0.2 percentage points. The fresh baseline helps control for startup effects that both new groups may share."
  ],
  [
    "b15", "5.1", "Filtering container logs", "brief/5.1-04",
    "Distinguish the namespace and stream used at collection time from a query over logs already stored.", ["cp-pods"],
    "Only noisy stderr from loadgen should be excluded. All stdout must stay. Where do you change collection?",
    "Exclude loadgen in the stderr settings of the Container insights ConfigMap. Keep the stdout settings unchanged. A query filter would act after ingestion."
  ],
  [
    "b16", "3.4", "Business Hours checks", "lab/approval",
    "Find the stage waiting for resource checks and list which approvals must still be valid when it starts.", [],
    "Business Hours closes at 10:00. Another required check clears at 09:55 and all checks now pass. Can the stage start at 09:55?",
    "Yes. Business Hours is still valid. A stage blocked until after the window closes would need a later window before its timeout."
  ],
  [
    "b17", "4.3", "Defender annotation filters", "brief/4.3-04",
    "Compare the provider and prerequisites of Azure Repos annotations with the specific Defender route in the question.", [],
    "An annotation route requires High or worse IaC findings. A library vulnerability and a Terraform finding are both High on changed lines. Which matches the route?",
    "The Terraform finding meets both the category and severity filters. The library vulnerability passes only the severity test."
  ],
  [
    "b18", "1.3", "Webhook recovery", "investigate/1.3",
    "Trace a release through its delivery identifier and decide how to handle a replay safely.", ["cp-delivery","cp-hook-repeat","cp-hook-delay"],
    "A receiver recorded a release event but lost the HTTP response. The operator requests redelivery. How should the receiver prevent a duplicate announcement?",
    "Persist `X-GitHub-Delivery`. GitHub reuses this ID for redelivery, so acknowledge an already processed event without announcing the release twice."
  ],
  [
    "b19", "2.2", "Stashing untracked files", "guide/2.2/1",
    "Inventory tracked edits and brand-new files before choosing a command that changes the working tree.", [],
    "An engineer must save tracked edits, a new untracked test and an ignored local fixture in the same stash. Which option is needed?",
    "Use `git stash push --all`. The narrower `--include-untracked` option leaves ignored files out."
  ],
  [
    "b20", "3.8", "Retry thresholds", "guide/3.8/4",
    "Distinguish isolated test instability from a widespread failure before counting permitted retries.", ["cp-flaky"],
    "A test policy retries failures only below 10%, with up to two retries. Fifteen of 100 tests fail. How many reruns does the cap guarantee?",
    "Zero. A 15% failure rate exceeds the threshold, so this run never qualifies for retries."
  ],
  [
    "b21", "1.1", "GitHub sub-issue progress", "brief/5.1-07",
    "Choose the project field that answers the reporting question before configuring the view.", ["cp-portfolio"],
    "A child row should identify the issue it rolls up to. The parent row should show completion of all its children. Which fields go where?",
    "Use Parent issue on the child and Sub-issue progress on the parent. The first names a relationship and the second aggregates completion."
  ],
  [
    "b22", "3.7", "Self-service environment roles", "brief/3.7-05",
    "Find the relevant Azure Deployment Environments project before assigning a role at that scope.", ["cp-catalog","cp-catalog-source"],
    "A person should create and manage only their own environments in an existing project. Which built-in role grants the required self-service access?",
    "Deployment Environments User. Project administration would grant additional powers beyond the requirement."
  ],
  [
    "b23", "4.2", "Secrets for Dependabot runs", "guide/4.2/3",
    "Identify which automation supplies the secret and restrict what that credential can read.", [],
    "A read token exists only as a GitHub Actions secret. A contributor PR can use it, but a Dependabot PR cannot. Where must its approved credential be configured?",
    "Store a narrowly scoped credential as a Dependabot secret under the expected name. Its source matters independently of the token’s privileges."
  ],
  [
    "b24", "3.4", "Typed dispatch inputs", "lab/gh-env",
    "Check where a GitHub Actions value comes from before deciding how a step or job interprets it.", [],
    "A manual input called promote is declared Boolean and left unchecked. What is the difference between `inputs.promote` and `github.event.inputs.promote`?",
    "The first is Boolean `false`. The second is the nonempty string `\"false\"`. Use the typed input directly in the condition."
  ],
  [
    "b25", "4.3", "Allowed dependency licenses", "review/peer/peer-4.3-b",
    "Separate the rule that determines a failing dependency review from the rule that blocks a merge.", ["cp-license","cp-dependency-pr","cp-scan-gate"],
    "A package uses MIT and has a High vulnerability. MIT is allowed and the failure threshold is High. Which evaluation decides the outcome?",
    "The vulnerability criterion fails despite the permitted license. Keep one license list mode and evaluate vulnerabilities separately."
  ],
  [
    "b26", "5.1", "GitHub Actions metrics", "brief/5.1-08",
    "Separate how long a job waits from how many runner minutes it consumes.", [],
    "The team moves from investigating queue times to comparing runner minutes used by repositories. Which metrics view fits the new question?",
    "Usage metrics. Choose performance metrics for delays and failure trends."
  ],
  [
    "b27", "2.1", "Latest GitHub push approval", "guide/2.1/2",
    "Compare resetting past votes with requiring a new independent review of the most recent push.", ["cp-author-vote","cp-reset-vote"],
    "Two authorized reviewers approved yesterday. One pushes a new commit today. Under the independent latest-push rule, who can satisfy the new review requirement?",
    "The other reviewer can approve the latest push. It must be approved by someone other than the pusher. Earlier reviews can stay on record under this rule."
  ],
  [
    "b28", "3.6", "Combining feature filters", "investigate/3.6",
    "List the audience and time conditions separately, then test one person who satisfies only one condition.", ["cp-flag-filter"],
    "A pilot tries a feature outside its launch window. The audience filter passes and the time filter fails. What changes if Any becomes All?",
    "Any allows the pilot through because one filter passes. All keeps the feature off because the time window failed."
  ],
  [
    "b29", "1.2", "Delivered sprint velocity", "brief/4.1-09",
    "Check how a team’s iterations are defined before comparing planned scope with actual completion.", ["cp-dashboard-pair","cp-burndown"],
    "A five-point story planned for Sprint 2 finishes in Sprint 3. An eight-point story planned for Sprint 3 stays open. How much completed velocity do these stories add to Sprint 3?",
    "Five points. Only the first story completed there. The second belongs to the planned scope but delivered no points yet."
  ],
  [
    "b30", "3.1", "Central NuGet versions", "review/peer/peer-3.1-b",
    "Distinguish choosing package versions from checking that CI restores the intended dependency graph.", [],
    "A nested `Directory.Packages.props` overrides one package and copies all other root entries. How can it inherit future changes to the other entries automatically?",
    "NuGet loads the nearest file. Import the root file before using Update for the one local exception."
  ],
  [
    "b31", "3.3", "One-job GitHub runners", "brief/3.3-04",
    "Compare resetting an agent with provisioning a fresh worker and retaining diagnostics elsewhere.", ["cp-runner-maintenance"],
    "An ephemeral runner completes its only job and the VM is immediately deleted. What evidence may be unavailable later?",
    "Local runner diagnostics disappear with the VM. Forward them to durable storage outside the host before removal."
  ],
  [
    "b32", "3.5", "Front Door weight eligibility", "rollout",
    "Calculate the expected traffic exposure before comparing the observed candidate and baseline samples.", [],
    "Stable has weight 9 and trial weight 1. They are healthy at the same priority, but trial falls outside the allowed latency band. What is trial’s share at that edge?",
    "Zero under those conditions. Weights divide traffic only among origins that survive the preceding selection steps."
  ],
  [
    "b33", "2.2", "Git LFS history migration", "guide/2.2/4",
    "Distinguish tracking future binary changes from replacing blobs that already exist in history.", ["cp-large-audio","cp-pointers"],
    "A team commits a rule to track future .psd files in LFS. What separate work would convert earlier large blobs and why does the team need to coordinate it?",
    "A coordinated history migration is needed to convert old blobs. Rewritten commits can have new IDs, so plan how collaborators will resynchronize."
  ],
  [
    "b34", "3.8", "Self-hosted workspace cleanup", "guide/3.3/3",
    "Compare persistent and fresh workers before deciding which build directories to clean.", [],
    "One tool cache sits in `Build.BinariesDirectory` and another in a sibling folder. Which cache is removed by `workspace: { clean: outputs }`?",
    "The one in `Build.BinariesDirectory`. The `outputs` option clears that directory on the self-hosted worker and leaves its sibling alone."
  ],
  [
    "b35", "3.5", "Slot swap preview", "slot",
    "Probe the source during preview and compare its build and settings with what production still serves.", ["cp-slot-settings","cp-swap-order","cp-preview-blocker"],
    "Staging has the new build and production the old one. During a paused preview, where can the team test the new build with the target settings?",
    "Test the source staging endpoint using read-only probes. The public production URL still serves the old build until the swap completes."
  ],
  [
    "b36", "3.6", "App Configuration selection order", "review/peer/peer-3.6-a",
    "Inspect what the application loads and distinguish ordinary configuration selections from feature flag loading.", [],
    "Unlabelled defaults set a timeout of 6 and currency GBP. The live label sets only timeout 3. What happens when the live selection runs last?",
    "Timeout becomes 3 and currency remains GBP. The later selection overrides only the key it supplies."
  ],
  [
    "b37", "5.2", "Application Map service identity", "guide/5.2/3",
    "Follow a request between service components, then distinguish a service name from a particular replica.", [],
    "Four payment replicas use four distinct cloud role names. How should the telemetry identify one service and four instances?",
    "Give all replicas the same cloud role name for payments and a different role instance for each replica."
  ],
  [
    "b38", "4.1", "Slot managed identities", "slot",
    "Track which slot serves production after the swap and which principal it uses for storage access.", ["cp-slot-settings","cp-authorize","cp-storage-scope"],
    "A slot swap is reversed. Production now runs the older build again. Which system-assigned identity should hold the data grant for normal service?",
    "The production slot’s identity. Identities stay with their slots as builds move between them."
  ],
  [
    "b39", "3.2", "Classic release gates", "brief/3.2-01",
    "Compare every gate within each sample and locate the first interval in which all are healthy.", [],
    "Gate A alone passes at 10:00. Gate B alone passes at 10:05. Both pass at 10:10, but the timeout was 10:08. Does the stage clear?",
    "No. Earlier individual successes cannot be combined. The first joint success would fall after the timeout."
  ],
  [
    "b40", "3.4", "Branch-local schedules", "lab/trigger",
    "Separate the condition that queues a run from conditions evaluated only after it exists.", ["cp-schedule-shadow"],
    "A weekly job should run Monday at 01:15 in fixed UTC+02:00. What UTC time and local YAML requirement apply to `release/9`?",
    "Use Sunday 23:15 UTC. The YAML in `release/9` must define a schedule whose branch filter includes `release/9`, with no UI schedule overriding it."
  ]
]
