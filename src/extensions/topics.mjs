// Standalone decisions linked to an earlier skill. Every question contains its own evidence.
export const topicExtensions = [
  {
    id: "xt-cp-portfolio",
    original: "cp-portfolio",
    topic: "1.1",
    skill: "Filter a shared GitHub project",
    level: "core",
    kind: "multiple",
    prompt: "A GitHub project tracks issues and pull requests across repositories. Priority is a single-select field and Iteration is a two-week planning field. You can read every item. Which two items appear in this filtered view?",
    exhibit: "Current iteration   Spring\nView filter         priority:P0,P1 iteration:@current\n\nItem            Type             Priority   Iteration\nfares #8        issue            P1         Spring\nmaps #4         pull request     P0         Winter\nfares #2        issue            P2         Spring\nmaps #9         pull request     P0         Spring\ntrips #6        issue            P1         Summer",
    options: [
      {label: "The issue in fares, #8", feedback: "P1 is one of the two allowed priorities. Spring also matches the current iteration."},
      {label: "The pull request in maps, #4", feedback: "P0 matches, but the Winter item falls outside the current Spring iteration."},
      {label: "The issue in fares, #2", feedback: "Spring matches. The priority filter admits P0 or P1, so it leaves out this P2 issue."},
      {label: "The pull request in maps, #9", feedback: "This P0 pull request belongs to Spring. The view accepts both issues and pull requests from any included repository."},
      {label: "The issue in trips, #6", feedback: "The repository is eligible and the priority matches. This item is assigned to Summer, a different iteration."}
    ],
    correct: [0,3],
    rule: "Comma-separated values within a field are alternatives. Filters on different project fields must all match.",
    source: {
      url: "https://docs.github.com/en/issues/planning-and-tracking-with-projects/customizing-views-in-your-project/filtering-projects",
      label: "GitHub Docs · Filtering project views"
    },
    tip: {
      concept: "Combining project field filters",
      advice: "Separate alternatives within the priority field from the time constraint. Keep every item type unless a filter excludes it.",
      prompt: "Summer becomes the current iteration. No project items or priority values change. Which item appears under the same saved filter?",
      answer: "Only trips #6 appears. The current-iteration keyword follows the planning calendar, and that issue has an eligible P1 value."
    }
  },
  {
    id: "xt-cp-recovery",
    original: "cp-recovery",
    topic: "1.2",
    skill: "Compare recovery intervals",
    level: "challenge",
    kind: "single",
    prompt: "Two outages affect the same service on different days. The report measures customer impact from the first failed request and recovery from detection. Both clocks stop at restoration. How did the second outage compare with the first?",
    exhibit: "Outage    First failure    Detected    Restored\nA         08:00            08:09       08:25\nB         08:00            08:01       08:20",
    options: [
      {label: "Impact fell by 5 min and recovery fell by 5 min.", feedback: "Both restorations are five minutes apart on the clock, but the second detection also moved eight minutes earlier."},
      {label: "Impact fell by 8 min and recovery rose by 3 min.", feedback: "The eight-minute gain belongs to detection. Customer impact fell from 25 to 20 minutes."},
      {label: "Impact fell by 5 min and recovery rose by 3 min.", feedback: "Impact went from 25 to 20 minutes. Earlier detection made the recovery interval grow from 16 to 19 minutes."},
      {label: "Impact rose by 3 min and recovery fell by 8 min.", feedback: "Three minutes is the increase in measured recovery. Customers experienced a shorter outage on the second day."}
    ],
    correct: [2],
    rule: "An earlier alert can lengthen the measured detection-to-restoration interval even when customers experience a shorter outage.",
    source: {
      url: "https://learn.microsoft.com/en-us/azure/well-architected/reliability/metrics",
      label: "Microsoft Learn · Azure reliability metrics"
    },
    tip: {
      concept: "How alert timing changes recovery metrics",
      advice: "Draw two intervals that end at restoration. Start one at customer impact and the other at detection.",
      prompt: "The monitor detects outage A four minutes earlier. The first failed request and the restoration time stay fixed. Which interval changes?",
      answer: "The interval from detection to restoration grows by four minutes. Customer impact stays the same."
    }
  },
  {
    id: "xt-cp-lost-ref",
    original: "cp-lost-ref",
    topic: "2.2",
    skill: "Recover a pre-amend map revision",
    level: "challenge",
    kind: "single",
    prompt: "A developer wants to preserve the route map immediately before a local amend. The objects are available, the reflog is unchanged and rescue is unused. Which command creates a new branch at that commit without switching branches?",
    exhibit: "git reflog show HEAD\nac2c184 HEAD@{0}  checkout to main\n12de908 HEAD@{1}  commit (amend)   Crop map\n392a8ff HEAD@{2}  commit           Full map\n7ff0c31 HEAD@{3}  commit           Import labels",
    options: [
      {label: "`git branch rescue 'HEAD@{2}'`", feedback: "This selector resolves to the full map. Creating the branch keeps a reference to it without changing the current checkout."},
      {label: "`git branch rescue 'HEAD@{1}'`", feedback: "This points to the amended crop. The original full map is one entry further back."},
      {label: "`git branch rescue 'HEAD@{3}'`", feedback: "That entry predates the full map and would preserve only the earlier label import."},
      {label: "`git branch rescue 'HEAD@{0}'`", feedback: "This anchors the current checkout on main. The reflog recorded the branch switch after the amend."}
    ],
    correct: [0],
    rule: "Reflog positions count local reference updates, including branch switches. Use the entry for the desired version while the commit is available.",
    source: {
      url: "https://git-scm.com/docs/git-reflog",
      label: "Git reference · Reflog selectors"
    },
    tip: {
      concept: "Reflog positions after a branch switch",
      advice: "Read the action beside each selector. A checkout can move HEAD even when it creates no commit.",
      prompt: "The desired commit was `HEAD@{2}`. Another checkout adds one entry to the same HEAD reflog and no entries expire. Where is that commit now?",
      answer: "It moves to `HEAD@{3}`. Verify its object ID against the earlier capture before creating the rescue branch."
    }
  },
  {
    id: "xt-cp-private-agent",
    original: "cp-private-agent",
    topic: "3.3",
    skill: "Choose an agent pool for a private test",
    level: "core",
    kind: "single",
    prompt: "An Azure pipeline must keep compilation on a Microsoft-hosted agent. Only the authorized Depot pool can reach the private endpoint used by Probe. The tools exist in both pools. Which single change meets both requirements?",
    exhibit: "pool:\n  vmImage: ubuntu-latest\njobs:\n- job: Compile\n  steps:\n  - script: ./compile\n- job: Probe\n  dependsOn: Compile\n  steps:\n  - script: ./test-private-api",
    options: [
      {label: "Replace the pipeline pool with `pool: Depot`.", feedback: "Both jobs inherit that pool. Compile would move off the hosted agent too."},
      {label: "Add `pool: Depot` to the Probe job.", feedback: "The job setting overrides the pipeline default for Probe. Compile keeps the hosted image."},
      {label: "Add `pool: Depot` to the Compile job.", feedback: "The override applies to Compile alone. Probe still runs on a hosted worker outside the private route."},
      {label: "Set a variable named `pool` to `Depot` in Probe.", feedback: "A variable needs a consumer. The job still inherits the original pool because its configuration never reads that variable."}
    ],
    correct: [1],
    rule: "An Azure Pipelines job uses the most specific pool setting that applies to it. A dependency controls when a job runs.",
    source: {
      url: "https://learn.microsoft.com/en-us/azure/devops/pipelines/yaml-schema/pool?view=azure-pipelines",
      label: "Microsoft Learn · Azure Pipelines pool syntax"
    },
    tip: {
      concept: "Job placement and network access",
      advice: "Find the command that actually opens the private connection. Trace its job’s pool before looking at credentials.",
      prompt: "A stage specifies a private pool. Its only job overrides that pool with a Microsoft-hosted image. Which worker executes the job, and how can it inherit the stage choice?",
      answer: "The job runs on the hosted image. Remove the job-level override so the stage pool applies."
    }
  },
  {
    id: "xt-cp-platform",
    original: "cp-platform",
    topic: "3.3",
    skill: "Diagnose a missing workflow control",
    level: "core",
    kind: "single",
    prompt: "A maintainer has write access and wants to start a GitHub Actions workflow manually from the Actions tab. Actions is enabled, yet the new workflow has no Run workflow button. What is missing?",
    exhibit: "Default branch    main\nNew branch        tools\nFile on tools     .github/workflows/check.yml\nFile on main      absent\nTrigger           on: workflow_dispatch\nJobs              valid and enabled",
    options: [
      {label: "A `push` trigger alongside manual dispatch on tools", feedback: "A push trigger could start automatic runs on changes. Manual dispatch still needs the definition on the default branch."},
      {label: "A workflow name that matches the filename on tools", feedback: "GitHub can show the file path when the name is omitted. Matching names cannot register a branch-only workflow for manual runs."},
      {label: "A self-hosted runner available to the repository", feedback: "Runner availability affects queued jobs. The missing manual control occurs before jobs are scheduled."},
      {label: "A copy of the dispatch workflow on the main branch", feedback: "Manual dispatch requires a workflow on the default branch. The current directory and event are already suitable."}
    ],
    correct: [3],
    rule: "Manual dispatch requires a workflow on the repository’s default branch with `workflow_dispatch` configured.",
    source: {
      url: "https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow",
      label: "GitHub Docs · Running a workflow manually"
    },
    tip: {
      concept: "Manual dispatch and the default branch",
      advice: "Separate the branch where GitHub discovers a dispatch workflow from the branch you select for a particular run.",
      prompt: "A dispatch workflow now exists on main and on an experiment branch. A maintainer wants the experiment version without changing the default branch. How can they run it?",
      answer: "Use Run workflow and choose the experiment branch, or use the GitHub CLI with `--ref` set to that branch."
    }
  },
  {
    id: "xt-cp-github-app",
    original: "cp-github-app",
    topic: "3.3",
    skill: "Retry a GitHub Check in Azure Pipelines",
    level: "challenge",
    kind: "multiple",
    prompt: "An Azure Pipelines run appears as detailed checks on a GitHub pull request. A reviewer clicks Rerun next to the failed Check Run for Verify. Which two statements describe the retry?",
    exhibit: "Integration   Azure Pipelines GitHub App\nRun           218\nCompile       succeeded\nVerify        failed after Compile\nPackage       skipped because it depends on Verify\nDocs          succeeded independently",
    options: [
      {label: "A new run number replaces 218 for this attempt.", feedback: "Retrying one failed check keeps the original run number. Rerunning all checks would start a new run."},
      {label: "The retry keeps run 218 and its original YAML.", feedback: "An individual check retry uses the source and configuration captured for the original run."},
      {label: "The successful Docs job runs again with Verify.", feedback: "Docs succeeded independently. The failed job and its downstream work are the retry candidates."},
      {label: "Compile must run again before Verify can retry.", feedback: "Compile is a successful upstream dependency. The retry can reuse that success."},
      {label: "Package can run if the retried Verify succeeds.", feedback: "Package depends on the failed job. The retry includes downstream work once its conditions are met."}
    ],
    correct: [1,4],
    rule: "A failed GitHub Check can retry the Azure Pipelines run that produced it. Successful independent jobs stay complete.",
    source: {
      url: "https://learn.microsoft.com/en-us/azure/devops/pipelines/repos/github?view=azure-devops",
      label: "Microsoft Learn · Azure Pipelines GitHub Checks"
    },
    tip: {
      concept: "Retry scope for GitHub Checks",
      advice: "Distinguish a retry of one failed check from a new run of every check. Follow dependencies downstream from the failure.",
      prompt: "The team wants every job to run again under a fresh Azure Pipelines run number. Which GitHub Checks action should it use?",
      answer: "Choose Rerun all checks. Retrying one failed check or only the failing checks keeps the earlier run number."
    }
  },
  {
    id: "xt-cp-rolling",
    original: "cp-rolling",
    topic: "3.5",
    skill: "Calculate rolling update capacity",
    level: "challenge",
    kind: "single",
    prompt: "A Kubernetes Deployment begins a controlled update with seven healthy replicas and enough capacity. Ignore unrelated failures and terminating Pods. How many Pods must stay available, and how many may run in total?",
    exhibit: "replicas: 7\nstrategy:\n  type: RollingUpdate\n  rollingUpdate:\n    maxUnavailable: 25%\n    maxSurge: 25%",
    options: [
      {label: "At least 5 available, up to 8 total", feedback: "This rounds the unavailable allowance up and the surge allowance down. Kubernetes applies the opposite rounding rules."},
      {label: "At least 6 available, up to 8 total", feedback: "The availability floor is right. The surge of 1.75 rounds up to two extra Pods."},
      {label: "At least 6 available, up to 9 total", feedback: "One Pod may be unavailable because the allowance rounds down. Surge rounds up to two, giving a ceiling of nine."},
      {label: "At least 5 available, up to 9 total", feedback: "The surge allowance is two. The unavailable allowance rounds down to one, so the floor is six."}
    ],
    correct: [2],
    rule: "For percentage limits, round `maxUnavailable` down and `maxSurge` up before subtracting or adding to the desired replica count.",
    source: {
      url: "https://kubernetes.io/docs/concepts/workloads/controllers/deployment/",
      label: "Kubernetes · Rolling update strategy"
    },
    tip: {
      concept: "Rolling update rounding rules",
      advice: "Calculate both percentages from the desired count. Apply the rounding rule for each limit separately.",
      prompt: "A dashboard counts ten Pods during the same rollout. Two are terminating. Why can this fit a surge budget of two?",
      answer: "Only eight Pods are still active in that snapshot. Terminating Pods can remain visible and consume resources during their grace period."
    }
  },
  {
    id: "xt-cp-flaky",
    original: "cp-flaky",
    topic: "3.8",
    skill: "Identify the scope of a flaky test record",
    level: "core",
    kind: "single",
    prompt: "Azure Pipelines uses system detection for flaky tests. A VSTest case fails, then passes on the automatic rerun within the same task. Which other test execution shares that new flaky classification?",
    exhibit: "Project     Transit\nRepository  FareService\nBranch      main\nPipeline    Quick\nTest case   PriceRules.Weekend",
    options: [
      {label: "The same test in Nightly on main", feedback: "The status belongs to this test on this branch. Other pipelines running it on main can use the same record."},
      {label: "The same test in Quick on release", feedback: "Quick is the same pipeline, but release has a different branch history for this test."},
      {label: "Another PriceRules test in Quick on main", feedback: "The test suite name is shared. The failure and rerun identify one test case within it."},
      {label: "PriceRules.Holiday in Nightly on release", feedback: "Both the test case and the branch differ. This combination has its own record."}
    ],
    correct: [0],
    rule: "Azure Pipelines can share a flaky classification across pipelines for the same test and branch.",
    source: {
      url: "https://learn.microsoft.com/en-us/azure/devops/pipelines/test/flaky-test-management?view=azure-devops",
      label: "Microsoft Learn · Flaky test management"
    },
    tip: {
      concept: "Sharing a flaky test record",
      advice: "Match the test case and repository branch. The pipeline name alone does not determine which runs share the evidence.",
      prompt: "The team wants to track intermittent results while still allowing them to fail the build. Which reporting approach fits?",
      answer: "Keep the flaky label for troubleshooting and leave exclusion from the failure calculation disabled. Review the failed attempts while fixing the test."
    }
  },
  {
    id: "xt-cp-classic",
    original: "cp-classic",
    topic: "3.8",
    skill: "Preserve Classic build settings",
    level: "challenge",
    kind: "multiple",
    prompt: "A team exports a Classic build and creates a separate YAML pipeline. It needs to preserve the build configuration and Monday start time. Which two changes complete the migration at the fixed offset shown?",
    exhibit: "Organization time     UTC+02 throughout this exercise\nClassic schedule      Monday 01:30 local\nClassic UI variable   Flavor = Express, nonsecret\nYAML step             ./pack --flavor $(Flavor)\nNew pipeline          no variables or UI schedules\nSchedule              always: true, one weekly cron",
    options: [
      {label: "Enter `30 1 * * Mon` for the YAML schedule.", feedback: "This starts at 01:30 UTC. Local time would be 03:30 in this organization."},
      {label: "Keep Flavor only in the Classic pipeline editor.", feedback: "The new definition cannot read variables merely because the old Classic definition still has them."},
      {label: "Define `Flavor` as `Express` in the YAML pipeline.", feedback: "Restoring the original UI variable supplies the value consumed by the packaging command."},
      {label: "Enter `30 23 * * Sun` for the YAML schedule.", feedback: "Subtracting two hours crosses midnight. Sunday at 23:30 UTC matches Monday at 01:30 local."},
      {label: "Enter `30 23 * * Mon` for the YAML schedule.", feedback: "The hour is correct. Monday at 23:30 UTC moves this run to Tuesday in local time."}
    ],
    correct: [2,3],
    rule: "Review UI-defined variables and local schedules during migration. Azure YAML cron expressions use UTC, so the weekday can change.",
    source: {
      url: "https://learn.microsoft.com/en-us/azure/devops/pipelines/release/from-classic-pipelines?view=azure-devops",
      label: "Microsoft Learn · Classic to YAML migration"
    },
    tip: {
      concept: "Migrating a local build schedule",
      advice: "Translate the entire timestamp to UTC, including the weekday. List every Classic UI variable the exported tasks still read.",
      prompt: "A Friday 06:00 UTC schedule matches 08:00 local at UTC+02. The local offset changes to UTC+03. When will the unchanged run start locally?",
      answer: "It starts at 09:00 on Friday. To maintain 08:00 at the new offset, the team would need a 05:00 UTC schedule."
    }
  },
  {
    id: "xt-cp-param-secure",
    original: "cp-param-secure",
    topic: "3.9",
    skill: "Pass a structured Bicep input",
    level: "core",
    kind: "single",
    prompt: "A Bicep module needs sensitive connection values in one parameter. Callers must pass the list without serializing it to text. Azure must hide the value in normal deployment history. Which declaration and input fit?",
    exhibit: "Input            a list of three sensitive strings\nCaller format    native Bicep values\nDebug logging    disabled",
    options: [
      {label: "Use `@secure()` on an array and pass the list directly.", feedback: "The secure decorator accepts strings and objects. Applying it to an array is invalid."},
      {label: "Use `@sealed()` on an object containing the list.", feedback: "Sealing concerns type validation. It does not mark the parameter value as sensitive."},
      {label: "Use `@secure()` on a string containing JSON text.", feedback: "A secure string can hold encoded data, but the caller would have to serialize the list."},
      {label: "Use `@secure()` on an object containing the list.", feedback: "The secure object protects its value in ordinary deployment history and lets the caller supply a nested array."}
    ],
    correct: [3],
    rule: "Bicep supports secure string and object parameters. An object can carry a nested list while preserving its structure.",
    source: {
      url: "https://learn.microsoft.com/en-us/azure/azure-resource-manager/bicep/parameters",
      label: "Microsoft Learn · Secure Bicep parameters"
    },
    tip: {
      concept: "Sensitive structured parameters",
      advice: "Check the outer parameter type first. Decide whether callers can provide an object or must encode a value as text.",
      prompt: "A module accepts a secure object and writes one of its values into a resource tag. Where could that value still become visible?",
      answer: "Readers of the resource’s tags can see the copied value. Pass sensitive fields only to properties intended for secrets."
    }
  },
  {
    id: "xt-cp-triage",
    original: "cp-triage",
    topic: "4.1",
    skill: "Distinguish GitHub label permissions",
    level: "core",
    kind: "single",
    prompt: "A volunteer has only Triage in a private GitHub organization repository. A customer opened an issue. Which request can the volunteer handle without another grant?",
    exhibit: "Existing issue label    timetable\nRequested new label     platform-change\nCode changes            none planned",
    options: [
      {label: "Create the new platform-change label.", feedback: "Creating a label changes the repository’s shared definitions. Triage can work with labels that already exist."},
      {label: "Apply the timetable label to the issue.", feedback: "Triage can apply or remove an existing label on someone else’s issue without a grant to push code."},
      {label: "Rename the timetable label in the repository.", feedback: "Renaming edits the shared definition. That is a different permission from applying the label to one issue."},
      {label: "Delete the timetable label from the repository.", feedback: "Deleting the definition affects all its uses. Removing it from one issue would stay within this role."}
    ],
    correct: [1],
    rule: "Distinguish applying a label to an issue from creating, editing or deleting the shared definition.",
    source: {
      url: "https://docs.github.com/en/organizations/managing-user-access-to-your-organizations-repositories/managing-repository-roles/repository-roles-for-an-organization",
      label: "GitHub Docs · Repository role permissions"
    },
    tip: {
      concept: "Issue actions and shared label definitions",
      advice: "Identify which object changes. A label assignment belongs to an issue, while its definition belongs to the repository.",
      prompt: "The volunteer finds two reports of the same problem from different customers. How can they handle the duplicate with Triage?",
      answer: "They can mark one issue as a duplicate of the other. The role also allows them to close the redundant issue."
    }
  },
  {
    id: "xt-cp-contract",
    original: "cp-contract",
    topic: "4.1",
    skill: "Scope project access for an external reviewer",
    level: "core",
    kind: "single",
    prompt: "An external reviewer can read the fares repository but cannot open the private GitHub organization project that tracks its issues. The owner wants read-only project access without adding the reviewer as an organization member. What should the owner do?",
    exhibit: "Reviewer         outside collaborator on fares\nPrivate project  Timetable\nProject access   none\nOther grants     none\nPolicy           direct project invitations permitted",
    options: [
      {label: "Invite the reviewer directly to Timetable with Read.", feedback: "An existing outside collaborator on a repository in this organization can be invited individually. Project Read permits viewing."},
      {label: "Grant the reviewer Maintain on the fares repository.", feedback: "A repository role controls activity in fares. It does not grant access to this separate private project."},
      {label: "Add the reviewer to a team with project Read.", feedback: "GitHub teams require organization membership. The reviewer must remain outside the organization."},
      {label: "Invite the reviewer directly to Timetable with Write.", feedback: "A direct invitation works, but Write also allows edits. The approved scope permits viewing only."}
    ],
    correct: [0],
    rule: "Project and repository access are separate. An organization can invite an existing outside collaborator to its project directly.",
    source: {
      url: "https://docs.github.com/en/issues/planning-and-tracking-with-projects/managing-your-project/managing-access-to-your-projects",
      label: "GitHub Docs · Managing project access"
    },
    tip: {
      concept: "Outside collaborators on private projects",
      advice: "Check existing collaboration first. Choose the narrowest project role and preserve the boundary around organization membership.",
      prompt: "The project also tracks issues in a private payroll repository. The reviewer has no access to payroll. What can they see of those items after receiving project Read?",
      answer: "Project Read leaves the payroll repository’s restrictions in place. The reviewer cannot read those private issues through the project."
    }
  },
  {
    id: "xt-cp-multi-cloud",
    original: "cp-multi-cloud",
    topic: "4.3",
    skill: "Prioritize findings using workload context",
    level: "core",
    kind: "multiple",
    prompt: "The security desk prioritizes code findings linked to active production workloads. It must also document the coverage of connected repositories. Which two actions does this evidence support?",
    exhibit: "Defender for Cloud · DevOps security review\n\nGitHub · fares      one finding linked to a running production image\nAzure Repos · maps  four findings, deployment links unverified\nGitHub · signs      expected repository absent from Inventory",
    options: [
      {label: "Send the fares finding for production impact review.", feedback: "The running image connects this finding to production. Engineers should verify the impact and plan the fix."},
      {label: "Put maps first because it has four times as many findings.", feedback: "A finding count alone does not establish a production link. Investigate where the affected artifacts run."},
      {label: "Report signs as covered with no open findings.", feedback: "An absent inventory entry supplies no evidence of scan coverage. Zero visible results could reflect missing discovery."},
      {label: "Classify every maps finding as limited to development.", feedback: "The deployment links are unknown. The evidence cannot establish which environment uses the affected code."},
      {label: "Verify the connector scope and discovery for signs.", feedback: "Establish whether the connector can discover signs before drawing conclusions about its findings."}
    ],
    correct: [0,4],
    rule: "Use deployment context to prioritize a known finding. Verify inventory coverage before interpreting a missing result.",
    source: {
      url: "https://learn.microsoft.com/en-us/azure/defender-for-cloud/defender-for-devops-introduction",
      label: "Microsoft Learn · Defender for Cloud DevOps security"
    },
    tip: {
      concept: "Coverage and production relevance",
      advice: "Check which repositories are visible, then trace the affected artifacts into their deployed environments.",
      prompt: "A missing repository appears in inventory after the connector is corrected, but its dependency scan has never run. What can the security report claim?",
      answer: "Discovery is confirmed. Dependency coverage is still unverified until the relevant scanner runs and its results are available."
    }
  },
  {
    id: "xt-cp-availability",
    original: "cp-availability",
    topic: "5.1",
    skill: "Verify the content of a health page",
    level: "core",
    kind: "single",
    prompt: "An Application Insights standard availability test expects HTTP 200 from a public page. A maintenance page also returns 200. Which Content match value makes the test pass only for the healthy response shown?",
    exhibit: "Healthy body       Ticket desk READY for bookings\nMaintenance body   Ticket desk PAUSED for maintenance\nExpected status    200 in both cases",
    options: [
      {label: "Desk name · `Ticket desk`", feedback: "Both bodies contain these words, so the maintenance page would still pass."},
      {label: "Lowercase phrase · `ready for bookings`", feedback: "Content matching is case-sensitive. The healthy body uses uppercase READY."},
      {label: "First word in capitals · `READY for bookings`", feedback: "This exact substring occurs in the healthy body alone. It distinguishes two responses that have the same HTTP status."},
      {label: "Wildcard pattern · `READY*bookings`", feedback: "A standard test treats the match as plain text. The asterisk cannot stand for the intervening words."}
    ],
    correct: [2],
    rule: "A standard availability test can check a case-sensitive response marker alongside the expected status code.",
    source: {
      url: "https://learn.microsoft.com/en-us/azure/azure-monitor/app/availability",
      label: "Microsoft Learn · Standard availability tests"
    },
    tip: {
      concept: "A successful status with the wrong body",
      advice: "Compare the response bodies character by character. Choose a stable marker that only the working page returns.",
      prompt: "A copy edit changes READY to Ready on the healthy page while the test still expects uppercase READY. Why might the test alert, and how can the team reduce future noise?",
      answer: "The changed case breaks the exact match. Use a stable health marker independent of marketing copy and update the test to match it."
    }
  },
  {
    id: "xt-cp-pods",
    original: "cp-pods",
    topic: "5.1",
    skill: "Predict which container logs arrive",
    level: "challenge",
    kind: "single",
    prompt: "An AKS cluster collects both container streams into ContainerLogV2. The ConfigMap excerpt is active and there are no other filters. A pod in each namespace writes once to each stream. Which pair of records reaches the workspace?",
    exhibit: "[log_collection_settings.stdout]\n  enabled = true\n  exclude_namespaces = [\"fares\"]\n[log_collection_settings.stderr]\n  enabled = true\n  exclude_namespaces = [\"maps\"]\n\nNamespaces    fares, maps",
    options: [
      {label: "Only stdout from fares and stderr from maps", feedback: "These are the two excluded combinations. Each namespace list removes the named stream."},
      {label: "Both stdout and stderr from fares only", feedback: "The fares exclusion applies to stdout. Its stderr remains eligible and maps still contributes stdout."},
      {label: "Both stdout and stderr from maps only", feedback: "The maps exclusion applies to stderr. Its stdout remains eligible and fares still contributes stderr."},
      {label: "Only stderr from fares and stdout from maps", feedback: "The stdout rule excludes fares alone. The stderr rule excludes maps alone, leaving one record from each namespace."}
    ],
    correct: [3],
    rule: "Apply namespace exclusions separately to the stdout and stderr sections of the Container insights ConfigMap.",
    source: {
      url: "https://learn.microsoft.com/en-us/azure/azure-monitor/containers/kubernetes-data-collection-configmap",
      label: "Microsoft Learn · Container log filtering"
    },
    tip: {
      concept: "Per-stream namespace filtering",
      advice: "Follow each message through the section named for its stream. Treat the two exclusion lists independently.",
      prompt: "The team removes fares from the stdout exclusion list. Can a query now recover stdout emitted by fares last week while the exclusion was active?",
      answer: "The change affects future collection. Earlier excluded records never reached this workspace, so a query there cannot recover them."
    }
  },
  {
    id: "xt-cp-markdown-link",
    original: "cp-markdown-link",
    topic: "1.3",
    skill: "Embed an image in a portable guide",
    level: "challenge",
    kind: "single",
    prompt: "A team wants the diagram inline on GitHub and in a local Markdown preview after renaming the repository. The preview resolves paths from the guide file and treats a leading slash as the machine root. Which Markdown expression works in both?",
    exhibit: "Repository files\n  docs/guide/start.md     current file\n  docs/media/route.png    diagram",
    options: [
      {label: "Link to sibling folder · `[Route](../media/route.png)`", feedback: "The path reaches the file, but ordinary Markdown link syntax displays a clickable label instead of the image."},
      {label: "Image in sibling folder · `![Route](../media/route.png)`", feedback: "The exclamation mark embeds the image. Moving up from guide reaches docs, where the media directory lives."},
      {label: "Image in child folder · `![Route](./media/route.png)`", feedback: "This looks for a media directory inside guide. The two directories are siblings."},
      {label: "Image from root · `![Route](/docs/media/route.png)`", feedback: "GitHub can resolve this at the repository root. The local preview starts at the machine root and misses the cloned file."}
    ],
    correct: [1],
    rule: "A portable inline image needs both Markdown image syntax and a path resolved from the document’s directory.",
    source: {
      url: "https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax",
      label: "GitHub Docs · Relative links and images"
    },
    tip: {
      concept: "Portable image references",
      advice: "Start at the folder containing the Markdown file. Trace each path segment, then check whether the syntax embeds the image.",
      prompt: "The document moves from `docs/guide/start.md` to `docs/start.md` and the diagram stays at `docs/media/route.png`. What should the local image path become?",
      answer: "Use `media/route.png` or `./media/route.png`. The document is now directly beside the media folder."
    }
  },
  {
    id: "xt-cp-api-response",
    original: "cp-api-response",
    topic: "1.3",
    skill: "Describe a JSON response array",
    level: "challenge",
    kind: "single",
    prompt: "An OpenAPI 3.1 operation returns a JSON array. Empty results are valid and every element, when present, must match the existing Station schema. Which line belongs at the blank?",
    exhibit: "responses:\n  \"200\":\n    description: Matching stations\n    content:\n      application/json:\n        schema:\n          type: array\n          ___",
    options: [
      {label: "`contains: { $ref: \"#/components/schemas/Station\" }`", feedback: "By default, `contains` requires at least one matching value. It would reject the empty result and allow other elements to differ."},
      {label: "`prefixItems: [{ $ref: \"#/components/schemas/Station\" }]`", feedback: "This constrains the first position only. The remaining elements have no matching requirement."},
      {label: "`example: [{ $ref: \"#/components/schemas/Station\" }]`", feedback: "An example illustrates data. It cannot impose a validation rule on each element of the response."},
      {label: "`items: { $ref: \"#/components/schemas/Station\" }`", feedback: "With no prefix rules, `items` applies the referenced schema to every element. The empty array still satisfies this rule."}
    ],
    correct: [3],
    rule: "For an array of one model type, put the element schema under `items`. Set a separate minimum length if the API requires a nonempty result.",
    source: {
      url: "https://spec.openapis.org/oas/v3.1.1.html",
      label: "OpenAPI Specification 3.1.1 · Schema objects"
    },
    tip: {
      concept: "Element contracts in JSON arrays",
      advice: "Distinguish every element, one matching element and one example. Check the empty-array case as well.",
      prompt: "The contract now requires at least one Station in every response. Which constraint goes beside `type: array` and `items`?",
      answer: "Add `minItems: 1` to the array schema. The element rule still checks every returned station."
    }
  },
  {
    id: "xt-cp-range-read",
    original: "cp-range-read",
    topic: "2.2",
    skill: "Read a Git range through a merge",
    level: "challenge",
    kind: "single",
    prompt: "A release engineer runs `git log main..release` against this complete history. No path or first-parent filter is applied. Which set of commits appears, ignoring order?",
    exhibit: "Commit   Parents\nA        none\nB        A\nC        B\nD        B\nM        C and D\nE        M\nF        C\n\nmain points to F\nrelease points to E",
    options: [
      {label: "C, M and E", feedback: "C is reachable from F and therefore excluded. The merge also brings D into the release history."},
      {label: "M and E only", feedback: "This misses the second parent of M. Ordinary history traversal follows both parents, including D."},
      {label: "D, M and E", feedback: "Release reaches E, M, C, D, B and A. Removing the history visible from F leaves D, M and E."},
      {label: "D, M, E and F", feedback: "F belongs only to main. A symmetric difference would include F, while this directional range excludes it."}
    ],
    correct: [2],
    rule: "A two-dot log range walks the right side through every parent and removes everything reachable from the left side.",
    source: {
      url: "https://git-scm.com/docs/gitrevisions",
      label: "Git reference · Revision ranges"
    },
    tip: {
      concept: "Two-dot ranges through merge commits",
      advice: "List the ancestors of both tips, including the tips themselves. Follow each parent at a merge before subtracting the left set.",
      prompt: "The team now merges release into main with a merge commit. Neither branch gets further changes. What should `git log main..release` return?",
      answer: "The range is empty. Every commit reachable from release is now also reachable from main."
    }
  },
  {
    id: "xt-cp-worktree-hotfix",
    original: "cp-worktree-hotfix",
    topic: "2.2",
    skill: "Try a repair in a separate checkout",
    level: "challenge",
    kind: "single",
    prompt: "The stable branch is already checked out with uncommitted changes. A developer needs a separate directory at its last commit, on a new branch named hotfix. The original checkout must stay untouched. Which command does both in one step?",
    exhibit: "Current branch    stable\nNew branch        hotfix does not exist\nTarget path       ../repair does not exist",
    options: [
      {label: "`git worktree add -b hotfix ../repair stable`", feedback: "The new worktree checks out a fresh branch starting at the stable commit. The original edits stay in their own working tree."},
      {label: "`git worktree add ../repair stable`", feedback: "The stable branch is already checked out. Git normally refuses to check out that same branch a second time."},
      {label: "`git worktree add --detach ../repair stable`", feedback: "This creates a directory at the right commit but leaves HEAD detached. The requested branch is missing."},
      {label: "`git branch --no-track hotfix stable`", feedback: "This creates a branch at the desired commit. A separate working directory still needs to be added."}
    ],
    correct: [0],
    rule: "A new linked worktree can start a fresh branch at a committed revision while the original checkout keeps its local edits.",
    source: {
      url: "https://git-scm.com/docs/git-worktree",
      label: "Git reference · Worktree add"
    },
    tip: {
      concept: "Branch identity in linked worktrees",
      advice: "Check the start commit, whether the branch already exists and which branch each working directory will have checked out.",
      prompt: "The repair team only needs to build and inspect a historical tag in a temporary directory. They plan no commits. How can they avoid creating a branch?",
      answer: "Create a detached worktree at the tag, for example `git worktree add --detach ../inspect v4.2`."
    }
  },
  {
    id: "xt-cp-calver",
    original: "cp-calver",
    topic: "3.1",
    skill: "Apply the release clock to a calendar version",
    level: "challenge",
    kind: "single",
    prompt: "The release system assigns calendar versions at publication time in UTC. The last published tag was `2026.02.4`. Which tags should it assign to the next two releases in order?",
    exhibit: "Policy    YYYY.0M.MICRO, month padded to two digits\nCounter   start at zero each UTC month, then add one\nRelease A 2026-03-01 01:15 UTC+02\nRelease B 2026-03-01 02:05 UTC+02",
    options: [
      {label: "`2026.03.0` then `2026.03.1`", feedback: "These tags use the local date for both releases. A still belongs to February in UTC."},
      {label: "`2026.02.5` then `2026.03.0`", feedback: "A publishes at 23:15 UTC on February 28. B publishes at 00:05 UTC on March 1 and starts a fresh counter."},
      {label: "`2026.02.5` then `2026.03.6`", feedback: "The month conversion is right, but the stated policy resets the counter when the UTC month changes."},
      {label: "`2026.02.4` then `2026.03.0`", feedback: "The first tag would repeat the last published value. A is another February release and needs the next counter."}
    ],
    correct: [1],
    rule: "Apply the release policy’s time zone first. Use the resulting calendar period to decide whether to advance or reset the counter.",
    source: {
      url: "https://calver.org/",
      label: "CalVer · Calendar version components"
    },
    tip: {
      concept: "Version rollover across time zones",
      advice: "Convert publication time to the agreed clock before reading the date. Counter resets come from the project’s release policy.",
      prompt: "A project publishes a hotfix on January 1, 2027 at 00:30 local in UTC+02. The latest tag is `2026.12.2` and each new UTC month starts at zero. What tag follows?",
      answer: "Use `2026.12.3`. The hotfix publishes on December 31 at 22:30 UTC, still within the December release series."
    }
  },
  {
    id: "xt-cp-result-merge",
    original: "cp-result-merge",
    topic: "3.2",
    skill: "Count test runs across publishing tasks",
    level: "challenge",
    kind: "single",
    prompt: "An Azure pipeline publishes three disjoint sets of valid JUnit files. Each row is a separate `PublishTestResults@2` task invocation. How many test runs are created in total?",
    exhibit: "Task        Matched files    mergeTestResults\nServices    100              false\nClients     101              false\nSmoke         4              true",
    options: [
      {label: "102 runs", feedback: "Services creates 100 separate runs. Clients exceeds 100 files and merges into one. Smoke explicitly merges the last four into one."},
      {label: "3 runs", feedback: "Exactly 100 files is still within the separate-run limit. Services creates 100 runs by itself."},
      {label: "202 runs", feedback: "This treats all 101 client files as separate runs. The task combines them once that invocation exceeds 100 files."},
      {label: "105 runs", feedback: "This adds four Smoke runs to the other 101. Smoke explicitly combines its four files into a single run."}
    ],
    correct: [0],
    rule: "Apply the file-count rule separately to each task invocation. A set larger than 100 files merges even when `mergeTestResults` is false.",
    source: {
      url: "https://learn.microsoft.com/en-us/azure/devops/pipelines/tasks/reference/publish-test-results-v2?view=azure-pipelines",
      label: "Microsoft Learn · Publish Test Results task"
    },
    tip: {
      concept: "Counting published test runs",
      advice: "For each invocation, check explicit merging and the file count. Add the resulting run counts only after evaluating each task.",
      prompt: "A team splits 120 valid files into two separate invocations with 60 files each. Both set `mergeTestResults` to false. How many runs are created?",
      answer: "Each invocation stays below the forced merge threshold. The two sets produce 60 runs each, or 120 in total."
    }
  },
  {
    id: "xt-cp-matrix-finish",
    original: "cp-matrix-finish",
    topic: "3.3",
    skill: "Predict matrix cancellation",
    level: "challenge",
    kind: "multiple",
    prompt: "Consider separate executions of this GitHub Actions matrix. In each, one row fails while all others are queued or running. Which two statements correctly predict the effect of the first failure?",
    exhibit: "jobs:\n  check:\n    runs-on: ubuntu-latest\n    continue-on-error: ${{ matrix.preview }}\n    strategy:\n      fail-fast: true\n      matrix:\n        include:\n          - { channel: stable, preview: false }\n          - { channel: old, preview: false }\n          - { channel: next, preview: true }\n    # test steps omitted",
    options: [
      {label: "A failure on `next` cancels the queued `stable` row.", feedback: "The `next` row tolerates failure. It does not trigger cancellation of the other matrix jobs."},
      {label: "A failure on `stable` triggers cancellation of `old`.", feedback: "Stable is a required row. Its failure activates the matrix-wide cancellation policy for unfinished jobs."},
      {label: "A failure on `next` allows the other rows to continue.", feedback: "The expression gives `next` a true `continue-on-error` value. Other rows may finish even with fail-fast enabled."},
      {label: "A failure on `old` leaves a running `next` row protected.", feedback: "The preview setting allows `next` itself to fail. It does not shield that row from a required sibling’s failure."},
      {label: "A failure on `stable` is tolerated because `next` is optional.", feedback: "The expression is evaluated for each row. Stable has preview set to false and its failure still matters."}
    ],
    correct: [1,2],
    rule: "A row that allows errors can fail without cancelling siblings. A required row’s failure activates `fail-fast` across the matrix.",
    source: {
      url: "https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax",
      label: "GitHub Docs · Matrix failure handling"
    },
    tip: {
      concept: "Tolerated failures and sibling cancellation",
      advice: "Evaluate the failing row’s own error policy first. Then apply the cancellation setting to any unfinished siblings.",
      prompt: "The team disables fail-fast and keeps the existing preview expression. All required rows pass and the preview row alone fails. How does that affect the workflow result?",
      answer: "The preview row’s failure is tolerated. With no other failures, it does not make the workflow fail."
    }
  },
  {
    id: "xt-cp-schedule-shadow",
    original: "cp-schedule-shadow",
    topic: "3.4",
    skill: "Identify the active Azure schedule",
    level: "challenge",
    kind: "single",
    prompt: "An Azure DevOps Services pipeline has a UI schedule and a YAML schedule for the same time. Both would be eligible tonight. The Audit stage has no other conditions. How many scheduled runs start, and what happens to Audit?",
    exhibit: "Pipeline UI\n  Nightly at 02:00 UTC on main, always run\n\nYAML schedule on main\n  cron: '0 2 * * *'\n  displayName: Nightly\n  always: true\n\nAudit stage\n  condition: eq(variables['Build.CronSchedule.DisplayName'], 'Nightly')",
    options: [
      {label: "Two runs start. Audit runs in both.", feedback: "The schedules do not accumulate. The UI controls scheduling while its entry exists."},
      {label: "Two runs start. Only the YAML trigger runs Audit.", feedback: "The name check would distinguish these sources, but the UI schedule prevents the YAML trigger from starting a second run."},
      {label: "One run starts. Audit runs because the times match.", feedback: "The display name comes from a triggering YAML schedule. A matching time in the UI does not populate that variable."},
      {label: "One run starts. The Audit stage is skipped.", feedback: "Only the UI schedule fires. The YAML cron display name is unset, so the comparison with Nightly fails."}
    ],
    correct: [3],
    rule: "A UI schedule overrides YAML schedules. Only a run triggered by YAML cron receives its `Build.CronSchedule.DisplayName`.",
    source: {
      url: "https://learn.microsoft.com/en-us/azure/devops/pipelines/process/scheduled-triggers?view=azure-devops",
      label: "Microsoft Learn · Azure scheduled triggers"
    },
    tip: {
      concept: "Schedule precedence and the cron display name",
      advice: "Find which schedule actually started the run before evaluating the stage condition. Matching times alone do not set a cron name.",
      prompt: "The last UI schedule is removed and a push activates the YAML schedule. A maintainer manually queues a run at 02:00. What happens to Audit in that manual run?",
      answer: "Audit stays skipped. The manual run has no triggering YAML cron display name, even at the scheduled time."
    }
  },
  {
    id: "xt-cp-ordered-releases",
    original: "cp-ordered-releases",
    topic: "3.6",
    skill: "Predict the next deployment",
    level: "core",
    kind: "single",
    prompt: "An Azure Pipelines environment has an exclusive lock check. Three runs of the same pipeline and branch reach one deployment stage. Which waiting runs remain eligible when the current holder finishes?",
    exhibit: "Stage            Release\nEnvironment      production\nlockBehavior     omitted at every level\nRun 44           currently deploying\nRun 45           waiting for the lock\nRun 46           newest and waiting for the lock\nOther checks     passed",
    options: [
      {label: "Only run 45 because it arrived first.", feedback: "A waiting run has no first-arrival guarantee under the default policy. The newer eligible run takes precedence."},
      {label: "Both runs, one after the other.", feedback: "This would preserve all waiting runs. It requires the sequential policy on the protected deployment."},
      {label: "Only run 46 because it is the latest.", feedback: "An existing exclusive lock uses `runLatest` when no behavior is specified. The newest waiter remains eligible."},
      {label: "Both runs, at the same time.", feedback: "An exclusive lock allows one deployment at a time for this resource. A policy determines which waiters proceed."}
    ],
    correct: [2],
    rule: "An existing exclusive resource lock defaults to `runLatest`. Choose the queue policy deliberately when every intermediate deployment matters.",
    source: {
      url: "https://learn.microsoft.com/en-us/azure/devops/pipelines/process/approvals?view=azure-devops",
      label: "Microsoft Learn · Exclusive lock checks"
    },
    tip: {
      concept: "Choosing among waiting deployments",
      advice: "Identify the current lock holder and the waiting runs. Determine the default queue policy before predicting which waiter can proceed.",
      prompt: "The environment uses an exclusive lock, and every run must apply a distinct database migration. What risk does the default behavior introduce?",
      answer: "A newer waiting run can supersede an older required migration. Use sequential behavior or make the later deployment safely include all earlier migrations."
    }
  },
  {
    id: "xt-cp-batch-math",
    original: "cp-batch-math",
    topic: "3.9",
    skill: "Fit deployment batches into a time budget",
    level: "challenge",
    kind: "single",
    prompt: "A Bicep loop deploys 13 instances. Instances in each batch start together. Ignore any overhead beyond the final validation. What is the smallest batch size that meets the maintenance window?",
    exhibit: "Maintenance window     14 minutes\nEach instance          3 minutes\nFinal validation       2 minutes after all instances finish\nOther dependencies     none",
    options: [
      {label: "`@batchSize(3)`", feedback: "Five batches need 15 minutes. Adding the final validation takes the operation to 17 minutes."},
      {label: "`@batchSize(4)`", feedback: "Four batches of 4, 4, 4 and 1 take 12 minutes. Validation brings the total to 14, and a smaller size would exceed the window."},
      {label: "`@batchSize(5)`", feedback: "Three batches and validation take 11 minutes. A smaller batch still meets the 14-minute deadline."},
      {label: "`@batchSize(7)`", feedback: "Two batches and validation finish in eight minutes. The team can meet its deadline with fewer simultaneous deployments."}
    ],
    correct: [1],
    rule: "Subtract fixed work from the time budget. Divide the remaining time by batch duration to find how many complete batches can fit.",
    source: {
      url: "https://learn.microsoft.com/en-us/azure/azure-resource-manager/bicep/loops",
      label: "Microsoft Learn · Bicep batch deployment"
    },
    tip: {
      concept: "Sizing a batch for a deadline",
      advice: "Count how many batches fit after validation. Divide the instance count by that number and round the required batch size up.",
      prompt: "The same 13 instances now have a hard cap of three concurrent deployments. What is the earliest finish including the two-minute validation?",
      answer: "Five batches at three minutes each take 15 minutes. Validation brings the total to 17 minutes, beyond the original window."
    }
  },
  {
    id: "xt-cp-loop-index",
    original: "cp-loop-index",
    topic: "3.9",
    skill: "Trace a conditional module loop",
    level: "challenge",
    kind: "multiple",
    prompt: "A Bicep module loop skips the harbor site for maintenance. The module takes no required parameters. Which two deployment names are created by this loop?",
    exhibit: "var stops = ['harbor', 'summit', 'lake']\n\nmodule kiosks './kiosk.bicep' = [for (stop, i) in stops: if (stop != 'harbor') {\n  name: 'desk-${i}-${stop}'\n}]",
    options: [
      {label: "`desk-0-harbor`", feedback: "Harbor occupies position zero. Its condition evaluates to false, so this module instance is skipped."},
      {label: "`desk-0-summit`", feedback: "Summit is the first site deployed, but the loop index reflects its original array position."},
      {label: "`desk-1-summit`", feedback: "Summit is at index one in the input array and passes the condition."},
      {label: "`desk-1-lake`", feedback: "Skipping the first element leaves the later positions intact. Lake still follows summit at index two."},
      {label: "`desk-2-lake`", feedback: "Lake is the third array element. Its zero-based index remains two even though only two sites deploy."}
    ],
    correct: [2,4],
    rule: "A deployment condition skips individual instances. The loop index still describes the position in the input array.",
    source: {
      url: "https://learn.microsoft.com/en-us/azure/azure-resource-manager/bicep/loops",
      label: "Microsoft Learn · Bicep array loops and conditions"
    },
    tip: {
      concept: "Indices when deployments are skipped",
      advice: "Write the index next to each original element first. Evaluate the condition afterward and keep the surviving pairs.",
      prompt: "A developer shortens the array to `['summit', 'lake']` before the loop starts. Which index will lake have?",
      answer: "Lake now has index 1. The input itself changed, so the loop numbers the two supplied elements from zero."
    }
  },
  {
    id: "xt-cp-entitlement",
    original: "cp-entitlement",
    topic: "4.1",
    skill: "Determine who can clone a private repository",
    level: "core",
    kind: "multiple",
    prompt: "Five project members try to clone a Git repository in a private Azure DevOps Services project. Repos is enabled. The table shows final effective access after all subscriptions and permission inheritance. Which two members can clone it?",
    exhibit: "Member   Access level          Repository Read\nOmar     Stakeholder           Allow\nAlix     Basic                 Allow\nLei      Basic                 Deny\nBo       Basic + Test Plans    Allow\nCy       Basic                 No grant",
    options: [
      {label: "Omar", feedback: "The repository allows Read, but effective Stakeholder access in a private project excludes Azure Repos."},
      {label: "Alix", feedback: "Basic includes the service, and the repository grants Read. Both requirements are met."},
      {label: "Lei", feedback: "Basic permits use of the service. The effective denial of Read still blocks this particular repository."},
      {label: "Bo", feedback: "Basic + Test Plans includes Basic capabilities. This member also has permission to read the repository."},
      {label: "Cy", feedback: "A suitable access level makes Repos available. The member still lacks a Read grant for this repository."}
    ],
    correct: [1,3],
    rule: "A private Azure Repos clone needs both an eligible service access level and effective Read on the target repository.",
    source: {
      url: "https://learn.microsoft.com/en-us/azure/devops/organizations/security/stakeholder-access?view=azure-devops",
      label: "Microsoft Learn · Stakeholder access by service"
    },
    tip: {
      concept: "Service entitlement and content permission",
      advice: "Check the effective access level first. Then examine Read for this specific repository, including inherited assignments.",
      prompt: "Lei receives Basic + Test Plans while the effective repository denial remains unchanged. What changes for cloning this repository?",
      answer: "The additional testing features leave the Read denial intact. Cloning remains blocked until the effective repository permission changes."
    }
  }
]
