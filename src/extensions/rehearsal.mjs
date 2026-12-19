// Standalone practice. The original ID is used only for routing, never as a question dependency.
export const rehearsalExtensions = [
  {
    id: "xr-p02-1",
    original: "p02",
    topic: "1.2",
    skill: "Read a historical field alongside a live one",
    level: "core",
    kind: "multiple",
    prompt: "Support is auditing handoffs to and from Mira. Each first name represents one distinct team member. Which two tickets does this Azure Boards query return?",
    exhibit: "Query Editor\n    Assigned To   Was Ever   Mira\nAND State         <>         Closed\n\nTicket   Assignees (oldest first)   State now\nT12      Mira → Jon                 Active\nT13      Sara → Jon                 Active\nT14      Sara → Mira → Ali          Closed\nT15      Ali → Mira → Sara          New\nT16      Jon → Sara                 Closed",
    options: [
      {label: "Ticket T12", feedback: "Mira appears in the assignment history. The current state also passes the filter."},
      {label: "Ticket T13", feedback: "An active ticket still needs a recorded assignment to Mira. Neither assignee matches."},
      {label: "Ticket T14", feedback: "Mira handled this ticket, but its current Closed state excludes it."},
      {label: "Ticket T15", feedback: "The middle assignment meets the history test. New also satisfies the current-state condition."},
      {label: "Ticket T16", feedback: "The history contains no assignment to Mira and the current state is Closed."}
    ],
    correct: [0,3],
    rule: "Read `Was Ever` across field revisions. Apply a plain comparison to the field’s current value.",
    source: {
      url: "https://learn.microsoft.com/en-us/azure/devops/boards/queries/wiql-syntax?view=azure-devops",
      label: "Azure Boards historical assignment queries"
    },
    tip: {
      concept: "Handoffs between assignees",
      advice: "Check historical ownership separately from the ticket’s current state.",
      prompt: "Ticket T14 was once assigned to Mira and reopens from Closed to Active. Which test changes from false to true, `Assigned To Was Ever Mira` or `State <> Closed`?",
      answer: "Only `State <> Closed` changes. T14 already had an assignment to Mira, so it now matches both conditions."
    }
  },
  {
    id: "xr-p02-2",
    original: "p02",
    topic: "1.2",
    skill: "Recognize the limits of history filters",
    level: "challenge",
    kind: "single",
    prompt: "An audit in Azure Boards requires proof that each completed item entered Pilot before it entered Review for the first time. What can this saved query establish?",
    exhibit: "State = Done\nAND State Was Ever Pilot\nAND State Was Ever Review\n\nBoth historical states can occur in either order.\nThe workflow allows returns to an earlier state.",
    options: [
      {label: "Each result passed directly from Pilot into Review.", feedback: "Other states can occur between the two visits. The clauses contain no adjacency test."},
      {label: "Each result has visited both states in some order.", feedback: "Each history clause establishes a visit. Compare the first matching revisions to establish their order."},
      {label: "Each result reached Pilot before its first Review.", feedback: "Clause order determines how conditions are read. It does not impose a sequence on the recorded visits."},
      {label: "Each result left Review exactly once before Done.", feedback: "Historical membership supplies no count of visits or departures."}
    ],
    correct: [1],
    rule: "Two `Was Ever` clauses can confirm visits to both states. To prove their order, inspect the sequence of changes.",
    source: {
      label: "Azure Boards query operators",
      url: "https://learn.microsoft.com/en-us/azure/devops/boards/queries/query-operators-variables?view=azure-devops"
    },
    tip: {
      concept: "Historical visits and sequence",
      advice: "Read the revision order before drawing conclusions about the route a work item took.",
      prompt: "A ticket followed `Review → Pilot → Review → Done`. Why can two `Was Ever` clauses match it even though the audit requires Pilot before the first Review?",
      answer: "Both historical values exist. The first Review occurred before Pilot, even though a later Review followed Pilot."
    }
  },
  {
    id: "xr-p05-1",
    original: "p05",
    topic: "3.4",
    skill: "Time a downstream stage trigger",
    level: "core",
    kind: "single",
    prompt: "A downstream Azure pipeline uses this pipeline resource as its only trigger. When is the first point at which the trigger conditions are satisfied?",
    exhibit: "resources:\n  pipelines:\n  - pipeline: parcel\n    source: Parcel-CI\n    trigger:\n      stages: [Compile, Scan]\n\nParcel-CI event log\n14:02  Compile succeeds\n14:04  Scan starts\n14:09  Scan succeeds\n14:17  Archive succeeds and the run ends",
    options: [
      {label: "14:02 when Compile succeeds", feedback: "One required stage is still outstanding. Azure requires success of every listed stage."},
      {label: "14:04 when Scan starts", feedback: "Starting the last required stage gives no successful result for that stage yet."},
      {label: "14:09 when Scan succeeds", feedback: "Both listed stages have succeeded. The unrelated Archive stage can finish later."},
      {label: "14:17 when Archive succeeds", feedback: "The explicit stage list lets the trigger qualify before the upstream run finishes."}
    ],
    correct: [2],
    rule: "A pipeline resource with a stage filter can trigger after all named stages succeed, while other stages continue.",
    source: {
      label: "Pipeline completion triggers",
      url: "https://learn.microsoft.com/en-us/azure/devops/pipelines/process/pipeline-triggers?view=azure-devops"
    },
    tip: {
      concept: "Early pipeline handoff",
      advice: "Mark the completion of every stage named under the resource trigger.",
      prompt: "A completion trigger now requires Compile, Scan and Archive. The first two succeed but Archive fails. At what point does the upstream run qualify?",
      answer: "It never qualified. Compile and Scan succeeded, but Archive became a required stage and failed."
    }
  },
  {
    id: "xr-p05-2",
    original: "p05",
    topic: "3.4",
    skill: "Identify which pipeline YAML runs",
    level: "challenge",
    kind: "single",
    prompt: "Two Azure pipelines share a Git repository. The settings and filters below are in effect when `Package-CI` succeeds. Which release pipeline version, if any, runs automatically?",
    exhibit: "Package-CI branch  refs/heads/release/8\nConsumer setting\n  Default branch for manual and scheduled builds = main\n\nCompletion filters in the consumer YAML\nmain       include refs/heads/release/*\nrelease/8  include refs/heads/main\n\nCI is explicitly disabled. No tag or stage filters apply.",
    options: [
      {label: "The version on main, because its filter qualified.", feedback: "Main supplies the filter. With one shared repository, the qualifying event runs the version on the triggering branch."},
      {label: "Neither version, because the release filter rejects itself.", feedback: "The consumer’s default-branch version supplies the filter that decides whether the event qualifies."},
      {label: "Both versions, because the branches reference one pipeline.", feedback: "A single matching completion event does not request one consumer run per branch."},
      {label: "The version on release/8, after main admits the event.", feedback: "The configured default branch accepts the upstream branch. The shared repository then selects the release branch’s pipeline version."}
    ],
    correct: [3],
    rule: "Check the consumer’s default branch for the completion filters. With a shared repository, a qualifying run uses the triggering branch’s version.",
    source: {
      label: "Pipeline completion triggers",
      url: "https://learn.microsoft.com/en-us/azure/devops/pipelines/process/pipeline-triggers?view=azure-devops"
    },
    tip: {
      concept: "Which YAML version runs",
      advice: "Separate the branch used for matching from the branch selected for execution.",
      prompt: "Two pipelines now use different repositories. The consumer’s default is main, and its filter accepts a release-branch completion. Which consumer version runs?",
      answer: "The consumer version on main. The shared-repository branch selection no longer applies."
    }
  },
  {
    id: "xr-p06-1",
    original: "p06",
    topic: "3.5",
    skill: "Offer an opt-in slot",
    level: "core",
    kind: "multiple",
    prompt: "A team has an App Service slot called `pilot`. Testers must opt in through a link on the production hostname. Fresh visitors who never opt in must stay on production. Which two actions meet both goals?",
    exhibit: "The app uses App Service slot routing.\nThe pilot slot has its untouched default traffic setting.\nAccess control is handled separately.",
    options: [
      {label: "Set the pilot traffic percentage explicitly to zero.", feedback: "Saving an explicit zero enables manual routing to the slot while assigning zero automatic traffic."},
      {label: "Put `?x-ms-routing-name=self` on the opt-in link.", feedback: "The reserved value `self` pins the visitor to production."},
      {label: "Set pilot to 1% and suppress the link for ordinary visitors.", feedback: "A positive share can still route ordinary visitors to pilot even without the link."},
      {label: "Put `?x-ms-routing-name=pilot` on the opt-in link.", feedback: "The query parameter names the slot the tester wants to reach through the production hostname."},
      {label: "Send opt-in visitors to the pilot slot’s own hostname.", feedback: "A direct slot URL selects the build, but the team requires an opt-in through the production hostname."}
    ],
    correct: [0,3],
    rule: "For manual opt-in, explicitly set the slot to 0% and use its name in the routing query parameter. Keep authorization separate.",
    source: {
      label: "App Service slot routing",
      url: "https://learn.microsoft.com/en-us/azure/app-service/deploy-staging-slots"
    },
    tip: {
      concept: "Opting in to a slot",
      advice: "Compare an explicit zero allocation with a named routing link.",
      prompt: "An App Service pilot tester wants a return link on the production hostname. Which routing value sends that browser back to production?",
      answer: "Use `?x-ms-routing-name=self`. App Service then pins that browser session to production."
    }
  },
  {
    id: "xr-p06-2",
    original: "p06",
    topic: "3.5",
    skill: "Compare client and request shares",
    level: "challenge",
    kind: "single",
    prompt: "All clients start fresh at the production URL of an App Service app. They retain their routing cookies for the 15-minute observation. Which interpretation correctly explains the two exposure measures?",
    exhibit: "Configured pilot share    20%\n\nDestination  Clients   Requests per client\nProduction        80                     2\nPilot             20                     8\n\nNo client manually chose a slot.",
    options: [
      {label: "Pilot received 20% of clients and 20% of requests.", feedback: "The two populations send different numbers of requests per client. Client share cannot stand in for request share."},
      {label: "Pilot received 50% of clients and 20% of requests.", feedback: "Only 20 clients reached pilot. Counting calls separately gives 160 pilot requests."},
      {label: "Pilot received 20% of clients and 50% of requests.", feedback: "Twenty of 100 clients used pilot. They sent 160 requests, matching the 160 from production clients."},
      {label: "Pilot received 50% of clients and 50% of requests.", feedback: "The request counts are equal, but the client counts differ by a factor of four."}
    ],
    correct: [2],
    rule: "Slot routing assigns clients. A pinned client’s activity level affects the request volume observed on its slot.",
    source: {
      label: "App Service slot routing",
      url: "https://learn.microsoft.com/en-us/azure/app-service/deploy-staging-slots"
    },
    tip: {
      concept: "Client share and request share",
      advice: "Compute the client allocation first and the request volume second.",
      prompt: "At the App Service pilot, 20 clients send four requests each. Production handles 160 requests. What fraction of all requests reaches the pilot?",
      answer: "One third. The pilot clients send 80 requests out of 240 total. Their share of clients stays at 20%."
    }
  },
  {
    id: "xr-p08-1",
    original: "p08",
    topic: "4.2",
    skill: "Plan a repository secret cutover",
    level: "core",
    kind: "single",
    prompt: "A deployment waits for environment approval. The repository credential it captured has expired and its replacement is available. How can the team deploy using the new secret without printing it?",
    exhibit: "GitHub Actions\n18:00  Workflow run queues\n18:03  Repository secret DEPOT_TOKEN rotates\n18:04  Rotation has propagated\n18:06  Approval is still pending\n\nNo environment secret has the same name.",
    options: [
      {label: "Approve the waiting deployment after 18:06.", feedback: "Approval permits the job to start. It does not refresh the run’s repository secret snapshot."},
      {label: "Move the token reference into a later step in that job.", feedback: "Reading the same repository secret from a later step still uses the queued run’s snapshot."},
      {label: "Cancel the obsolete run and queue a new run now.", feedback: "A new run queued after propagation obtains the replacement value. Follow the normal approval process for that run."},
      {label: "Leave the run pending until a new runner comes online.", feedback: "The runner’s availability affects scheduling. It does not change when GitHub reads repository secrets."}
    ],
    correct: [2],
    rule: "Queue a fresh workflow run after a repository secret changes when the deployment must use that new value.",
    source: {
      label: "When GitHub Actions reads secrets",
      url: "https://docs.github.com/en/actions/reference/security/secrets"
    },
    tip: {
      concept: "A queued release and an expired secret",
      advice: "Identify which credential snapshot already exists before approving a waiting job.",
      prompt: "A GitHub deployment now uses only an environment secret. Which event determines the version available to a waiting job?",
      answer: "The start of the job that references that environment. A rotation completed before that job starts can supply its new value."
    }
  },
  {
    id: "xr-p08-2",
    original: "p08",
    topic: "4.2",
    skill: "Apply secret scope across successive jobs",
    level: "challenge",
    kind: "single",
    prompt: "Two jobs in one GitHub Actions run both reference the `yard` environment. That environment and the repository define `PUBLISH_KEY`. Which versions do the two jobs resolve, in order?",
    exhibit: "07:00   Run queues with repository version R4 available\n07:02   Job inspect starts while yard holds E7\n07:05   Repository changes to R5 and yard changes to E8\n07:07   Both changes have propagated\n07:10   Job deliver starts\n\nBoth jobs reference secrets.PUBLISH_KEY directly.",
    options: [
      {label: "E7 followed by E8", feedback: "The environment definition wins in both jobs. Each referencing job reads that environment’s value when it starts."},
      {label: "E7 followed by E7", feedback: "These jobs share a run, but their environment reads happen at distinct job starts."},
      {label: "R4 followed by R4", feedback: "R4 is the repository snapshot. The environment also defines the name and takes precedence in both jobs."},
      {label: "R4 followed by R5", feedback: "The repository does not win this collision, and it would have only one queue-time snapshot in this run."}
    ],
    correct: [0],
    rule: "Resolve the most specific applicable GitHub secret scope, then use that scope’s read time for each job.",
    source: {
      label: "When GitHub Actions reads secrets",
      url: "https://docs.github.com/en/actions/reference/security/secrets"
    },
    tip: {
      concept: "Two jobs using the same environment",
      advice: "Mark the scope that defines each effective secret before following the timeline.",
      prompt: "A repository secret is R4 when a GitHub run queues and R5 before the second job starts. Only the first job references an environment secret of the same name. Which version does the second job resolve?",
      answer: "R4. Its environment no longer overrides the name, so it falls back to the repository snapshot captured when this run queued."
    }
  },
  {
    id: "xr-a01-1",
    original: "a01",
    topic: "3.4",
    skill: "Compare two ways to skip a check",
    level: "core",
    kind: "single",
    prompt: "Two GitHub repositories require a check named `lint`. A pull request changes only documentation in each repository. Which check can still satisfy that requirement without running the lint commands?",
    exhibit: "Oak    Workflow excludes docs via paths-ignore.\nPine   Workflow starts. The lint job’s if condition is false.\n\nEach repository has one check producer named lint.\nAll other requirements are satisfied.",
    options: [
      {label: "Oak only, because the path rule explicitly skipped the workflow.", feedback: "A workflow skipped at the event filter produces no completed lint result. The required check remains pending."},
      {label: "Pine only, because the started workflow skipped the lint job.", feedback: "A conditionally skipped job reports success for this purpose. Oak’s event filter prevented the workflow from reporting."},
      {label: "Both, because each repository intentionally skipped the commands.", feedback: "The point where execution stops matters. An event-level filter can leave a required check pending."},
      {label: "Neither, because the lint executable must start to report success.", feedback: "A job can report a successful skip without executing its commands."}
    ],
    correct: [1],
    rule: "A workflow excluded by event filters can leave required checks pending. A job skipped by its own conditional reports success.",
    source: {
      url: "https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/troubleshooting-required-status-checks",
      label: "GitHub required status checks"
    },
    tip: {
      concept: "Two kinds of skipped checks",
      advice: "Find the boundary where GitHub decided to skip the work.",
      prompt: "A required job used to skip documentation changes through a job condition. Now the workflow trigger excludes those paths. What happens to the required check on a documentation-only PR?",
      answer: "It can remain pending. The workflow never starts, so the conditional job has no opportunity to report."
    }
  },
  {
    id: "xr-a01-2",
    original: "a01",
    topic: "3.4",
    skill: "Audit a required check across mixed diffs",
    level: "challenge",
    kind: "multiple",
    prompt: "GitHub requires the workflow’s only check on both `stable` and `main`. With no other restrictions, which two new pull requests will have no run from this workflow to report that check?",
    exhibit: "on:\n  pull_request:\n    branches: [stable]\n    paths-ignore:\n      - 'notes/**'\n      - 'samples/**'\n\nEach pull request is just opened. Each complete diff is listed.",
    options: [
      {label: "Into stable, changing `notes/start.md` and `src/io.js`", feedback: "The target branch matches and `src/io.js` is outside the ignored paths. One such file qualifies the change."},
      {label: "Into stable, changing `notes/start.md` and `samples/a.js`", feedback: "Every changed path is ignored, even though the files match different ignore patterns."},
      {label: "Into stable, changing `src/io.js` and `tests/io.js`", feedback: "Neither path is ignored. The stable base branch also satisfies the branch filter."},
      {label: "Into main, changing `src/io.js` and `tests/io.js`", feedback: "The target branch fails the workflow’s branch filter regardless of which files changed."},
      {label: "Into stable, changing `samples/a.js` and `tools/run.sh`", feedback: "The second file sits outside the ignored folders. The base branch matches, so this mixed diff can trigger the workflow."}
    ],
    correct: [1,3],
    rule: "An accepted pull request target and at least one path outside `paths-ignore` must coincide for this workflow to report its check.",
    source: {
      label: "Workflow path filters and pending checks",
      url: "https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax"
    },
    tip: {
      concept: "A mixed diff on protected branches",
      advice: "Evaluate the target branch first, then test the whole diff against the path exclusions.",
      prompt: "A GitHub workflow accepts PRs into main but uses `paths-ignore: ['samples/**']`. A PR into main changes only `samples/a.js`. What blocks the required check?",
      answer: "The path exclusion still covers the entire diff. Including main fixes only the branch condition."
    }
  },
  {
    id: "xr-a02-1",
    original: "a02",
    topic: "1.1",
    skill: "Apply GitHub project automation to later edits",
    level: "core",
    kind: "multiple",
    prompt: "A GitHub project enables the auto-add workflow below at noon. No listed item is already in the project. Which two events will add an item?",
    exhibit: "Repository     orchard/shop\nFilter         is:issue is:open label:returns\nNo other auto-add workflows are active.\nEach event occurs after noon.",
    options: [
      {label: "An older open shop issue gains the returns label.", feedback: "The label change is an update. The issue now satisfies every filter in the configured repository."},
      {label: "A new open shop pull request has the returns label.", feedback: "The workflow accepts issues. A pull request fails the item-type condition."},
      {label: "A new open orchard/store issue has the returns label.", feedback: "The filter belongs to the shop repository. A match in a different repository needs its own coverage."},
      {label: "A new open shop issue is created with the returns label.", feedback: "The creation event supplies an open issue with the required label in the right repository."},
      {label: "A matching shop issue closes while retaining its label.", feedback: "The updated issue is closed. It no longer meets the open-state requirement."}
    ],
    correct: [0,3],
    rule: "An auto-add workflow acts on matching creation and update events in its selected repository. Check the values after the event.",
    source: {
      label: "Adding project items automatically",
      url: "https://docs.github.com/en/issues/planning-and-tracking-with-projects/automating-your-project/adding-items-automatically"
    },
    tip: {
      concept: "Matching the updated item",
      advice: "Apply the project filter to the item as it looks immediately after each event.",
      prompt: "An issue already matched when GitHub Projects auto-add began at noon. No updates followed. How can the team include the issue today without editing it?",
      answer: "Add the existing issue to the project manually. Enabling the workflow alone did not import older matches."
    }
  },
  {
    id: "xr-a02-2",
    original: "a02",
    topic: "1.1",
    skill: "Extend project coverage to another repository",
    level: "challenge",
    kind: "single",
    prompt: "One GitHub project tracks defects from two repositories. The current workflow correctly covers future changes in `rail/map`. How should the maintainer close both gaps while leaving issues untouched?",
    exhibit: "Plan  GitHub Team, one of five auto-add workflows in use\n\nExisting auto-add workflow\n  Repository  rail/map\n  Filter      is:issue is:open label:defect\n\nGap 1  Unchanged matches in both repositories are absent.\nGap 2  Future matches in rail/tickets must enter the project.",
    options: [
      {label: "Retarget the current workflow to rail/tickets and add the old items.", feedback: "That repairs the historical gap but drops ongoing automatic coverage of rail/map."},
      {label: "Keep the current workflow and add a filtered project view for tickets.", feedback: "A view organizes items already in the project. It cannot register another repository’s auto-add events or import missing items."},
      {label: "Add a second auto-add workflow and import the older matches from both.", feedback: "One workflow per repository preserves ongoing coverage. Importing the older items covers matches that might never change."},
      {label: "Create auto-add workflows for both and wait for a scheduled backfill.", feedback: "Separate workflows cover later matching events. Enabling them does not schedule an import of unchanged matches."}
    ],
    correct: [2],
    rule: "Treat event-driven enrollment and historical coverage as separate tasks when adding repositories to a GitHub project.",
    source: {
      label: "Adding project items automatically",
      url: "https://docs.github.com/en/issues/planning-and-tracking-with-projects/automating-your-project/adding-items-automatically"
    },
    tip: {
      concept: "Project enrollment across repositories",
      advice: "Check repository coverage separately from the backlog already matching the filter.",
      prompt: "A project activates auto-add for a second repository. An older matching issue there is edited before the manual import. What can this update do?",
      answer: "If the edited issue still matches, the update can add it. Check existing project membership before completing the import."
    }
  },
  {
    id: "xr-a05-1",
    original: "a05",
    topic: "3.4",
    skill: "Check a protected template",
    level: "core",
    kind: "single",
    prompt: "Two Azure pipelines already have permission to use `station-prod`. The platform owner adds a Required template check. What explains why only one pipeline now satisfies the check?",
    exhibit: "Check on station-prod\n  Repository   Platform/Controls\n  Ref          refs/tags/v3\n  Template     /base.yml\n\nEach pipeline maps this repo and ref to the alias controls.\nEast  extends /base.yml@controls\nWest  copies the same stages into its own YAML",
    options: [
      {label: "East is allowed because a repository alias itself adopts the template.", feedback: "Both pipelines declare the alias. That makes the repository addressable but does not establish a template relationship."},
      {label: "East extends the required file, while West only reproduces the stages.", feedback: "The resource check tests whether the pipeline extends the specified template. Identical stage definitions do not satisfy that check."},
      {label: "West needs a second pipeline grant after the check was added.", feedback: "Pipeline authorization and the template check are separate requirements. Repeating the grant would not change the YAML structure."},
      {label: "West needs to match East’s pipeline name and repository alias.", feedback: "Renaming a pipeline or its local alias cannot give it the missing relationship to the approved file."}
    ],
    correct: [1],
    rule: "Resource permissions authorize a potential consumer. The Required template check also examines how that pipeline is defined.",
    source: {
      label: "Required template checks",
      url: "https://learn.microsoft.com/en-us/azure/devops/pipelines/process/approvals?view=azure-devops"
    },
    tip: {
      concept: "Permission and template checks",
      advice: "Compare the pipeline’s declared template relationship with the protected connection’s policy.",
      prompt: "A pipeline called West now extends its required template. The service connection owner has revoked West’s permission. What still prevents deployment?",
      answer: "West no longer has permission to consume the service connection. Satisfying the template check cannot supply the missing authorization."
    }
  },
  {
    id: "xr-a05-2",
    original: "a05",
    topic: "3.4",
    skill: "Match the governed template path and ref",
    level: "challenge",
    kind: "multiple",
    prompt: "An Azure Pipelines owner must keep the Required template check unchanged. The two target templates are compatible. Which two edits align the YAML with the required template identity?",
    exhibit: "Required   Platform/Policy, refs/tags/v6, /guard/deploy.yml\n\nresources:\n  repositories:\n  - repository: gate\n    type: git\n    name: Platform/Policy\n    ref: refs/tags/v5\nextends:\n  template: /legacy/deploy.yml@gate\n\nThe connection already permits this pipeline.",
    options: [
      {label: "Set the repository resource `ref` to `refs/tags/v6`.", feedback: "The pipeline currently selects v5. The check identifies the approved template at v6."},
      {label: "Replace the service connection permission with a manual approval.", feedback: "An additional human decision would not correct the template reference. The existing permission is already sufficient."},
      {label: "Set the extended template to `/guard/deploy.yml@gate`.", feedback: "The repository is correct, but the path must also identify the governed template."},
      {label: "Rename the `gate` alias everywhere to `Policy`.", feedback: "The local alias already points to Platform/Policy. Renaming it does not change the selected file or ref."},
      {label: "Change the pipeline’s CI branches to include `refs/tags/v6`.", feedback: "CI filters control which events start the pipeline. They do not select a version for the template repository."}
    ],
    correct: [0,2],
    rule: "Compare repository identity, version ref and template path together. An alias only names the repository inside this YAML.",
    source: {
      label: "Required template checks",
      url: "https://learn.microsoft.com/en-us/azure/devops/pipelines/process/approvals?view=azure-devops"
    },
    tip: {
      concept: "Tracking a governed template revision",
      advice: "Resolve the repository alias before comparing the selected version and file with the resource check.",
      prompt: "An Azure pipeline renames its template repo alias and updates every reference to that alias. The repository, ref and file path stay the same. What changes in the selected template?",
      answer: "Nothing. Updating the alias consistently leaves the resolved repository, ref and path intact."
    }
  },
  {
    id: "xr-a07-1",
    original: "a07",
    topic: "3.2",
    skill: "Choose the check completion mode",
    level: "core",
    kind: "single",
    prompt: "An Azure Function reads `Build.Reason` and returns a final verdict in under a second. It cannot send a later callback. Which setting consumes the verdict once and makes a denial final?",
    exhibit: "Only this check protects the resource.\nThe request reason cannot change during a run.",
    options: [
      {label: "`Callback` with a zero-minute interval", feedback: "This waits for a separate final message. The function only returns a decision in its HTTP response."},
      {label: "`ApiResponse` with a five-minute interval", feedback: "The response can be read, but a negative decision can be evaluated again. The fixed request reason calls for one final result."},
      {label: "`Callback` with a five-minute interval", feedback: "A retry interval cannot give the endpoint a callback capability. Callback mode is designed for a separate final decision."},
      {label: "`ApiResponse` with a zero-minute interval", feedback: "The HTTP response carries the verdict. Zero makes the decision final without polling an unchanging input."}
    ],
    correct: [3],
    rule: "Use `ApiResponse` for a quick decision contained in the response. A zero interval makes that decision final.",
    source: {
      url: "https://learn.microsoft.com/en-us/azure/devops/pipelines/process/invoke-checks?view=azure-devops",
      label: "Azure Pipelines function check modes"
    },
    tip: {
      concept: "A verdict in the first response",
      advice: "Decide whether the endpoint’s first response contains a verdict or only acknowledges receipt.",
      prompt: "An Azure Function check now returns a receipt immediately and delivers its verdict only after an audit. Which completion event fits?",
      answer: "Use `Callback` for the later verdict. Keep the reevaluation interval at zero for a single definitive decision."
    }
  },
  {
    id: "xr-a07-2",
    original: "a07",
    topic: "3.2",
    skill: "Handle a pending external decision",
    level: "challenge",
    kind: "single",
    prompt: "An Azure Pipelines function check acknowledges receipt immediately. How should the function handle a pending permit so the same check can still accept a later approval?",
    exhibit: "Completion event          Callback\nTime between evaluations  0 minutes\nTimeout                   30 minutes\n\n09:00  Permit requested\n09:02  Status pending\n09:14  Status approved",
    options: [
      {label: "Have the function recheck the permit and send the final callback at 09:14.", feedback: "The function can schedule its own follow-up and return a final decision once the external permit is settled, within the timeout."},
      {label: "Send a negative callback at 09:02 and replace it with a positive one at 09:14.", feedback: "The negative callback is final. A later change to the external record cannot replace that decision on the same check."},
      {label: "Leave the function idle and rely on Azure Pipelines to poll every few minutes.", feedback: "Callback mode with a zero interval does not arrange polling of the external permit by Azure Pipelines."},
      {label: "Treat the initial acknowledgment as a pass and confirm the permit afterward.", feedback: "The deployment could proceed before the required permit. A receipt only confirms that processing has begun."}
    ],
    correct: [0],
    rule: "Keep a pending external request distinct from a final rejection. The asynchronous checker owns the follow-up and returns its verdict before timeout.",
    source: {
      label: "Asynchronous Azure Function checks",
      url: "https://learn.microsoft.com/en-us/azure/devops/pipelines/process/invoke-checks?view=azure-devops"
    },
    tip: {
      concept: "A pending permit and a final denial",
      advice: "Identify which system revisits the permit while Azure Pipelines waits for the callback.",
      prompt: "An Azure Pipelines function check uses Callback mode and a permit service reports a permanent denial. What should the checker send when it knows the decision cannot change?",
      answer: "Send the final negative callback. The protected stage cannot proceed on that result."
    }
  },
  {
    id: "xr-a09-1",
    original: "a09",
    topic: "1.2",
    skill: "Find links that satisfy a target filter",
    level: "core",
    kind: "multiple",
    prompt: "An Azure Boards direct-links query returns only stories without matching links. Which two stories appear?",
    exhibit: "Top level   User Story\nLink        Tested By\nTarget      Test Case with Priority = 1\n\nStory    All Tested By targets\nS1       Case 41, priority 1\nS2       Case 42, priority 2\nS3       Case 43, priority 2 and case 44, priority 1\nS4       None, but one Related link to a priority 1 test case\nS5       Case 45, priority 1 and case 46, priority 1",
    options: [
      {label: "Story S1", feedback: "Its Tested By link reaches a priority 1 case. That is a matching link, so S1 is excluded."},
      {label: "Story S2", feedback: "A Tested By link exists, but its only target fails the priority condition. No matching link remains."},
      {label: "Story S3", feedback: "One qualifying target is sufficient to exclude the story, even when a second target does not qualify."},
      {label: "Story S4", feedback: "Related is a different relationship. Its target’s priority cannot substitute for the required Tested By link."},
      {label: "Story S5", feedback: "Its priority 1 Tested By target matches. A single qualifying relationship is enough to exclude S5."}
    ],
    correct: [1,3],
    rule: "In a missing-links query, a link must match both the relationship and the linked item criteria to remove a top-level result.",
    source: {
      label: "Azure Boards direct-links queries",
      url: "https://learn.microsoft.com/en-us/azure/devops/boards/queries/using-queries?view=azure-devops"
    },
    tip: {
      concept: "A link to the wrong test case",
      advice: "Follow each permitted relationship and apply the linked item filter before counting matches.",
      prompt: "A gap query excludes stories tested by priority 1 cases. S2 has a Tested By link to a priority 2 case. S4 has only a Related link. If every priority now counts, which story leaves the report?",
      answer: "S2 disappears because its priority 2 target now qualifies. S4 still lacks a Tested By relationship."
    }
  },
  {
    id: "xr-a09-2",
    original: "a09",
    topic: "1.2",
    skill: "Preserve top-level results in a linked report",
    level: "challenge",
    kind: "single",
    prompt: "An Azure Boards report must list all active stories, including those without a QA test. Under each story, only linked test cases owned by QA should appear. Which direct-links setting fits?",
    exhibit: "Top-level filter   Active user stories\nRelationship       Tested By\nLinked filter      Test Case assigned to a QA team member\n\nThe three filters are already correct.",
    options: [
      {label: "Return only stories that have a matching link.", feedback: "This hides active stories with no matching QA case. The lead needs those stories visible too."},
      {label: "Return only stories that have no matching links.", feedback: "This is a gap report. It omits every active story that does have a matching case."},
      {label: "Return all top-level items with the existing linked filter.", feedback: "All qualifying stories remain visible. The second tier still includes only cases matching the relationship and target filter."},
      {label: "Return only stories with a link after removing the QA filter.", feedback: "This still removes stories without test links and now includes cases owned outside QA."}
    ],
    correct: [2],
    rule: "Choose the top-level return mode independently of the linked item filter. Returning every top-level row can still limit which linked items appear.",
    source: {
      label: "Azure Boards direct-links queries",
      url: "https://learn.microsoft.com/en-us/azure/devops/boards/queries/using-queries?view=azure-devops"
    },
    tip: {
      concept: "Keeping every story visible",
      advice: "Check which rows survive at the top level and which appear only as matching links.",
      prompt: "An Azure Boards direct-links query shows every active story and only matching QA cases. To keep just stories without those cases, which setting changes?",
      answer: "Switch to only returning items without matching links. The existing relationship and linked QA filter still define what counts."
    }
  },
  {
    id: "xr-a21-1",
    original: "a21",
    topic: "1.3",
    skill: "Diagnose a Teams post after a staff change",
    level: "core",
    kind: "single",
    prompt: "A GitHub release webhook reaches a Teams Workflows flow. The run starts, but its channel action fails after a staff change. What should the remaining owner repair first?",
    exhibit: "Flow ownership      One active co-owner remains\nIncoming request    Received, run created\nTeams action        Authentication failed\nConnection owner    Former employee whose account is disabled",
    options: [
      {label: "Replace the GitHub release event with a push event.", feedback: "The existing event already reached the flow. Another event type cannot renew the failing Teams connection."},
      {label: "Assign the remaining flow owner as a GitHub maintainer.", feedback: "GitHub repository rights do not authenticate the Teams posting action."},
      {label: "Generate a new inbound webhook URL for the workflow.", feedback: "The run history confirms that the inbound request reached the flow. The failure occurs on an outbound action."},
      {label: "Point the Teams posting action at a connection owned by an authorized active account.", feedback: "A co-owner can edit the flow but cannot change another owner’s credentials. Select a working connection and test delivery."}
    ],
    correct: [3],
    rule: "Check both flow ownership and the credentials used by individual actions when someone leaves a team.",
    source: {
      url: "https://learn.microsoft.com/en-us/power-automate/create-team-flows",
      label: "Power Automate shared flows and connections"
    },
    tip: {
      concept: "A staffed flow with a failed action",
      advice: "Locate the failed action in run history before replacing a working webhook.",
      prompt: "A Teams flow owner replaces an expired posting connection. The next GitHub release creates a run. Which evidence confirms the notification path has actually recovered?",
      answer: "Confirm that the posting action succeeded and the expected release message reached the intended channel."
    }
  },
  {
    id: "xr-a21-2",
    original: "a21",
    topic: "1.3",
    skill: "Audit ownership for multiple Teams workflows",
    level: "challenge",
    kind: "multiple",
    prompt: "Alex leaves on Friday. All Teams notification flows use connections owned by retained accounts. Which two actions resolve every remaining ownership gap without creating duplicate flows?",
    exhibit: "Flow          Current owners      Destination channel owners\nBuild status  Alex                Lee, Ana\nRelease note  Alex, Ana           Lee\nRollback      Alex                Lee, Ana\n\nLee and Ana remain on the team and may manage these flows.",
    options: [
      {label: "Add Lee as a co-owner of the Build status flow.", feedback: "Build status has no owner other than Alex. Lee’s channel role alone does not provide ownership of the flow."},
      {label: "Add Ana as a co-owner of the Rollback flow.", feedback: "Rollback would otherwise lose its only owner. Giving Ana a role on that exact flow preserves active ownership."},
      {label: "Add Ana as a channel owner for Release note.", feedback: "Ana already co-owns the Release note flow. The channel role would not fix either single-owner flow."},
      {label: "Add Lee as a co-owner of the Release note flow.", feedback: "Release note already has a retained flow owner. An extra owner there would leave the other two gaps."},
      {label: "Grant Lee administrator access to the source repository.", feedback: "Source repository administration does not supply flow ownership for Build status or Rollback."}
    ],
    correct: [0,1],
    rule: "Audit ownership for each workflow independently. A colleague can own a channel or a neighboring flow while having no control over this flow.",
    source: {
      label: "Teams Workflows ownership",
      url: "https://learn.microsoft.com/en-us/microsoftteams/m365-custom-connectors"
    },
    tip: {
      concept: "One channel with several flows",
      advice: "Cross out the departing account and find every flow without a remaining owner.",
      prompt: "Lee alone owns Build status. Ana alone owns Release note and Rollback. Both are channel owners. Which Teams flows lose their active owner when Ana leaves?",
      answer: "Release note and Rollback. Lee’s ownership covers Build status only."
    }
  },
  {
    id: "xr-a25-1",
    original: "a25",
    topic: "3.4",
    skill: "Diagnose a missing label-triggered run",
    level: "core",
    kind: "single",
    prompt: "An issue gains the `ready` label. A maintainer applying the label starts a GitHub Actions workflow, while a repository workflow applying it starts no second run. What explains the difference?",
    exhibit: "Automation credential    Repository GITHUB_TOKEN\nIssue update             Success, label visible\n\nListener on the default branch\non:\n  issues:\n    types: [labeled]",
    options: [
      {label: "GitHub sends the labeled activity only for pull requests.", feedback: "Issue labeling is a supported trigger. The maintainer’s successful manual change confirms the listener is configured."},
      {label: "The built-in token’s labeling event does not start that listener.", feedback: "This side effect of `GITHUB_TOKEN` is suppressed for new workflow runs. The label can still be saved."},
      {label: "The listener must run on the branch that created the issue.", feedback: "GitHub issues are repository items. The listener already exists on the default branch."},
      {label: "The updating job needs Actions write permission to apply the label.", feedback: "The visible change proves the write succeeded. More authority to edit the issue does not change event suppression."}
    ],
    correct: [1],
    rule: "A workflow can add an issue label with `GITHUB_TOKEN` while GitHub suppresses a new workflow run from that labeling event.",
    source: {
      label: "Triggers from a GitHub Actions workflow",
      url: "https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow"
    },
    tip: {
      concept: "A successful change with no second run",
      advice: "Separate whether the write succeeded from whether GitHub starts another workflow.",
      prompt: "A GitHub workflow now fails with a permission error before adding an issue label. Which step should you investigate before examining listener behavior?",
      answer: "Check the updating job’s effective issue permissions. A failed write produces no label change for the listener to observe."
    }
  },
  {
    id: "xr-a25-2",
    original: "a25",
    topic: "3.4",
    skill: "Select an explicit GitHub workflow handoff",
    level: "challenge",
    kind: "multiple",
    prompt: "A GitHub Actions workflow uses only `GITHUB_TOKEN` in its own repository. Which two operations can start a new workflow run under that token?",
    exhibit: "Each proposed operation is authorized and succeeds.\nMatching listeners are present on the default branch.\nNo additional apps or personal credentials are available.",
    options: [
      {label: "Create an issue comment for an `issue_comment` listener.", feedback: "The comment can be persisted without starting a new workflow from that bot-generated event."},
      {label: "Send a `repository_dispatch` event to the repository.", feedback: "A repository dispatch is an explicit exception. A matching workflow can run from that request."},
      {label: "Publish a Git tag for a matching `push` listener.", feedback: "A tag push is still a push made with the repository token. A matching pattern cannot remove event suppression."},
      {label: "Request a `workflow_dispatch` run for a named workflow.", feedback: "An explicit workflow dispatch can create a run from the built-in token when permission and workflow configuration allow it."},
      {label: "Add an issue label for an `issues` listener.", feedback: "The token can update the issue, but its labeling event does not launch a new workflow."}
    ],
    correct: [1,3],
    rule: "Use an explicit dispatch event when automation needs a second run. Confirm the receiving trigger and the sender’s required permission.",
    source: {
      label: "Triggers from a GitHub Actions workflow",
      url: "https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow"
    },
    tip: {
      concept: "Explicit dispatch and write events",
      advice: "Identify which handoffs directly request a workflow run.",
      prompt: "A tag pushed by `GITHUB_TOKEN` matches the downstream tag pattern. What can the team request explicitly to start a second workflow without relying on the push event?",
      answer: "Use a configured `workflow_dispatch` or `repository_dispatch` event. Matching the tag filter alone does not request the second run."
    }
  },
  {
    id: "xr-a27-1",
    original: "a27",
    topic: "5.1",
    skill: "Count failure notifications",
    level: "core",
    kind: "single",
    prompt: "GitHub Actions receives the following completed runs. The alert workflow is present on the default branch. How many times does its `notify` job run?",
    exhibit: "on:\n  workflow_run:\n    workflows: [Catalog, Checkout]\n    types: [completed]\n\njobs:\n  notify:\n    if: github.event.workflow_run.conclusion == 'failure'\n    # runner and posting steps omitted\n\n10:00  Catalog   failure\n10:05  Search    failure\n10:10  Checkout  cancelled\n10:20  Catalog   failure",
    options: [
      {label: "Twice, once for each failed Catalog run.", feedback: "Either listed workflow can trigger the listener. Both Catalog failures qualify independently, while Search is unlisted and Checkout was cancelled."},
      {label: "Once, after Catalog and Checkout have both finished.", feedback: "The workflow list accepts either listed name. It does not collect a pair of finished runs into one combined verdict."},
      {label: "Three times, once for every failed workflow.", feedback: "Search failed but is absent from the trigger’s workflow list. Its completion cannot start this listener."},
      {label: "Three times, once for each completion by a listed workflow.", feedback: "Checkout’s cancellation can start the listener, but its conclusion does not satisfy the notification job."}
    ],
    correct: [0],
    rule: "A `workflow_run` list matches any named upstream workflow. The job’s conclusion test decides which of those events sends a message.",
    source: {
      label: "GitHub workflow_run conclusions",
      url: "https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#workflow_run"
    },
    tip: {
      concept: "Workflow starts and notification jobs",
      advice: "Count matching completion events before applying the posting job’s condition.",
      prompt: "An alert workflow listens for Checkout completions and its job posts only for failures. A retry succeeds. How many listener runs and posting jobs does that add?",
      answer: "One additional listener run and zero notification jobs. The completion matches, but the success conclusion fails the job condition."
    }
  },
  {
    id: "xr-a27-2",
    original: "a27",
    topic: "5.1",
    skill: "Restrict a notification by branch and outcome",
    level: "challenge",
    kind: "multiple",
    prompt: "The team wants a success notice only after a `Package` run on `delivery` completes successfully. The listener must never start for `Package` runs on other branches. Which two edits satisfy both requirements?",
    exhibit: "# Listener is on the default branch\non:\n  workflow_run:\n    workflows: [Package]\n    types: [completed]\n\njobs:\n  announce:\n    # No condition yet\n    runs-on: ubuntu-latest\n    # posting steps omitted",
    options: [
      {label: "Set `types: [success]` under `workflow_run`.", feedback: "Success is a conclusion. The relevant event activity remains `completed`."},
      {label: "Check `github.event.workflow_run.status == 'completed'` on `announce`.", feedback: "A finished run can be unsuccessful. This check accepts all the outcomes the listener already receives."},
      {label: "Add `branches: [delivery]` under `workflow_run`.", feedback: "The event filter checks which branch the upstream workflow ran on. Other branches do not start the listener."},
      {label: "Test `github.event.workflow_run.conclusion == 'success'` on `announce`.", feedback: "Keep the completed event and require the specific upstream result before posting."},
      {label: "Add a branch condition only to the `announce` job.", feedback: "A job-level condition could silence the post, but the listener itself would still start for other branches."}
    ],
    correct: [2,3],
    rule: "Filter the triggering workflow’s branch at the event and the completed run’s result at the notification job.",
    source: {
      label: "GitHub workflow_run conclusions",
      url: "https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#workflow_run"
    },
    tip: {
      concept: "Branch scope and completion outcome",
      advice: "Decide which restriction prevents a run and which restriction only skips a job.",
      prompt: "A GitHub listener watches completed `Package` runs on delivery and announces successes only. What happens when such a run finishes with a cancelled conclusion?",
      answer: "It starts for the completion on delivery. The success-only announcement job stays skipped."
    }
  },
  {
    id: "xr-a28-1",
    original: "a28",
    topic: "2.1",
    skill: "Audit policy bypass during ordinary pushes",
    level: "core",
    kind: "single",
    prompt: "An Azure Repos user can contribute to a protected branch. The auditor expects a separate override prompt on every update. Which behavior should the auditor expect from the effective permissions below?",
    exhibit: "Contribute                              Allow\nBypass policies when pushing            Allow\nBypass policies when completing PRs      Deny\nForce push                              Deny\n\nThe proposed direct update is a fast-forward.",
    options: [
      {label: "The user must first select the PR completion override.", feedback: "That option is part of PR completion. A direct push has no PR completion dialog."},
      {label: "The update is blocked because Force push is denied.", feedback: "A fast-forward does not rewrite published history. Denying Force push does not remove a separate policy bypass."},
      {label: "The direct update can bypass policy without an override prompt.", feedback: "The effective push bypass applies automatically. The reviewer should remove that grant if every exception needs an explicit PR decision."},
      {label: "The direct update waits for the required PR reviewers.", feedback: "The push bypass permits the direct update independently of the reviewer requirement on normal pull requests."}
    ],
    correct: [2],
    rule: "Review the effective push bypass separately from PR completion and history rewrite rights. A direct push bypass has no manual opt-in.",
    source: {
      label: "Git branch bypass permissions",
      url: "https://learn.microsoft.com/en-us/azure/devops/repos/git/branch-permissions?view=azure-devops"
    },
    tip: {
      concept: "Automatic policy bypass",
      advice: "Identify whether the proposed update is an ordinary push, a history rewrite or a PR completion.",
      prompt: "A contributor lacks both bypass permissions on a protected Azure Repos branch. How can that user deliver a change that satisfies all policies?",
      answer: "Submit the change through a normal PR. Complete it once the required reviews and checks pass."
    }
  },
  {
    id: "xr-a28-2",
    original: "a28",
    topic: "2.1",
    skill: "Review PR override authority",
    level: "challenge",
    kind: "multiple",
    prompt: "Which two statements describe the release manager’s authority on this Azure Repos branch?",
    exhibit: "Contribute                               Allow\nBypass policies when completing PRs       Allow\nBypass policies when pushing              Deny\nForce push                               Deny\nEdit policies                            Deny\n\nA PR has one missing required review.\nAll ordinary PR creation and completion permissions are present.",
    options: [
      {label: "The manager can rewrite the protected branch’s history from Git.", feedback: "The PR exception does not grant Force push. That distinct permission is denied."},
      {label: "The manager can explicitly override the review policy when completing this PR.", feedback: "The completion bypass allows an intentional exception through the PR completion flow."},
      {label: "The manager can permanently lower the minimum reviewer count.", feedback: "Changing the policy itself requires policy administration rights. The manager lacks that authority."},
      {label: "The manager can wait for the review and complete normally.", feedback: "The override is optional. Satisfying the review policy still allows normal completion."},
      {label: "The manager can use the completion grant for an ordinary direct push.", feedback: "The completion and direct-push bypasses are independent. The manager’s push bypass is denied."}
    ],
    correct: [1,3],
    rule: "An exception during PR completion is an explicit choice. It does not grant policy editing, history rewriting or a direct-push bypass.",
    source: {
      label: "Git branch bypass permissions",
      url: "https://learn.microsoft.com/en-us/azure/devops/repos/git/branch-permissions?view=azure-devops"
    },
    tip: {
      concept: "An optional PR exception",
      advice: "Match each proposed administrative operation to its own branch permission.",
      prompt: "A manager loses PR completion bypass while a required review is outstanding. What must happen before that person can complete the pull request normally?",
      answer: "The required review must be supplied along with every other applicable policy. The manager can no longer opt into a completion exception."
    }
  },
  {
    id: "xr-a29-1",
    original: "a29",
    topic: "3.3",
    skill: "Find jobs covered by a runner group allowlist",
    level: "core",
    kind: "single",
    prompt: "A GitHub Enterprise Cloud larger runner group is limited to the single selected workflow below. Repository access, availability and runner labels all match. Which job can use the group?",
    exhibit: "Selected workflow\nacme/build/.github/workflows/release.yml@main\n\nJob      Defined directly in\npack     release.yml@main\nsign     reusable file sign.yml@v5 called by release.yml\ntrace    release.yml@preview\n\nAll files are in acme/build/.github/workflows/.",
    options: [
      {label: "Only `pack`", feedback: "It is defined directly in the selected file on the selected branch. The called workflow and the preview branch are outside that entry."},
      {label: "Both `pack` and `sign`", feedback: "The called file defines the signing job. Calling it from the approved workflow does not transfer workflow access."},
      {label: "Both `pack` and `trace`", feedback: "The file path matches in both branches, but the selected workflow is pinned to main."},
      {label: "All three jobs", feedback: "Repository access and matching runner labels are necessary here. They cannot broaden the selected workflow list."}
    ],
    correct: [0],
    rule: "Runner groups restricted to selected workflows inspect the file and ref that directly define a job.",
    source: {
      label: "Workflow access to larger runners",
      url: "https://docs.github.com/en/enterprise-cloud@latest/actions/how-tos/manage-runners/larger-runners/control-access"
    },
    tip: {
      concept: "Jobs defined in a selected workflow",
      advice: "Write the defining workflow and ref beside each job requesting the runner.",
      prompt: "An approved caller uses `sign.yml@v5` for signing. The group now permits that reusable file too. Which job becomes eligible without adding any preview branch permissions?",
      answer: "The signing job becomes eligible. The trace job remains on a different branch of the top-level workflow."
    }
  },
  {
    id: "xr-a29-2",
    original: "a29",
    topic: "3.3",
    skill: "Audit pinned reusable workflow permissions",
    level: "challenge",
    kind: "multiple",
    prompt: "An organization restricts a larger runner group to audited reusable workflow revisions. The two permitted revisions below contain the only jobs that should be eligible. Which two entries match that scope exactly?",
    exhibit: "GitHub Enterprise Cloud\nRepository access already covers both repositories.\nWorkflow directory in each repo is .github/workflows/.\n\nCaller         acme/site, deploy.yml on main\nAudited jobs   acme/lib, scan.yml at tag scan-7\n               acme/lib, pack.yml at the full commit ID below\n\n6bd90a183be7c285d25ac03d31eb28be537d218d",
    options: [
      {label: "`acme/lib/.github/workflows/scan.yml@scan-7`", feedback: "The reusable file is in the approved repository and the tag identifies the audited scan revision."},
      {label: "`acme/site/.github/workflows/deploy.yml@main`", feedback: "This selects the caller. It contains neither job that requests the restricted runners."},
      {label: "`acme/lib/.github/workflows/pack.yml@6bd90a1`", feedback: "An abbreviated commit ID is insufficient for a full-SHA runner group entry."},
      {label: "`acme/lib/.github/workflows/scan.yml@main`", feedback: "This points at the moving main branch instead of the audited scan tag."},
      {label: "`acme/lib/.github/workflows/pack.yml@6bd90a183be7c285d25ac03d31eb28be537d218d`", feedback: "The full commit ID pins the reusable file that defines the packaging job."}
    ],
    correct: [0,4],
    rule: "For selected reusable workflows, use the complete owner, repository and file path with an approved branch, tag or full commit ID.",
    source: {
      label: "Workflow access to larger runners",
      url: "https://docs.github.com/en/enterprise-cloud@latest/actions/how-tos/manage-runners/larger-runners/control-access"
    },
    tip: {
      concept: "Pinning an audited workflow",
      advice: "Check the actual revision of each reusable file before granting the runner group access.",
      prompt: "A caller moves to another branch but invokes the same two reusable workflows at the same refs. Which runner group entries for jobs defined in those files need to change?",
      answer: "Neither entry needs to change. The defining reusable files and their refs are unchanged. Other repository policies still apply."
    }
  },
  {
    id: "xr-a33-1",
    original: "a33",
    topic: "2.2",
    skill: "Classify test harness exit codes",
    level: "core",
    kind: "single",
    prompt: "A team runs `git bisect run` to locate a rendering regression. The script accidentally returns the shell’s raw exit code when a required helper is missing. How will Git classify the current revision?",
    exhibit: "Known good and bad endpoints are established.\nThe helper fails to start on the first revision tested.\nThe script exits with status 127.\nNo rendering assertion was reached.\nThe same script exits with status 0 on the known-good revision.",
    options: [
      {label: "Good, because there was no failed assertion.", feedback: "Git sees the script status only. Good requires exit status zero in this search."},
      {label: "Skipped, because 127 usually indicates a missing command.", feedback: "A shell’s meaning for 127 does not override Git’s classification. The dedicated skip code is 125."},
      {label: "Aborted, because every shell error stops the search.", feedback: "Git checks a suspicious first status of 127 on a known-good revision. The successful control run rules out a matching failure."},
      {label: "Bad, even though the rendering test never ran.", feedback: "The known-good control exits successfully. Git treats 127 here as bad. Return 125 for a revision that cannot be tested."}
    ],
    correct: [3],
    rule: "For `git bisect run`, 0 marks good, 125 skips and other codes from 1 to 127 normally mark bad. Git can abort if an initial 126 or 127 repeats on a known-good revision.",
    source: {
      label: "Automated git bisect runs",
      url: "https://git-scm.com/docs/git-bisect"
    },
    tip: {
      concept: "A test that never reached its assertion",
      advice: "Translate process status into Git’s decision before accepting the search result.",
      prompt: "In a `git bisect run` search, every revision lacks a helper because the test machine is broken. Why might returning 130 be preferable to returning 125 repeatedly?",
      answer: "Status 130 aborts the search so the machine can be repaired. Repeated skips would consume revisions without producing useful evidence."
    }
  },
  {
    id: "xr-a33-2",
    original: "a33",
    topic: "2.2",
    skill: "Interpret an inconclusive bisection",
    level: "challenge",
    kind: "single",
    prompt: "A linear Git history contains one regression that persists once introduced. The team cannot test two neighboring revisions. Which set still contains every possible first bad commit, without extra candidates?",
    exhibit: "Oldest → newest\nA    test passed\nB    test passed\nC    skipped with 125\nD    skipped with 125\nE    regression reproduced\nF    regression reproduced",
    options: [
      {label: "Only E", feedback: "E is the earliest observed failure. An untested earlier candidate could already contain the regression."},
      {label: "C, D or E", feedback: "B is known good and E is known bad. Either skipped revision or E could mark the first change in behavior."},
      {label: "Only C or D", feedback: "Both skipped revisions could have been good. The first failing revision E must remain a candidate."},
      {label: "B, C, D or E", feedback: "The successful test on B rules it out as the first bad revision under the stated assumptions."}
    ],
    correct: [1],
    rule: "A skipped revision carries no pass or fail evidence. A contiguous gap next to the first observed failure can leave several candidates.",
    source: {
      label: "Automated git bisect runs",
      url: "https://git-scm.com/docs/git-bisect"
    },
    tip: {
      concept: "A gap in the bisection history",
      advice: "Bound the first failing revision between the last known pass and the earliest known failure.",
      prompt: "A linear history C → D → E contains a single persistent regression. D was skipped but now passes an independent test. E fails. Which first bad commit remains?",
      answer: "E alone. A passing D moves the lower boundary immediately before the verified failure."
    }
  },
  {
    id: "xr-a35-1",
    original: "a35",
    topic: "3.5",
    skill: "Compare label and application URLs",
    level: "core",
    kind: "single",
    prompt: "All Azure Container Apps revisions shown are healthy and active in multiple revision mode. Testers repeatedly open the `blue` label URL and always land on `menu--b`. How should the operator interpret that result?",
    exhibit: "Application URL weights\nmenu--a    75%\nmenu--b    25%\n\nRevision label\nblue       menu--b",
    options: [
      {label: "The application split must be broken because blue serves only one revision.", feedback: "A label URL deliberately selects its assigned revision. Its responses do not measure the app URL split."},
      {label: "The app split must be changed to 100% for the labeled revision.", feedback: "A label can address an active revision even when its ordinary app URL weight is zero."},
      {label: "The label is working. Measure the split using the application URL.", feedback: "Label requests go to menu--b directly. The percentage weights govern traffic sent through the ordinary application URL."},
      {label: "The label should be attached to both revisions to measure the split.", feedback: "A label can select one revision at a time. The ordinary app address is the place to observe the weighted split."}
    ],
    correct: [2],
    rule: "A Container Apps label URL targets one revision. Traffic weights apply to the application URL and can be evaluated there.",
    source: {
      label: "Container Apps revision labels",
      url: "https://learn.microsoft.com/en-us/azure/container-apps/revisions"
    },
    tip: {
      concept: "A direct URL and a weighted URL",
      advice: "Identify which hostname the testers used before interpreting the sample.",
      prompt: "A Container Apps team moves all app URL traffic to `menu--a` but keeps `menu--b` active with the blue label. Where do blue label requests go?",
      answer: "They still reach `menu--b`. A label URL does not require that revision to have a positive share on the ordinary app URL."
    }
  },
  {
    id: "xr-a35-2",
    original: "a35",
    topic: "3.5",
    skill: "Follow a label through a rollout",
    level: "challenge",
    kind: "multiple",
    prompt: "An Azure container app runs in multiple revision mode. A new revision is provisioning. Which two statements follow from the configuration while there are no other changes?",
    exhibit: "Application URL    latestRevision = true, weight 100\nCurrent ready      board--v4\nNew revision       board--v5, not ready yet\nQA label           review points to active board--v3\n\nNo one moves the label. All existing revisions stay active.",
    options: [
      {label: "The application URL remains on v4 while v5 is unready.", feedback: "The latest-revision rule waits for the new version to be ready before shifting ordinary traffic."},
      {label: "The review label starts alternating between v3 and v4.", feedback: "A label targets one assigned revision. It does not participate in the app’s latest-revision selection."},
      {label: "The application URL immediately sends all requests to v5.", feedback: "A provisioning revision must become ready before the latest-revision rule switches traffic to it."},
      {label: "The review label still reaches v3 when v5 becomes ready.", feedback: "The readiness change affects latest-revision routing. It does not reassign the separate review label."},
      {label: "The review URL stops working because v3 has zero ordinary weight.", feedback: "Active labeled revisions do not need a share of the app URL’s traffic to be reached through a label."}
    ],
    correct: [0,3],
    rule: "Readiness controls when a latest-revision rule changes its target. A named label remains on its assigned active revision until reassigned.",
    source: {
      label: "Container Apps revision labels",
      url: "https://learn.microsoft.com/en-us/azure/container-apps/revisions"
    },
    tip: {
      concept: "Readiness and a fixed preview link",
      advice: "Track the application rule and the label assignment as two separate routing decisions.",
      prompt: "A Container Apps team replaces its latest rule with a 100% weight on named revision v4 before v5 becomes ready. Which one serves the ordinary URL afterward?",
      answer: "The named v4 revision continues serving it. No latest-revision rule remains to move the allocation."
    }
  },
  {
    id: "xr-a36-1",
    original: "a36",
    topic: "3.6",
    skill: "Mix revision and label target types",
    level: "core",
    kind: "single",
    prompt: "The release operator wants 70% of Azure Container Apps traffic on an exact revision and 30% on a label. Which argument list targets those identifiers as specified?",
    exhibit: "az containerapp ingress traffic set -g rg-air -n gate …\n\nActive revision   gate--r14, required exact target\nActive revision   gate--r15, currently has the label preview\nMultiple revision mode is enabled.",
    options: [
      {label: "`--label-weight gate--r14=70 preview=30`", feedback: "The first target is a revision name. Supplying it as a label changes the type of identifier the CLI looks up."},
      {label: "`--revision-weight gate--r14=70 --label-weight preview=30`", feedback: "Each target is passed to the option for its identifier type, and the two shares match the request."},
      {label: "`--revision-weight gate--r14=70 preview=30`", feedback: "The second target is a label. This option expects actual revision names or the reserved latest target."},
      {label: "`--revision-weight gate--r14=30 --label-weight preview=70`", feedback: "Both identifier types are correct, but the allocation sends the larger share to preview."}
    ],
    correct: [1],
    rule: "The Azure CLI accepts both weight options in one request. Pair each target’s identifier type with its intended share.",
    source: {
      label: "Azure CLI Container Apps traffic settings",
      url: "https://learn.microsoft.com/en-us/cli/azure/containerapp/ingress/traffic?view=azure-cli-latest"
    },
    tip: {
      concept: "One exact revision and one label",
      advice: "Read each identifier before assigning its percentage to a CLI option.",
      prompt: "An Azure container app needs 70% on `gate--r14` and 30% on `gate--r15`. Which single CLI option targets these exact revisions?",
      answer: "Use `--revision-weight gate--r14=70 gate--r15=30`. Both targets are now revision names."
    }
  },
  {
    id: "xr-a36-2",
    original: "a36",
    topic: "3.6",
    skill: "Audit a three-way traffic split",
    level: "challenge",
    kind: "single",
    prompt: "A new Azure Container Apps revision may become ready before the CLI command runs. Which suffix assigns the approved shares to the three audited revision names regardless of which is newest?",
    exhibit: "az containerapp ingress traffic set -g rg-air -n desk …\n\nRevision    Current label    Required weight\ndesk--r3    stable           60\ndesk--r4    pilot            25\ndesk--r5    beta             15\n\nAll three stay active. No labels have revision names.",
    options: [
      {label: "`--revision-weight desk--r3=60 desk--r4=25 latest=15`", feedback: "The reserved target `latest` could select a different revision. The final share must explicitly name r5."},
      {label: "`--label-weight desk--r3=60 desk--r4=25 desk--r5=15`", feedback: "These are revision names. The label option expects the labels in the middle column."},
      {label: "`--revision-weight desk--r3=60 desk--r4=15 desk--r5=25`", feedback: "The three intended revisions are present, but the two smaller percentages are reversed."},
      {label: "`--revision-weight desk--r3=60 desk--r4=25 desk--r5=15`", feedback: "Every approved revision is named explicitly and each receives its reviewed share."}
    ],
    correct: [3],
    rule: "Use named revision targets when an approved rollout must stay with particular builds. `latest` expresses a different selection rule.",
    source: {
      label: "Azure CLI Container Apps traffic settings",
      url: "https://learn.microsoft.com/en-us/cli/azure/containerapp/ingress/traffic?view=azure-cli-latest"
    },
    tip: {
      concept: "A reviewed three-way split",
      advice: "Pair each approved build name with its share before checking that the percentages total 100.",
      prompt: "A Container Apps rollout must send 15% to the newest revision, even if a newer build arrives. Which revision weight expresses that target?",
      answer: "Use `latest=15` under `--revision-weight`. Keep the two explicitly named assignments at 60 and 25."
    }
  },
  {
    id: "xr-a37-1",
    original: "a37",
    topic: "5.1",
    skill: "Find revision startup messages",
    level: "core",
    kind: "single",
    prompt: "A new Azure Container Apps revision has a suspected image pull failure. The app process never starts. With direct Log Analytics integration, which query should retrieve the platform’s message?",
    exhibit: "App name          receipt\nFailed revision   receipt--v9\nPrevious version  receipt--v8",
    options: [
      {label: "`ContainerAppSystemLogs_CL | where RevisionName_s == 'receipt--v9' | project Log_s`", feedback: "System logs record platform events such as revision provisioning failures. The revision filter isolates the affected build."},
      {label: "`ContainerAppConsoleLogs_CL | where RevisionName_s == 'receipt--v9' | project Log_s`", feedback: "Console logs contain application output. The application cannot emit its normal messages before the image starts."},
      {label: "`ContainerAppSystemLogs_CL | where ContainerAppName_s == 'receipt--v9' | project Log_s`", feedback: "The app name is `receipt`. The revision identifier belongs in the revision column."},
      {label: "`ContainerAppConsoleLogs_CL | where ContainerAppName_s == 'receipt' | project Log_s`", feedback: "This mixes application output from all revisions and does not target the platform provisioning event."}
    ],
    correct: [0],
    rule: "With direct Log Analytics integration, inspect system logs for platform provisioning and console logs for application output.",
    source: {
      label: "Container Apps Log Analytics tables",
      url: "https://learn.microsoft.com/en-us/azure/container-apps/log-monitoring"
    },
    tip: {
      concept: "A failure before the application starts",
      advice: "Determine whether the platform or the running process produced the message.",
      prompt: "A Container Apps process using direct Log Analytics integration writes a warning to standard error. Which table and field contain that message?",
      answer: "Read `Log_s` in `ContainerAppConsoleLogs_CL` and keep the affected revision filter."
    }
  },
  {
    id: "xr-a37-2",
    original: "a37",
    topic: "5.1",
    skill: "Group matching console events by revision",
    level: "challenge",
    kind: "multiple",
    prompt: "Under direct Log Analytics integration, `dispatch` emits exactly one console line containing `REJECTED` per rejected order. Which two lines complete this KQL query to compare rejection counts for each revision?",
    exhibit: "ContainerAppConsoleLogs_CL\n| where TimeGenerated > ago(30m)\n| where ContainerAppName_s == 'dispatch'\n| [filter the message]\n| [count per revision]\n\nNo other message contains the substring REJECTED in any letter case.",
    options: [
      {label: "`where RevisionName_s contains 'REJECTED'`", feedback: "The marker is inside the application’s console message. The revision name identifies the build."},
      {label: "`summarize count() by ContainerAppName_s`", feedback: "The query already limits the population to one app. Grouping by that name collapses its revisions into one count."},
      {label: "`where Log_s contains 'REJECTED'`", feedback: "The console text is in `Log_s`. Filter these rows before aggregating them."},
      {label: "`summarize count() by RevisionName_s`", feedback: "The revision column separates builds. One log line per rejected order lets each row contribute one count."},
      {label: "`summarize count() by ContainerImage_s`", feedback: "A single image can be used by more than one revision. Image groups need not match rollout revisions."}
    ],
    correct: [2,3],
    rule: "Filter application messages before grouping them by revision. A row count measures business events only under the stated logging contract.",
    source: {
      label: "Container Apps Log Analytics tables",
      url: "https://learn.microsoft.com/en-us/azure/container-apps/log-monitoring"
    },
    tip: {
      concept: "From log messages to revision counts",
      advice: "Identify the event marker and grouping field before treating a row count as an order count.",
      prompt: "A Container Apps console query counts rows containing `REJECTED` by revision. The application starts logging every rejection twice. What does the unchanged count now measure?",
      answer: "It measures matching log lines. Use a reliable order identifier to count distinct rejected orders, or restore one event per rejection."
    }
  },
  {
    id: "xr-b01-1",
    original: "b01",
    topic: "1.1",
    skill: "Read GitHub issue dependencies",
    level: "core",
    kind: "single",
    prompt: "A team reviews these GitHub issue relationships. All issues are open. Which issue can proceed immediately based only on the listed prerequisites?",
    exhibit: "#18  Install station display   Blocked by #12 and #16\n#12  Approve location          Blocked by #10\n#16  Plan wiring               Blocked by #10\n#10  Confirm platform access   Blocking #12 and #16\n\nNo additional prerequisites exist.",
    options: [
      {label: "#18 Install station display", feedback: "Two prerequisite issues are still open. Installing the display depends on location approval and wiring."},
      {label: "#12 Approve location", feedback: "It is downstream of #10. The missing access confirmation still blocks this work."},
      {label: "#16 Plan wiring", feedback: "It can proceed independently of #12 once #10 is complete. Its own prerequisite is currently open."},
      {label: "#10 Confirm platform access", feedback: "This issue blocks other work and has no listed prerequisite of its own. It can start first."}
    ],
    correct: [3],
    rule: "Read `Blocked by` as prerequisites for the current issue and `Blocking` as work waiting on it.",
    source: {
      label: "Issue dependency relationships",
      url: "https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/creating-issue-dependencies"
    },
    tip: {
      concept: "Which issue can start",
      advice: "Draw one arrow from each prerequisite to the work waiting for it.",
      prompt: "Issues 12 and 16 each depend only on 10. Issue 18 needs both 12 and 16. When 10 closes, which issues can proceed independently and which one still waits?",
      answer: "Issues 12 and 16 can proceed. Issue 18 still needs both of them to finish."
    }
  },
  {
    id: "xr-b01-2",
    original: "b01",
    topic: "1.1",
    skill: "Correct a reversed issue dependency",
    level: "challenge",
    kind: "multiple",
    prompt: "Three GitHub issues must stay peers. Translation can now proceed in parallel with legal review, but both must finish before publication. Which two edits to the direct relationships on issue 92 make the board accurate?",
    exhibit: "Issue 92   Publish guide\n  Blocked by  #73 Legal review\n  Blocking    #85 Translation\n\nThere are no other relationships.",
    options: [
      {label: "Remove #73 from `Blocked by` on #92.", feedback: "Legal review is still required before publication. Its current direction is already correct."},
      {label: "Remove #85 from `Blocking` on #92.", feedback: "The existing link says translation waits for publication. Remove that reversed dependency before adding the correct one."},
      {label: "Add #85 to `Blocked by` on #92.", feedback: "Publication must wait for translation. This records the second prerequisite alongside legal review."},
      {label: "Add #73 to `Blocking` on #92.", feedback: "That would reverse the legal dependency. Publication is the work that waits for legal review."},
      {label: "Make #85 a sub-issue of #92.", feedback: "A hierarchy expresses a breakdown of work. The requirement asks for a directed dependency between peer issues."}
    ],
    correct: [1,2],
    rule: "Correct the direction of a dependency by removing the reversed relationship and recording the real prerequisite from the current issue’s perspective.",
    source: {
      label: "Issue dependency relationships",
      url: "https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/creating-issue-dependencies"
    },
    tip: {
      concept: "A reversed dependency",
      advice: "Read each relationship aloud from the open issue before changing the board.",
      prompt: "Publishing a guide requires legal review in issue 73 and translation in issue 85. Issue 73 closes while 85 remains open. What is the remaining obstacle?",
      answer: "Translation still blocks publication. From issue 85, issue 92 is work that it is blocking."
    }
  },
  {
    id: "xr-b04-1",
    original: "b04",
    topic: "3.2",
    skill: "Recognize replicated VSTest execution",
    level: "core",
    kind: "single",
    prompt: "A multi-agent Azure Pipelines job has three agents. Each selected test should run once, and the total duration should be balanced using reliable historical timings. What single change fixes the repeated execution?",
    exhibit: "VSTest@3 inputs\n  distributionBatchType: basedOnExecutionTime\n  dontDistribute: true\n\nSelected tests   120\nActual results   120 from each of three agents\nNo reruns or test retries are configured.",
    options: [
      {label: "Set `distributionBatchType` to `basedOnAssembly` only.", feedback: "A batching strategy cannot override the instruction to repeat the suite on each agent."},
      {label: "Set `dontDistribute` to `false` and keep the timing strategy.", feedback: "This enables distribution across the agents. The existing duration strategy can now use past execution times."},
      {label: "Keep replication enabled and reduce the target batch duration.", feedback: "A shorter batch target cannot convert replicated runs into a single distributed run."},
      {label: "Set `distributionBatchType` to `basedOnTestCases` only.", feedback: "Changing the batching criterion leaves replication enabled and discards the preference for duration-based planning."}
    ],
    correct: [1],
    rule: "In a multi-agent VSTest job, `dontDistribute: true` repeats the selected tests on every agent. Enable distribution before tuning the batches.",
    source: {
      label: "VSTest multi-agent distribution",
      url: "https://learn.microsoft.com/en-us/azure/devops/pipelines/tasks/reference/vstest-v3?view=azure-pipelines"
    },
    tip: {
      concept: "Duplicate test executions",
      advice: "Count expected executions under replication and distribution before changing batch size.",
      prompt: "A VSTest suite grows to 180 tests on four agents. With replication enabled and no retries, how many executions are recorded?",
      answer: "720 executions. Each of the four agents repeats all 180 selected tests."
    }
  },
  {
    id: "xr-b04-2",
    original: "b04",
    topic: "3.2",
    skill: "Choose the correct VSTest batch unit",
    level: "challenge",
    kind: "multiple",
    prompt: "VSTest must use historical timings to target approximately four minutes of test execution per batch. The current multi-agent job uses the settings below. Which two additional inputs implement that target?",
    exhibit: "VSTest@3 inputs\n  distributionBatchType: basedOnExecutionTime\n  dontDistribute: false\n\nThere is reliable timing history for each test.",
    options: [
      {label: "`batchingBasedOnExecutionTimeOption: customTimeBatchSize`", feedback: "This selects a custom duration for the execution-time strategy. The required duration is supplied separately."},
      {label: "`customBatchSizeValue: '240'`", feedback: "This is a test count for the test-case strategy. It cannot provide a duration for the time-based strategy."},
      {label: "`customRunTimePerBatchValue: '4'`", feedback: "The runtime setting uses seconds. Four seconds is much shorter than the requested four minutes."},
      {label: "`batchingBasedOnAgentsOption: customBatchSize`", feedback: "This option customizes how many cases enter a count-based batch. The task is already using historical duration."},
      {label: "`customRunTimePerBatchValue: '240'`", feedback: "Four minutes is 240 seconds. Historical timings make this a planning target, so individual batches may differ."}
    ],
    correct: [0,4],
    rule: "For a custom duration in VSTest, select `customTimeBatchSize` under the execution-time strategy and express the target in seconds.",
    source: {
      label: "VSTest multi-agent distribution",
      url: "https://learn.microsoft.com/en-us/azure/devops/pipelines/tasks/reference/vstest-v3?view=azure-pipelines"
    },
    tip: {
      concept: "Time-based VSTest batches",
      advice: "Match the batch option to its strategy and convert the requested duration to seconds.",
      prompt: "A VSTest suite contains a six-minute test. Why can a four-minute duration target still produce a longer batch?",
      answer: "A duration target guides grouping. It cannot split an individual six-minute test or guarantee an exact finish time."
    }
  },
  {
    id: "xr-b06-1",
    original: "b06",
    topic: "4.1",
    skill: "Grant a cross-project checkout",
    level: "core",
    kind: "multiple",
    prompt: "A project-scoped Azure Pipelines job checks out a private repository from a second project in the same organization. Which two permissions are missing for the consumer identity?",
    exhibit: "Organization       RailHub\nConsumer project   Info\nBuild identity     Info Build Service (RailHub)\nTarget             Data/Stations\n\nThe repository resource is explicitly referenced and authorized.\nThe identity cannot see Data or any of its repositories.\nOnly read access to Stations is needed.",
    options: [
      {label: "Read on Stations for Data Build Service (RailHub).", feedback: "The consumer runs as the Info build identity. Granting access to the target project’s own build service does not help that job."},
      {label: "View project-level information on Data for the Info build identity.", feedback: "This lets the project-scoped build identity access the target project. The specific repository grant is still needed."},
      {label: "Contribute on Stations for the Info build identity.", feedback: "The checkout requires read access. Granting code contributions would exceed the stated scope."},
      {label: "Read on Stations for the Info build identity.", feedback: "This supplies repository read access to the account that performs the job, without granting write access."},
      {label: "View project-level information on Info for Data’s build identity.", feedback: "This grants access in the opposite direction. Info consumes a repository owned by Data."}
    ],
    correct: [1,3],
    rule: "An explicitly authorized checkout can still require target project visibility and repository Read for the consuming project’s build identity.",
    source: {
      label: "Azure Pipelines job authorization scope",
      url: "https://learn.microsoft.com/en-us/azure/devops/pipelines/process/access-tokens?view=azure-devops"
    },
    tip: {
      concept: "Project visibility and repository rights",
      advice: "Trace the job’s effective identity through the target project and then the individual repository.",
      prompt: "An Azure pipeline in Info uses a project-scoped token to read a Data repository. The developer who queues it joins Data. Which identity still needs project visibility and repository Read?",
      answer: "The Info project’s build service identity. The developer’s personal membership does not become the job token’s permissions."
    }
  },
  {
    id: "xr-b06-2",
    original: "b06",
    topic: "4.1",
    skill: "Identify which jobs share a project identity",
    level: "challenge",
    kind: "single",
    prompt: "Two Azure Pipelines jobs must read the same approved cross-project Git repository. The audit shows one can read it and the other cannot. Which explanation fits the token scopes and grants below?",
    exhibit: "Organization     Market\nTarget           Core/Helpers\nRun A            Sales project, project-scoped token\nRun B            Stock project, project-scoped token\n\nBoth jobs explicitly reference Helpers with authorization.\nBoth build identities can view Core.\nOnly Sales Build Service (Market) has Read on Helpers.",
    options: [
      {label: "Both jobs inherit Sales access because the target repository is the same.", feedback: "A common target does not merge the two projects’ build identities."},
      {label: "Both jobs use Core’s build service because Core owns the repository.", feedback: "The consuming project determines the project-scoped identity. The repository owner does not supply the job token."},
      {label: "Run A has the repository grant. Run B needs Read for Stock’s build identity.", feedback: "The projects use separate identities. The Sales grant covers Run A only, so grant Stock the minimum read permission it needs."},
      {label: "Run B needs project collection scope to read a different project’s repository.", feedback: "A project-scoped identity can receive an explicit cross-project repository grant. Broadening all job access is unnecessary."}
    ],
    correct: [2],
    rule: "Project-scoped jobs in different projects use different build service identities, even when they request the same repository.",
    source: {
      label: "Azure Pipelines job authorization scope",
      url: "https://learn.microsoft.com/en-us/azure/devops/pipelines/process/access-tokens?view=azure-devops"
    },
    tip: {
      concept: "Who actually reads the repository",
      advice: "Match each pipeline’s project to the account receiving the repository grant.",
      prompt: "Two Sales pipelines receive explicit authorization to use Helpers. Both run as Sales Build Service, which already has Read. What additional repository grant does the second job need?",
      answer: "No additional grant is needed for that identity. Both jobs use the existing Sales build service permission. Resource authorization remains a separate decision."
    }
  },
  {
    id: "xr-b08-1",
    original: "b08",
    topic: "3.3",
    skill: "Check host placement for a container job",
    level: "core",
    kind: "single",
    prompt: "Both workers have Docker access and both can pull the same valid Linux job image. Which worker meets Azure Pipelines’ supported placement requirement for a container job?",
    exhibit: "Worker North   Ubuntu VM, agent service runs on the VM itself\nWorker South   Ubuntu VM, agent runs inside a container\n\nJob image      Bash, glibc and compatible Node.js support\n               No ENTRYPOINT, suitable user privileges",
    options: [
      {label: "South only, because running the agent in Docker supplies container support.", feedback: "Running the agent in a container creates the unsupported nested arrangement for a job container."},
      {label: "Both, because successful image pulls prove host compatibility.", feedback: "Pulling an image tests access to a registry. It does not prove that the agent’s placement supports container jobs."},
      {label: "North only, because its agent runs directly on the host.", feedback: "The agent can use Docker from the host to run the job container. Azure Pipelines does not support a nested agent arrangement here."},
      {label: "Neither, because job containers require a Windows agent.", feedback: "An Ubuntu host is supported for Linux container jobs. The issue here is where the agent service runs."}
    ],
    correct: [2],
    rule: "Verify Docker access and agent placement independently. Azure Pipelines expects the agent itself to run on the host for container jobs.",
    source: {
      label: "Azure Pipelines job container requirements",
      url: "https://learn.microsoft.com/en-us/azure/devops/pipelines/process/container-phases?view=azure-devops"
    },
    tip: {
      concept: "Where the agent runs",
      advice: "Locate the agent service and the job container before evaluating the image contents.",
      prompt: "An Azure Pipelines team moves its container job agent onto an Ubuntu host, but the service account cannot use Docker. What prerequisite remains unmet?",
      answer: "The agent account still needs authorized access to Docker on the host. Moving the service fixes placement only."
    }
  },
  {
    id: "xr-b08-2",
    original: "b08",
    topic: "3.3",
    skill: "Supply a compatible task runtime",
    level: "challenge",
    kind: "multiple",
    prompt: "An Azure Pipelines team must retain its Alpine job image. The hosted agent’s glibc-based Node.js binary cannot run against this image’s musl runtime. Which two image changes address that incompatibility?",
    exhibit: "Host              Ubuntu worker with working Docker access\nJob image         Alpine Linux without an ENTRYPOINT\nAlready present   Required shell and administration tools\nMissing           A compatible Node.js executable",
    options: [
      {label: "Supply a Node.js binary built for the image’s runtime.", feedback: "The musl-based image needs a compatible Node.js executable for agent tasks."},
      {label: "Set the default working directory to the source repository.", feedback: "Changing directories cannot make a binary built for a different C runtime executable."},
      {label: "Add an image label directing the agent to that Node.js executable.", feedback: "The label tells the agent where the compatible runtime lives inside the image."},
      {label: "Add Docker to the image and run the agent inside it.", feedback: "The host already supplies Docker. Moving the agent inside the image introduces an unsupported nested setup."},
      {label: "Install a second copy of Bash without changing the runtime.", feedback: "The shell is present. It cannot resolve the C library incompatibility of the Node.js binary."}
    ],
    correct: [0,2],
    rule: "For Linux job images that use musl, supply a compatible Node.js binary and its path in the image label. Verify the required shell tools too.",
    source: {
      label: "Azure Pipelines job container requirements",
      url: "https://learn.microsoft.com/en-us/azure/devops/pipelines/process/container-phases?view=azure-devops"
    },
    tip: {
      concept: "An image with a different C runtime",
      advice: "Check binary compatibility first, then verify how the agent discovers the image’s runtime.",
      prompt: "A Linux job image has compatible Node.js, but its agent label points to a removed directory. Which change restores discovery?",
      answer: "Set the documented agent image label to the actual path of the compatible binary, then verify the image on the target worker."
    }
  },
  {
    id: "xr-b16-1",
    original: "b16",
    topic: "3.4",
    skill: "Separate the start window from stage duration",
    level: "core",
    kind: "single",
    prompt: "An Azure Pipelines environment has a Business Hours check. The stage begins as soon as every required check succeeds. What does Business Hours alone do in this run?",
    exhibit: "Allowed start window      13:00 to 14:00 UTC\nLast check succeeds       13:55\nStage starts              13:55\nExpected stage duration   20 minutes\n\nNo separate execution deadline or cancellation rule applies.",
    options: [
      {label: "Permit the start and let the stage continue past 14:00.", feedback: "The stage began inside the allowed window. The Business Hours check controls entry into execution."},
      {label: "Prevent the start because five minutes cannot cover the duration.", feedback: "This check does not reserve enough remaining window time to finish every step."},
      {label: "Pause execution at 14:00 until the next business window.", feedback: "The withdrawal rule applies to a stage still waiting to start. This stage already started."},
      {label: "Cancel the running stage at 14:00 and mark it for retry.", feedback: "Business Hours does not impose a cancellation deadline on an already executing stage."}
    ],
    correct: [0],
    rule: "Business Hours gates the start of stage execution. A strict finish deadline needs a separately designed control.",
    source: {
      label: "Business Hours resource checks",
      url: "https://learn.microsoft.com/en-us/azure/devops/pipelines/process/approvals?view=azure-devops"
    },
    tip: {
      concept: "A start deadline and a finish deadline",
      advice: "Mark when execution actually begins before applying the closing time.",
      prompt: "A stage waits past a 14:00 Business Hours closing time. Its other checks pass at 14:05. What happens if the next business window falls within the timeout?",
      answer: "The earlier business-hours approval is withdrawn at closing. The waiting stage can qualify again during the next window."
    }
  },
  {
    id: "xr-b16-2",
    original: "b16",
    topic: "3.4",
    skill: "Time two waiting runs independently",
    level: "challenge",
    kind: "multiple",
    prompt: "Two Azure Pipelines runs wait on the same environment. No exclusive lock or other scheduling constraint applies. Which two conclusions follow from these checks?",
    exhibit: "Daily window             08:00 to 08:30 UTC\nBoth checks expire       Today at 12:00 UTC\nBoth runs waiting        Today at 07:55\nOther checks for A pass  Today at 08:12\nOther checks for B pass  Today at 08:42\n\nEach stage starts as soon as all of its checks allow it.",
    options: [
      {label: "Run B may use its 08:00 approval when it becomes ready at 08:42.", feedback: "B had not started when the window closed. The 08:00 Business Hours approval no longer applies at 08:42."},
      {label: "Run A must wait until B can start in the same window.", feedback: "Each run is evaluated independently. A does not require the other run’s checks to pass."},
      {label: "Run A can start at 08:12 within today’s window.", feedback: "The business window is open and A’s own remaining checks have passed."},
      {label: "Run B can wait for tomorrow’s 08:00 opening on this check.", feedback: "Its check expires at noon today. Tomorrow’s window cannot arrive before the stated timeout."},
      {label: "Run B cannot start before its current check expires.", feedback: "Its other checks clear after closing and there is no further eligible window before noon."}
    ],
    correct: [2,4],
    rule: "Each waiting run has its own check state. Compare the next possible opening with that run’s timeout after a missed window.",
    source: {
      label: "Business Hours resource checks",
      url: "https://learn.microsoft.com/en-us/azure/devops/pipelines/process/approvals?view=azure-devops"
    },
    tip: {
      concept: "Two independent checks at closing time",
      advice: "Build a separate timeline per pipeline run and compare the next opening with each timeout.",
      prompt: "Run B misses today’s 08:00 to 08:30 UTC window. Its timeout extends through tomorrow at noon and all other approvals stay valid. When can it start at the earliest?",
      answer: "Tomorrow at 08:00 UTC. That is the next eligible opening and it now falls before B’s timeout."
    }
  },
  {
    id: "xr-b17-1",
    original: "b17",
    topic: "4.3",
    skill: "Check a finding against the PR diff",
    level: "core",
    kind: "single",
    prompt: "A connected Azure Repos project has a working Defender for Cloud annotation route. The scan lists three IaC findings at or above the required severity. Which finding is eligible to appear as a new annotation on this PR?",
    exhibit: "Route          Enabled, IaC category, Medium minimum\nBuild policy   Main branch validation completed\n\nF10  High     Existing issue in an untouched file\nF11  Medium   Introduced on a newly added template line\nF12  High     Old issue on an unchanged line in the edited file\n\nAll locations are known. No other review integration is active.",
    options: [
      {label: "F10 and F12 because the service prioritizes High findings.", feedback: "Severity alone does not establish that the finding was introduced in this pull request."},
      {label: "F11 alone because its location and severity both qualify.", feedback: "F11 is within the changed lines and meets the inclusive Medium threshold. The two High findings predate the change."},
      {label: "F11 and F12 because both occur in a file this PR edits.", feedback: "The annotation scope follows the diff. Editing a file does not make every pre-existing issue in it a new annotation."},
      {label: "F10, F11 and F12 because all meet the minimum severity.", feedback: "A full scan can include existing findings outside the PR diff. Those findings do not all become inline review comments."}
    ],
    correct: [1],
    rule: "A scan can contain more findings than a PR shows. Check the changed lines as well as the configured annotation category and minimum severity.",
    source: {
      label: "Defender for Cloud PR annotations",
      url: "https://learn.microsoft.com/en-us/azure/defender-for-cloud/enable-pull-request-annotations"
    },
    tip: {
      concept: "A finding outside the changed lines",
      advice: "Check whether the finding was introduced in the PR before treating missing inline feedback as a scan failure.",
      prompt: "The minimum for Defender IaC annotations rises to High. A new Medium finding is on a changed line. Two old High findings are outside this PR’s diff. Which can be annotated here?",
      answer: "None. The new finding falls below the threshold. Both High findings are outside this PR’s changed lines."
    }
  },
  {
    id: "xr-b17-2",
    original: "b17",
    topic: "4.3",
    skill: "Restore the Azure Repos annotation path",
    level: "challenge",
    kind: "multiple",
    prompt: "A Microsoft Defender for Cloud administrator wants new Medium and High infrastructure findings annotated on Azure Repos PRs into `main`. Low findings must stay out. Which two changes address the missing configuration?",
    exhibit: "Azure DevOps connector                    Connected\nMicrosoft Security DevOps extension       Scans on CI pushes\nBuild validation on main                  Absent\nPR annotations                            Enabled for IaC\nMinimum severity                          High\n\nNo other policy starts the security build for a PR.",
    options: [
      {label: "Configure build validation on main using the security CI pipeline.", feedback: "The target branch needs its validation policy so the build evaluates proposed changes in the PR flow."},
      {label: "Set the IaC minimum severity to Low.", feedback: "This would also admit Low findings, contrary to the required selection."},
      {label: "Add the GitHub Advanced Security action to the Azure Repos project.", feedback: "The scenario uses the Azure DevOps extension and branch policy. The GitHub workflow integration is a different path."},
      {label: "Set the IaC minimum severity to Medium.", feedback: "A Medium minimum admits Medium and High findings while excluding Low findings."},
      {label: "Keep the High threshold and schedule another nightly scan.", feedback: "A nightly scan cannot fix the missing PR validation path or make Medium findings qualify."}
    ],
    correct: [0,3],
    rule: "In Azure Repos, configure the CI build as validation on the target branch and set the Defender annotation threshold for the intended findings.",
    source: {
      label: "Defender for Cloud PR annotations",
      url: "https://learn.microsoft.com/en-us/azure/defender-for-cloud/enable-pull-request-annotations"
    },
    tip: {
      concept: "A working scan with no review comments",
      advice: "Check whether the security build runs for a proposed change and which findings the route accepts.",
      prompt: "The Azure Repos owner adds build validation for a Defender IaC annotation route but retains a High minimum. Why is a new Medium template finding still absent?",
      answer: "The scan can run in the right place while the annotation filter excludes the finding. Medium remains below the configured High minimum."
    }
  },
  {
    id: "xr-b19-1",
    original: "b19",
    topic: "2.2",
    skill: "Predict which edits survive a default stash",
    level: "core",
    kind: "multiple",
    prompt: "An engineer runs `git stash push` with no options in a working Git repository. Which two paths still contain local changes outside the stash after it succeeds?",
    exhibit: "$ git status --short --ignored\nM  docs/guide.md\n M app/clock.ts\n?? tests/zone.ts\n!! cache/result.bin\nM  docs/setup.md\n\nThe five paths are independent.",
    options: [
      {label: "`tests/zone.ts`", feedback: "The two question marks indicate an untracked file. A normal stash leaves it in the working tree."},
      {label: "`docs/guide.md`", feedback: "The ordinary stash includes staged changes. This edit is saved and removed from the current index and working tree."},
      {label: "`cache/result.bin`", feedback: "The ignored cache stays on disk. Including ignored files requires the broader `--all` option."},
      {label: "`app/clock.ts`", feedback: "A tracked edit is part of the default stash even when the change has not been staged."},
      {label: "`docs/setup.md`", feedback: "The first-column M marks a staged modification. The default stash saves it along with other tracked changes."}
    ],
    correct: [0,2],
    rule: "A default stash saves changes to tracked paths, including staged edits. Classify untracked and ignored paths separately.",
    source: {
      label: "Git stash file selection",
      url: "https://git-scm.com/docs/git-stash"
    },
    tip: {
      concept: "Files left on disk after a stash",
      advice: "Read each status marker before deciding whether a default stash covers that path.",
      prompt: "A Git tree contains tracked edits, a new untracked test and an ignored cache. Which local change stays outside `git stash push --include-untracked`?",
      answer: "Only the ignored cache file remains. The new test is now included together with the tracked edits."
    }
  },
  {
    id: "xr-b19-2",
    original: "b19",
    topic: "2.2",
    skill: "Keep staged work available for testing",
    level: "challenge",
    kind: "single",
    prompt: "A developer wants to test only a staged change. Save the unrelated UI edit and a new test in a stash while keeping the staged change and ignored downloads available. Which command fits?",
    exhibit: "$ git status --short --ignored\nM  db/format.sql\n M ui/panel.ts\n?? tests/panel.ts\n!! downloads/\n\nAll edits affect separate paths.",
    options: [
      {label: "`git stash push -S`", feedback: "`-S` means `--staged`. It puts the database change aside while leaving the UI work on disk."},
      {label: "`git stash push -k -a`", feedback: "`-k` keeps the staged change available, but `-a` also collects the ignored download cache."},
      {label: "`git stash push -u`", feedback: "`-u` includes the untracked test. Without `-k`, the staged database change also leaves the working tree."},
      {label: "`git stash push -k -u`", feedback: "`-k` keeps the staged change available. `-u` includes the new test alongside the unstaged edit while leaving the ignored cache alone."}
    ],
    correct: [3],
    rule: "Keep staged changes with `--keep-index`. Add `--include-untracked` to save new files or `--all` to include ignored files too.",
    source: {
      label: "Git stash file selection",
      url: "https://git-scm.com/docs/git-stash"
    },
    tip: {
      concept: "Testing only staged work",
      advice: "Decide what the index must retain before choosing which new files to include.",
      prompt: "Only the database change is staged. A developer wants to put it aside while continuing unrelated UI edits. Which stash option fits?",
      answer: "Use `git stash push --staged`. Independent unstaged edits and untracked tests remain available."
    }
  },
  {
    id: "xr-b23-1",
    original: "b23",
    topic: "4.2",
    skill: "Resolve same-name secrets for different actors",
    level: "core",
    kind: "single",
    prompt: "A GitHub repository intentionally configures two different read-only credentials under one secret name. Which credentials does the step receive in these two pull request runs?",
    exhibit: "Pull request workflow\n  env:\n    CATALOG_TOKEN: ${{ secrets.FEED_READER }}\n\nSecret stores\n  Actions secret     FEED_READER   key K31\n  Dependabot secret  FEED_READER   key K72\n\nRun 1   Internal branch, contributor pull_request\nRun 2   Dependabot pull_request",
    options: [
      {label: "Run 1 receives K31 and Run 2 receives K31.", feedback: "The Dependabot event uses its own secret store. A matching name in Actions does not make that credential available to Dependabot."},
      {label: "Run 1 receives K31 and Run 2 receives K72.", feedback: "The expression is shared. The triggering actor changes which approved credential supplies that secret name."},
      {label: "Run 1 receives K72 and Run 2 receives K31.", feedback: "The stores are reversed. Regular contributor checks use the Actions secret in this scenario."},
      {label: "Both receive no value because the names collide.", feedback: "The names can intentionally match across stores. This allows both approved workflows to use one expression."}
    ],
    correct: [1],
    rule: "A Dependabot-triggered PR workflow can use the same `secrets` expression as another actor while obtaining the value from its own secret store.",
    source: {
      label: "Dependabot workflows and secrets",
      url: "https://docs.github.com/en/code-security/reference/supply-chain-security/troubleshoot-dependabot/dependabot-on-actions"
    },
    tip: {
      concept: "One expression and two stores",
      advice: "Identify the triggering actor before tracing the credential used by a package restore.",
      prompt: "Both a contributor and Dependabot use one secret name. Only the Actions credential rotates. Which actor uses the rotated value in a new PR run?",
      answer: "The internal contributor’s new run uses the rotated Actions credential. Dependabot still obtains its separately managed credential."
    }
  },
  {
    id: "xr-b23-2",
    original: "b23",
    topic: "4.2",
    skill: "Choose actor-specific credentials",
    level: "challenge",
    kind: "multiple",
    prompt: "A private registry uses different reader credentials for people and Dependabot. Both secret names must stay. Which two edits let one GitHub Actions workflow support both actors?",
    exhibit: "Actions secret     LIB_USER_READ\nDependabot secret  LIB_BOT_READ\n\nThe pull_request workflow runs for approved internal users\nand Dependabot. Both restores currently use LIB_USER_READ.\nThe registry is external to GitHub.",
    options: [
      {label: "Add a Dependabot-only restore step using `secrets.LIB_BOT_READ`.", feedback: "The bot’s approved reader credential is in its own store. Restrict its use to the appropriate restore step."},
      {label: "Give the job’s built-in token write access to GitHub packages.", feedback: "The external registry requires its own credentials. Wider GitHub permissions do not supply a missing secret."},
      {label: "Copy the bot’s reader credential into an Actions-only secret.", feedback: "A Dependabot-triggered PR cannot obtain its reader from the Actions-only store."},
      {label: "Restrict the existing `LIB_USER_READ` restore to the internal contributor path.", feedback: "The human path retains its existing credential. The bot no longer tries to execute a restore with an unavailable name."},
      {label: "Change the environment variable name but keep the same secret expression.", feedback: "The expression would still look up the human credential name. Renaming a local variable cannot change the underlying store."}
    ],
    correct: [0,3],
    rule: "When the two stores use different names, condition each restore on its actor and reference the corresponding narrowly scoped credential.",
    source: {
      label: "Dependabot workflows and secrets",
      url: "https://docs.github.com/en/code-security/reference/supply-chain-security/troubleshoot-dependabot/dependabot-on-actions"
    },
    tip: {
      concept: "Actor-specific credential names",
      advice: "Trace both the step’s actor condition and the secret name it resolves.",
      prompt: "A repository permits its GitHub Actions and Dependabot reader secrets to share a name. What can be simplified without sharing the actual credential values?",
      answer: "Both restore paths can use the same `secrets` expression. The two stores may still hold different approved reader credentials."
    }
  },
  {
    id: "xr-b24-1",
    original: "b24",
    topic: "3.4",
    skill: "Evaluate two manual checkbox inputs",
    level: "core",
    kind: "single",
    prompt: "A GitHub Actions job uses the Boolean inputs from this manual dispatch directly. Which operator selection lets the job run?",
    exhibit: "on:\n  workflow_dispatch:\n    inputs:\n      release:\n        type: boolean\n      dry_run:\n        type: boolean\n\njobs:\n  write:\n    if: inputs.release && !inputs.dry_run\n    # other settings omitted",
    options: [
      {label: "Release unchecked, dry run unchecked", feedback: "The first test is false. Disabling dry run alone cannot authorize release."},
      {label: "Release unchecked, dry run checked", feedback: "Release is false and the negated dry-run test is also false."},
      {label: "Release checked, dry run unchecked", feedback: "Release is true and negating the false dry-run input produces true. Both conditions pass."},
      {label: "Release checked, dry run checked", feedback: "The first input is true but the dry-run selection blocks the write job."}
    ],
    correct: [2],
    rule: "An `inputs` checkbox value is Boolean. Apply negation to the input that should be off, then evaluate the whole condition.",
    source: {
      label: "Typed manual workflow inputs",
      url: "https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#onworkflow_dispatchinputs"
    },
    tip: {
      concept: "Two independent checkboxes",
      advice: "Write each checkbox as true or false before evaluating the negation.",
      prompt: "A manual run selects both Boolean checkboxes, `release` and `dry_run`. Under `inputs.release || !inputs.dry_run`, would the release job run and why?",
      answer: "The job would run because release is true. That OR condition no longer enforces the dry-run restriction."
    }
  },
  {
    id: "xr-b24-2",
    original: "b24",
    topic: "3.4",
    skill: "Combine a choice with a typed Boolean",
    level: "challenge",
    kind: "multiple",
    prompt: "A manual GitHub workflow has a string choice and a Boolean switch. The job must run only when the operator chooses green and explicitly confirms. Which two conditions implement the rule for every input combination?",
    exhibit: "workflow_dispatch inputs\n  lane      type choice, options green or blue\n  confirm   type boolean, default false\n\nAssume both inputs are supplied for every run.",
    options: [
      {label: "`inputs.lane == 'green' && github.event.inputs.confirm`", feedback: "The event input is a string. The nonempty text `false` can pass a truthiness test when the checkbox is clear."},
      {label: "`inputs.lane == 'green' && inputs.confirm`", feedback: "In the inputs context, the choice is a string and the confirmation remains a Boolean."},
      {label: "`inputs.lane == 'green' || inputs.confirm`", feedback: "A green lane alone would be enough, and a confirmed blue lane could pass as well."},
      {label: "`inputs.lane && inputs.confirm`", feedback: "Both lane names are nonempty strings. This would allow a confirmed blue selection."},
      {label: "`inputs.lane == 'green' && github.event.inputs.confirm == 'true'`", feedback: "An explicit string comparison handles the event context’s serialized Boolean while retaining the lane requirement."}
    ],
    correct: [1,4],
    rule: "A choice input is a string. A Boolean stays typed in `inputs`, while the corresponding `github.event.inputs` value is text.",
    source: {
      label: "Typed manual workflow inputs",
      url: "https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#onworkflow_dispatchinputs"
    },
    tip: {
      concept: "Strings and switches in one condition",
      advice: "Annotate the type of each expression before deciding which comparison is necessary.",
      prompt: "An operator selects blue and confirms. The job should run only for green. Why is testing only `inputs.lane && inputs.confirm` insufficient?",
      answer: "Blue is nonempty, so both operands are truthy. Compare the lane with the required value explicitly."
    }
  },
  {
    id: "xr-b26-1",
    original: "b26",
    topic: "5.1",
    skill: "Compare runner consumption across platforms",
    level: "core",
    kind: "single",
    prompt: "An organization owner wants to compare Actions minutes used by self-hosted and GitHub-hosted runners, then see which operating systems consume the most minutes. Which native view and breakdowns answer both questions?",
    exhibit: "The owner is studying consumption across the whole organization.\nThere is no request for average job duration or queue time.",
    options: [
      {label: "Actions Performance Metrics by job and workflow", feedback: "Those breakdowns compare efficiency and reliability. They do not answer the requested totals by runner type and operating system."},
      {label: "Repository traffic by views and clones", feedback: "This measures how people and clients access a repository. It does not measure Actions execution."},
      {label: "Actions Performance Metrics by runtime OS and runner type", feedback: "The dimensions match, but the view addresses timing and failure rates. The owner wants consumed minutes."},
      {label: "Actions Usage Metrics by runner type and runtime OS", feedback: "The usage view supports both comparisons of Actions minutes across the organization."}
    ],
    correct: [3],
    rule: "Identify whether the question is about consumed minutes or execution efficiency before choosing a GitHub Actions metrics view.",
    source: {
      label: "Organization GitHub Actions metrics",
      url: "https://docs.github.com/en/organizations/collaborating-with-groups-in-organizations/viewing-github-actions-metrics-for-your-organization"
    },
    tip: {
      concept: "Runner minutes across systems",
      advice: "Separate the quantity being measured from the way the dashboard groups it.",
      prompt: "An organization owner switches from comparing GitHub-hosted and self-hosted runner minutes to comparing their failure rates. Which view now fits?",
      answer: "Use Actions Performance Metrics by runner type. The grouping stays the same while the measure changes."
    }
  },
  {
    id: "xr-b26-2",
    original: "b26",
    topic: "5.1",
    skill: "Interpret GitHub Actions organization metrics",
    level: "challenge",
    kind: "multiple",
    prompt: "An analyst compares GitHub Actions organization metrics with a local report. The reports use the same organization and date range. Which two differences does GitHub’s documented aggregation explain?",
    exhibit: "Local report\n  Groups activity by local calendar day in UTC+03:00\n  Includes skipped runs and runs using zero minutes\n  Tracks runner time without billing multipliers\n\nThe analyst is reviewing the native Actions metrics views.",
    options: [
      {label: "The native views group daily activity using UTC.", feedback: "Local dates can differ from UTC dates for events near midnight. Align boundaries before comparing daily totals."},
      {label: "The native views include only jobs that completed successfully.", feedback: "Performance metrics include failures. A rule that kept only successes could not describe failure rates."},
      {label: "The native views exclude skipped runs and zero-minute runs.", feedback: "The local report counts extra records. Apply the same exclusions before comparing the populations."},
      {label: "The native usage view converts minutes with billing multipliers.", feedback: "Actions usage metrics display minutes without billing multipliers. Both reports already agree on this point."},
      {label: "The native views automatically exclude all self-hosted runners.", feedback: "GitHub supports runner-type comparisons that include self-hosted runners. That exclusion is not part of the stated aggregation."}
    ],
    correct: [0,2],
    rule: "Align UTC reporting days and eligible runs before comparing native Actions metrics with another data source.",
    source: {
      label: "Organization GitHub Actions metrics",
      url: "https://docs.github.com/en/organizations/collaborating-with-groups-in-organizations/viewing-github-actions-metrics-for-your-organization"
    },
    tip: {
      concept: "Matching the reporting population",
      advice: "Check the time boundary and inclusion rules before interpreting a change in dashboard totals.",
      prompt: "A GitHub Actions usage report and a billing export now count identical runs, but the export applies minute multipliers. Why might their minute totals differ?",
      answer: "The usage dashboard reports unmultiplied Actions minutes. A billing export can apply a different calculation to the same usage."
    }
  },
  {
    id: "xr-b30-1",
    original: "b30",
    topic: "3.1",
    skill: "Predict which central version file applies",
    level: "core",
    kind: "single",
    prompt: "NuGet Central Package Management is enabled in both props files. There are no explicit imports or overrides. The root version of `Atlas` changes as shown. Which projects see the new version on restore?",
    exhibit: "Repository files\n/Directory.Packages.props              Atlas 2.1.0 → 2.2.0\n/web/Directory.Packages.props          Atlas 3.0.0\n/web/Store/Store.csproj                References Atlas\n/web/Admin/Admin.csproj                References Atlas\n/jobs/Sync/Sync.csproj                 References Atlas\n\nAll PackageReference items omit Version.",
    options: [
      {label: "Store and Admin only", feedback: "Both web projects discover the nearer web props file. Its explicit Atlas version remains 3.0.0."},
      {label: "Sync only", feedback: "Sync has no nearer props file. Both web projects obtain Atlas from their own subtree."},
      {label: "All three projects", feedback: "NuGet does not automatically merge every ancestor props file into each project’s settings."},
      {label: "No projects", feedback: "Sync still uses the root file, so a change to that version reaches at least one consumer."}
    ],
    correct: [1],
    rule: "NuGet selects the closest `Directory.Packages.props` for each project. A nearer file changes which root edits reach the consumer.",
    source: {
      label: "NuGet central package management",
      url: "https://learn.microsoft.com/en-us/nuget/consume-packages/central-package-management"
    },
    tip: {
      concept: "The closest central version file",
      advice: "Walk upward from each project independently and stop at its first central version file.",
      prompt: "The Store project references Atlas with no local version. Its nearest props file is removed. Only the repository’s central Atlas 2.2.0 entry remains. Which version does Store use?",
      answer: "Store now discovers the root file and receives 2.2.0. There is no longer a closer version entry."
    }
  },
  {
    id: "xr-b30-2",
    original: "b30",
    topic: "3.1",
    skill: "Resolve a central version exception",
    level: "challenge",
    kind: "multiple",
    prompt: "A nested NuGet props file already imports its parent before applying a local update. One project under that subtree also uses an allowed `VersionOverride`. Which two statements describe the effective versions?",
    exhibit: "Root Directory.Packages.props\n  Atlas 2.0.0, Charts 7.0.0\n\n/apps/Directory.Packages.props\n  <Import Project=\"../Directory.Packages.props\" />\n  <ItemGroup>\n    <PackageVersion Update=\"Atlas\" Version=\"2.3.0\" />\n  </ItemGroup>\n\nBoth apps reference Atlas and Charts.\n/apps/Desk    Atlas has VersionOverride=\"2.4.0\"\n/apps/Board   No project overrides\nCentral management and project overrides are enabled.",
    options: [
      {label: "Desk receives Atlas 2.3.0 because the nearest props file always wins.", feedback: "The subtree defines a central version, but this project has its own permitted override for Atlas."},
      {label: "Board receives Atlas 2.4.0 from Desk’s override.", feedback: "An override on Desk’s PackageReference applies to Desk. It does not update the central entry used by Board."},
      {label: "Desk receives Atlas 2.4.0 and Board receives Atlas 2.3.0.", feedback: "The permitted project exception wins only in Desk. Board uses the updated subtree entry."},
      {label: "Both apps receive Charts 7.0.0 from the imported parent.", feedback: "The subtree imports the root items and changes only Atlas. The Charts version remains available to both projects."},
      {label: "Both apps must repeat the Charts entry below the import.", feedback: "The explicit import already includes that entry. A local duplicate is unnecessary."}
    ],
    correct: [2,3],
    rule: "Read the nearest central file and its imports first. A permitted `VersionOverride` on a `PackageReference` then takes precedence for that project.",
    source: {
      label: "NuGet central package management",
      url: "https://learn.microsoft.com/en-us/nuget/consume-packages/central-package-management"
    },
    tip: {
      concept: "A project override within a subtree",
      advice: "Separate imported versions, subtree changes and the exception attached to just one project.",
      prompt: "Desk and Board both import their parent’s central versions. Their subtree updates only Atlas. The root moves Charts to 7.1.0. Which version of Charts does each project use?",
      answer: "Both projects inherit Charts 7.1.0. Their different Atlas versions remain unchanged."
    }
  },
  {
    id: "xr-b32-1",
    original: "b32",
    topic: "3.5",
    skill: "Recalculate routing after a priority failover",
    level: "core",
    kind: "single",
    prompt: "Azure Front Door has a single origin group. Health probes now mark every priority 1 origin unhealthy. Assuming many independent requests at one edge, what approximate share reaches South?",
    exhibit: "Origin    Priority   Healthy   Latency   Weight\nMain         1          No       9 ms      90\nNorth        2          Yes     24 ms       3\nSouth        2          Yes     27 ms       1\nReserve      3          Yes     11 ms       6\n\nAdditional latency sensitivity   10 ms\nNo affinity, rule overrides, retries or cached responses",
    options: [
      {label: "Roughly 1 in 100 requests", feedback: "That uses the weight of the unhealthy Main origin and the lower-priority Reserve origin in the denominator."},
      {label: "Roughly 1 in 10 requests", feedback: "This includes Reserve’s weight. The healthy priority 2 group is available, so priority 3 is outside this decision."},
      {label: "Roughly 1 in 4 requests", feedback: "North and South are the highest-priority healthy origins. Both fit the latency band. South receives one of four eligible weight units."},
      {label: "Roughly 1 in 2 requests", feedback: "Two origins qualify, but their weights are different. Equal shares would require equal weights here."}
    ],
    correct: [2],
    rule: "After a priority failover, calculate shares using only healthy origins at the selected priority and inside the latency tolerance.",
    source: {
      label: "Azure Front Door origin routing",
      url: "https://learn.microsoft.com/en-us/azure/frontdoor/routing-methods"
    },
    tip: {
      concept: "A different denominator after failover",
      advice: "Cross out unavailable origins and lower priorities before adding any weights.",
      prompt: "Front Door has a healthy Main origin at priority 1 and a healthy South origin at priority 2. With no retries or special rules, what share reaches South?",
      answer: "Zero. The healthy priority 1 origin takes precedence over South."
    }
  },
  {
    id: "xr-b32-2",
    original: "b32",
    topic: "3.5",
    skill: "Explain different traffic shares at two edges",
    level: "challenge",
    kind: "single",
    prompt: "Two equally prioritized, healthy origins have weights of 4 for Blue and 1 for Green. Azure Front Door latency sensitivity is zero. For large independent samples, what approximate Green share should each edge observe?",
    exhibit: "Edge      Blue latency    Green latency\nWest          18 ms           18 ms\nEast          22 ms           21 ms\n\nThe probe readings remain fixed.\nAll requests reach origin selection with no affinity or retries.",
    options: [
      {label: "West 20%, East 100%", feedback: "At West the tie permits both origins, so Green gets one of five weight units. At East only Green has the fastest latency."},
      {label: "West 20%, East 20%", feedback: "At East the one-millisecond difference excludes Blue from the zero-tolerance set."},
      {label: "West 50%, East 100%", feedback: "West’s latency tie makes both origins eligible. The unequal weights still matter at that edge."},
      {label: "West 80%, East 0%", feedback: "That assigns Blue’s share to Green at West and overlooks Green’s speed advantage at East."}
    ],
    correct: [0],
    rule: "With zero latency sensitivity, only the fastest eligible origins remain. Equal latency lets weights decide a tie, independently at each edge.",
    source: {
      label: "Azure Front Door origin routing",
      url: "https://learn.microsoft.com/en-us/azure/frontdoor/routing-methods"
    },
    tip: {
      concept: "A traffic split that varies by edge",
      advice: "Apply the latency rule separately at each edge before using the configured weights.",
      prompt: "Front Door has two healthy peers. Blue is 22 ms with weight 4. Green is 21 ms with weight 1. How does Green’s expected share change as tolerance rises from zero to five milliseconds?",
      answer: "Blue is now inside the band too. Green’s share falls from 100% to about 20% of independent origin selections."
    }
  },
  {
    id: "xr-b34-1",
    original: "b34",
    topic: "3.8",
    skill: "Predict a workspace cleanup",
    level: "core",
    kind: "single",
    prompt: "An Azure Pipelines job reuses the same self-hosted worker. Which snapshot should the engineer expect immediately after the job’s workspace cleanup, before any checkout or scripts?",
    exhibit: "workspace:\n  clean: resources\n\nThe previous run left these three folders in Pipeline.Workspace.\n  s       Build.SourcesDirectory\n  b       Build.BinariesDirectory\n  tools   Reusable tools\n\nNo additional cleanup steps are configured.",
    options: [
      {label: "The old files in `b` are gone. Files in `s` and `tools` remain.", feedback: "This describes the outputs option. Resources targets the sources directory."},
      {label: "Old files in all three directories are gone.", feedback: "Clearing all three would require cleaning the entire workspace. The configured scope is narrower."},
      {label: "The old files in `s` and `b` are gone. Files in `tools` remain.", feedback: "Binaries are outside the sources directory. The resources setting does not remove both trees."},
      {label: "The old files in `s` are gone. Files in `b` and `tools` remain.", feedback: "The job cleans `Build.SourcesDirectory` before checkout. The other two directories are siblings outside that scope."}
    ],
    correct: [3],
    rule: "For job-level workspace cleanup, `resources` targets the source directory, `outputs` targets binaries and `all` removes the full workspace.",
    source: {
      label: "Agent workspace cleanup options",
      url: "https://learn.microsoft.com/en-us/azure/devops/pipelines/process/phases?view=azure-devops"
    },
    tip: {
      concept: "The source directory and its siblings",
      advice: "Draw the three paths under the workspace and mark which one the selected option removes.",
      prompt: "The job must discard the entire workspace, including the source directory, binaries and a sibling tool cache. Which single workspace option fits?",
      answer: "Use `workspace: { clean: all }`. All three paths are children of `Pipeline.Workspace`."
    }
  },
  {
    id: "xr-b34-2",
    original: "b34",
    topic: "3.8",
    skill: "Keep required outputs across different agents",
    level: "challenge",
    kind: "multiple",
    prompt: "A build produces an approved ZIP in `Build.BinariesDirectory`. A later deployment job sometimes cannot find it despite a shared self-hosted pool. Which two statements identify the failure mode and a reliable handoff?",
    exhibit: "Build job       Agent 04\nDeploy job      Agent 09\nDependency      Deploy waits for Build\nWorkspace       No explicit cleaning in either job\n\nThe two agents have independent disks.",
    options: [
      {label: "A shared pool can schedule dependent jobs on different machines.", feedback: "A dependency controls order. Seeing the same path string on another agent does not give it the first machine’s files."},
      {label: "Publish the ZIP as a pipeline artifact and download it in Deploy.", feedback: "A named artifact carries the approved build between agents independently of workspace reuse."},
      {label: "Adding `clean: resources` to Deploy will fetch the prior binaries.", feedback: "That cleanup removes local source files. It does not retrieve the output from Agent 04."},
      {label: "Disabling checkout in Deploy guarantees the same disk as Build.", feedback: "Checkout configuration controls source retrieval. It cannot determine which eligible worker picks up the job."},
      {label: "An empty workspace policy copies outputs to every agent in the pool.", feedback: "Leaving a directory untouched has no file-transfer behavior. The pool does not replicate local workspaces."}
    ],
    correct: [0,1],
    rule: "Workspace cleanup controls local files. When the next job needs a specific build, transfer it explicitly because its worker can change.",
    source: {
      label: "Agent workspace cleanup options",
      url: "https://learn.microsoft.com/en-us/azure/devops/pipelines/process/phases?view=azure-devops"
    },
    tip: {
      concept: "A local directory on a different worker",
      advice: "Distinguish preserving bytes on one disk from delivering them to another agent.",
      prompt: "Both Azure jobs use Agent 04. Build leaves a ZIP in `Build.BinariesDirectory`. Deploy requests `clean: outputs`. What happens to the ZIP before its first step?",
      answer: "That cleanup deletes the local binaries directory. Download the published ZIP to recover the intended build even on the same agent."
    }
  },
  {
    id: "xr-b36-1",
    original: "b36",
    topic: "3.6",
    skill: "Apply a narrow App Configuration override",
    level: "core",
    kind: "single",
    prompt: "A .NET app uses the Azure App Configuration provider. What values are loaded for `Zone`, `Limit` and `Language`, in that order?",
    exhibit: "Key             No label    depot label\nDesk:Zone       east        west\nDesk:Limit      12          8\nDesk:Language   en          de\n\n.Select(\"Desk:*\", LabelFilter.Null)\n.Select(\"Desk:Limit\", \"depot\")\n\nNo other provider overrides these values.",
    options: [
      {label: "west, 8, de", feedback: "The later selector requests a single key. It does not import the depot versions of Zone and Language."},
      {label: "east, 8, en", feedback: "The first call supplies the unlabeled values. Only Limit overlaps the second call, so only Limit is replaced."},
      {label: "east, 12, en", feedback: "This ignores the later selection of the depot Limit. For overlapping keys the later call takes precedence."},
      {label: "west, 12, de", feedback: "This changes exactly the keys the second call did not request and preserves the one it selected."}
    ],
    correct: [1],
    rule: "Read both the key filter and the label. A later selection overrides only the keys it actually loads.",
    source: {
      label: ".NET App Configuration selectors",
      url: "https://learn.microsoft.com/en-us/azure/azure-app-configuration/reference-dotnet-provider"
    },
    tip: {
      concept: "An override for one setting",
      advice: "Mark which keys match each call and change only those values in your working table.",
      prompt: "Unlabeled settings give `Desk:Zone` east and `Desk:Language` en. A later `.Select(\"Desk:*\", \"depot\")` supplies west and de. What values win?",
      answer: "Zone becomes west and Language becomes de. Both keys were supplied again by the later selector."
    }
  },
  {
    id: "xr-b36-2",
    original: "b36",
    topic: "3.6",
    skill: "Trace three overlapping selections",
    level: "challenge",
    kind: "multiple",
    prompt: "A team appends a final .NET App Configuration selection during an incident. Which two statements correctly describe the resulting settings?",
    exhibit: "Key            No label   live      incident\nTrain:Delay    10         6         2\nTrain:Color    blue       gold      absent\nTrain:Mode     absent     express   absent\n\n.Select(\"Train:*\", \"live\")\n.Select(\"Train:Delay\", \"incident\")\n.Select(\"Train:*\")\n\nAbsent means there is no entry. No other providers intervene.",
    options: [
      {label: "Delay remains 2 because its exact key outranks a wildcard.", feedback: "A later matching call can replace an earlier exact selection. The final unlabeled Delay is 10."},
      {label: "Color remains gold because only Delay was selected explicitly.", feedback: "The final wildcard selects unlabeled Color too. That call loads blue after the live value."},
      {label: "Delay is 10 because the final call selects unlabeled values.", feedback: "Omitting the label uses the unlabeled filter. The final call therefore supplies Delay after the incident selection."},
      {label: "Mode is cleared because it has no unlabeled value.", feedback: "An absent key is not a deletion. A previous value remains when no later selection supplies that key."},
      {label: "Mode remains express because no later selection supplies it.", feedback: "The live selector loads Mode. Neither of the following selections returns that key."}
    ],
    correct: [2,4],
    rule: "A `Select` call without a label uses the unlabeled filter. Later selections replace matching keys and leave earlier values in place for absent keys.",
    source: {
      label: ".NET App Configuration selectors",
      url: "https://learn.microsoft.com/en-us/azure/azure-app-configuration/reference-dotnet-provider"
    },
    tip: {
      concept: "Defaults loaded at the end",
      advice: "Expand the omitted label first, then trace each key through all three selections.",
      prompt: "Default settings supply Delay 10 and Color blue. Live selects Delay 6, Color gold and Mode express. An incident selection then supplies Delay 2 only. What values win?",
      answer: "Delay is 2, Color is gold and Mode is express. The final selection changes only Delay."
    }
  },
  {
    id: "xr-b37-1",
    original: "b37",
    topic: "5.2",
    skill: "Isolate a faulty service replica",
    level: "core",
    kind: "single",
    prompt: "Application Map shows one search API component. Operators want to compare its three replicas without adding extra components. Which Application Insights property should distinguish those replicas?",
    exhibit: "Cloud role name       search-api on all three replicas\nCloud role instance   search-api on all three replicas\nReplicas              search-a, search-b, search-c\n\nDependency correlation works.",
    options: [
      {label: "Set a different cloud role name for each replica.", feedback: "That would make one logical service look like several components and obscure the shared service identity."},
      {label: "Use the request’s operation ID as a long-lived replica identifier.", feedback: "An operation groups related telemetry for a transaction. The same replica handles many operations."},
      {label: "Give each replica a distinct cloud role instance.", feedback: "Keep search-api as the cloud role name. Instance values let operators compare members of that service."},
      {label: "Give every replica a different URL path in the request name.", feedback: "Changing request names groups operations differently. It does not supply the missing instance identity."}
    ],
    correct: [2],
    rule: "Use the cloud role name to identify the service and the cloud role instance to investigate faults within that component.",
    source: {
      label: "Application Map role names and nodes",
      url: "https://learn.microsoft.com/en-us/azure/azure-monitor/app/app-map"
    },
    tip: {
      concept: "One service with three replicas",
      advice: "Identify the component first, then compare the instances inside it.",
      prompt: "An Application Insights service named `search-api` adds a fourth replica. Which of its identifiers should match the other replicas and which should be distinct?",
      answer: "Keep the cloud role name `search-api`. Give the new replica its own role instance value."
    }
  },
  {
    id: "xr-b37-2",
    original: "b37",
    topic: "5.2",
    skill: "Repair a service map after scaling",
    level: "challenge",
    kind: "multiple",
    prompt: "Two services now emit a different cloud role name for every pod. After autoscaling, Application Map is hard to read. Which two changes preserve service grouping and replica diagnostics?",
    exhibit: "Logical service    Current role names           Role instances\nGateway            gw-01, gw-02                empty\nDelivery           dl-01, dl-02, dl-03         empty\n\nBoth services report to the same Application Insights resource.\nRequest and dependency correlation is already correct.",
    options: [
      {label: "Set one stable cloud role name per logical service.", feedback: "A Gateway role and a Delivery role preserve the service boundary as the replica count changes."},
      {label: "Put every pod under one common role named `platform`.", feedback: "One common name loses the distinction between Gateway and Delivery."},
      {label: "Replace all operation IDs whenever a call crosses services.", feedback: "Breaking correlation would undermine the dependency view and would not correct the service names."},
      {label: "Put each pod’s unique identity in cloud role instance.", feedback: "That keeps the replica available for diagnosis without turning every pod into its own component."},
      {label: "Use the deployment timestamp as every pod’s role name.", feedback: "A deployment time changes during release and may be shared by unrelated services. It is a poor logical service identifier."}
    ],
    correct: [0,3],
    rule: "Keep a stable service identity across scaling events and preserve individual worker identity in the instance property.",
    source: {
      label: "Application Map role names and nodes",
      url: "https://learn.microsoft.com/en-us/azure/azure-monitor/app/app-map"
    },
    tip: {
      concept: "Stable service names during scaling",
      advice: "Group replicas by deployed service before deciding which field should carry a changing pod identifier.",
      prompt: "Gateway scales to six pods. Delivery has three. Each service has a stable role name and each pod a distinct instance. How many logical service components should the map represent?",
      answer: "Two service components, Gateway and Delivery. The additional Gateway pods add instances within the existing Gateway component."
    }
  },
  {
    id: "xr-b39-1",
    original: "b39",
    topic: "3.2",
    skill: "Apply concurrent Classic release gates",
    level: "core",
    kind: "single",
    prompt: "A Classic release samples three gates after stabilization. The release manager lowers the incident limit as shown. Which sample first permits deployment under the stricter policy?",
    exhibit: "Old limits       Incidents ≤ 2, health ≥ 99%, policy Pass\nNew limits       Incidents ≤ 1, health ≥ 99%, policy Pass\n\nSample   Incidents    Health   Policy\n11:05        1         100%     Fail\n11:10        2         100%     Pass\n11:15        1          98%     Pass\n11:20        1          99%     Pass\n\nApproval is complete. Timeout is 11:30.",
    options: [
      {label: "11:05 when health reaches 100% with one incident", feedback: "The incident and health readings qualify. Policy must also pass in that sample."},
      {label: "11:10 when health and policy pass together", feedback: "Two incidents would have met the previous limit. The current policy allows at most one."},
      {label: "11:15 when the incident count falls back to one", feedback: "The incident count and policy qualify. Health at 98% fails, even though it passed at 11:10."},
      {label: "11:20 when all three readings meet their limits", feedback: "One incident and 99% health meet the inclusive limits. Policy passes in this same interval before timeout."}
    ],
    correct: [3],
    rule: "For Classic release gates, evaluate each sampling interval as a complete set. One failing gate prevents that interval from clearing the release.",
    source: {
      label: "Classic deployment gate evaluation",
      url: "https://learn.microsoft.com/en-us/azure/devops/pipelines/release/approvals/gates?view=azure-devops"
    },
    tip: {
      concept: "A single successful sampling interval",
      advice: "Apply the thresholds within each sample before moving to the next one.",
      prompt: "Classic gates allow two incidents, require 99% health or better and need policy approval. Policy fails at 11:05. At 11:10 policy passes, health is 100% and there are two incidents. When do gates clear?",
      answer: "11:10. Its two incidents meet the limit and the other gates pass together. The earlier sample fails policy."
    }
  },
  {
    id: "xr-b39-2",
    original: "b39",
    topic: "3.2",
    skill: "Choose a gate interval and approval order",
    level: "challenge",
    kind: "single",
    prompt: "A Classic release uses default post-deployment ordering for gates and approval. The interval must exceed the slowest typical gate response. Which option gives the shortest qualifying interval in the right order?",
    exhibit: "Gate                         Typical response\nIncident count               2 minutes\nExternal reliability review  7 minutes\n\nAvailable intervals          5, 10 or 15 minutes\nThe configured timeout allows several samples.",
    options: [
      {label: "Evaluate gates every 10 minutes, then request manual approval after they pass.", feedback: "Ten minutes is the shortest offered interval longer than seven. Default post-deployment ordering evaluates gates before asking for approval."},
      {label: "Request approval first, then evaluate gates every 10 minutes.", feedback: "Ten minutes is suitable. Prompting first describes the default pre-deployment sequence. This stage uses post-deployment ordering."},
      {label: "Evaluate gates every 5 minutes, then request manual approval after they pass.", feedback: "Five minutes is shorter than the slowest typical response. That does not meet the stated interval requirement."},
      {label: "Evaluate gates every 15 minutes, then request manual approval after they pass.", feedback: "Fifteen minutes is long enough, but ten is also sufficient and is the shortest offered qualifying interval."}
    ],
    correct: [0],
    rule: "Plan the polling interval around the slowest typical gate response. Post-deployment gates run before manual approval by default.",
    source: {
      label: "Classic deployment gate evaluation",
      url: "https://learn.microsoft.com/en-us/azure/devops/pipelines/release/approvals/gates?view=azure-devops"
    },
    tip: {
      concept: "Scheduling a Classic release check",
      advice: "Choose an interval that accommodates the slowest gate, then confirm the stage’s approval order.",
      prompt: "A Classic release team moves its gates and manual approval to pre-deployment with default ordering. What happens if the reviewer rejects the release?",
      answer: "The default pre-deployment approval runs first. A rejection stops the release before the gates need to be evaluated."
    }
  }
]
