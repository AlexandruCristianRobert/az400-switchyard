# AZ-400 study map for December 31, 2026

The [Microsoft Learn study guide for AZ-400](https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/az-400) showed the July 27, 2026 English scope when checked on December 19, 2026. Recheck that page before the exam, especially if you booked another language. Microsoft describes the bullets as examples and can test related skills. No completion count or practice percentage guarantees a pass.

## Where to spend 25 minutes

Build and release pipelines carry 50–55% of the published weighting. If you have one short block after the starting check, choose the weakest decisions first. Use the linked examples on paper. You can do all five without a subscription or a live deployment.

1. **Five minutes on reuse and migration.** Take one signing step shared by three Classic releases. In [Classic task groups](https://learn.microsoft.com/en-us/azure/devops/pipelines/library/task-groups?view=azure-devops) and [migration to YAML](https://learn.microsoft.com/en-us/azure/devops/pipelines/release/from-classic-pipelines?view=azure-devops), find what you would parameterize and what you would rebuild. Sketch how to avoid publishing twice. See 3.4-08 and 3.8-06.
2. **Four minutes on hybrid builds.** A public build hands a package to a test job that needs a private database and a licensed tool. Mark the network boundary, image owner and capacity limit using [scale set agents](https://learn.microsoft.com/en-us/azure/devops/pipelines/agents/scale-set-agents?view=azure-devops). See 3.3-04.
3. **Five minutes on YAML.** Run lab `signal` or `gh-output`. Predict what happens after a negative result, a later failure and a cancellation. If a team needs a shared setting, identify who authorizes its [variable group](https://learn.microsoft.com/en-us/azure/devops/pipelines/library/variable-groups?view=azure-devops). See 3.4-04 and 3.4-07.
4. **Five minutes on deployment inputs.** Trace a tested binary through the [App Service pipeline example](https://learn.microsoft.com/en-us/azure/app-service/deploy-azure-pipelines). Name the artifact, slot, script and first health check. Add a [database task](https://learn.microsoft.com/en-us/azure/devops/pipelines/targets/azure-sqldb?view=azure-devops) and decide what should stop if it fails. See 3.6-03 and 3.6-04.
5. **Six minutes on an urgent fix.** Start with investigation 2.1 or the ordinary case `rail`. Compare your plan with [Microsoft’s release branch example](https://learn.microsoft.com/en-us/devops/operate/how-microsoft-operates-devops). Explain the baseline, review, validation, release, recovery decision and where the fix must also land. See 3.5-06.

For a second short pass, try 4.3-04 and 4.3-05 together. Identify who enables a repository scan and who can see the finding in the cloud. For instrumentation, use 5.2-01 to read one interval across CPU, memory, disk and network charts.

## How to read the baseline

This is the baseline before the short follow-up lessons. Partial and missing describe the original study resources. The app can add a worked example and a decision exercise for those tasks without changing the baseline.

The 86 numbered examples below follow the order of the 16 skill groups in the English guide. The numbers are local references. The 112 tasks split some examples by platform or decision and follow the app’s 19 topics. For instance, example 55 spans configuration management and Bicep. These task counts do not set exam weights.

Each task name opens a first-party walkthrough or reference. A guide entry such as **3.4 step 2** identifies the exact topic and step. Activities use the in-app IDs. A dash means no example is listed in that column. The explorer carries additional links in [the objective inventory](../src/assessment/objectives.mjs).

- **Partial** means the local work covers a related decision or part of the task. Use the short follow-up to close the named gap.
- **Missing** means there is no direct untimed activity for this task. Start with the linked documentation. A reserved assessment might still sample the skill.
- A blank follow-up, shown as a dash, means the local examples support a useful first pass. An exercise or simulation cannot establish hands-on production proficiency.

The audit compared 19 guides and their recall prompts, 19 investigations, 100 glossary entries, 24 YAML labs, 38 teammate proposals and 321 ordinary questions. The 285 standalone questions can be linked individually. The remaining 36 belong to six ordinary cases, including `harbor` for pipelines, `rail` for patching, `observatory` for telemetry, `vault` for federation, `power` for infrastructure and `launch` for flow. Keep the 10 starting questions and both 40-question rehearsals separate. Their combined domain counts appear below without question IDs or answers.

| Domain | Guide examples | Tasks | Guide step | Case, lab or peer | Standalone question | Partial | Missing | Reserved items |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Processes and communication | 17 | 18 | 12 | 10 | 17 | 10 | 1 | 11 |
| Source control | 9 | 11 | 5 | 6 | 9 | 3 | 2 | 11 |
| Build and release pipelines | 35 | 47 | 37 | 36 | 43 | 15 | 2 | 47 |
| Security and compliance | 17 | 22 | 11 | 12 | 20 | 9 | 2 | 12 |
| Instrumentation | 8 | 14 | 8 | 6 | 9 | 6 | 4 | 9 |
| **Total** | **86** | **112** | **73** | **70** | **98** | **43** | **11** | **90** |

Guide, case/lab/peer and question columns count tasks with a linked example. A question may exercise one prerequisite. Partial and missing describe depth, so those counts overlap the activity columns. Reserved counts describe questions across all three forms, regardless of overlap with daily practice.

**Two services have announced retirements.** Both still appear in the checked guide. Learn to recognize their roles in an existing environment. Microsoft schedules [Azure Deployment Environments](https://learn.microsoft.com/en-us/azure/deployment-environments/overview-what-is-azure-deployment-environments) for retirement on February 22, 2027, and [Azure Automation State Configuration](https://learn.microsoft.com/en-us/azure/automation/automation-dsc-overview) on September 30, 2027. Use their examples to reason about migration.

## 1 · Processes and communication

### 1.1 · Traceability and flow of work

| Example | Task and reference | Guide step | Try | Sample question | Follow-up |
| ---: | --- | --- | --- | --- | --- |
| 01 | **1.1-01** [Plan GitHub flow and limit work waiting for review](https://docs.github.com/en/get-started/using-github/github-flow) | 1.1 step 2 | — | `cp-flow-path` | — |
| 02 | **1.1-02** [Route issue feedback to the person who can act](https://docs.github.com/en/subscriptions-and-notifications/how-tos/viewing-and-triaging-notifications/managing-notifications-from-your-inbox) | — | — | `cp-draft` | **Partial** The questions cover issue closure and early review. Pick a notification filter and explain which follow-up you would miss if you muted the thread. |
| 03 | **1.1-03** [Track repository work in GitHub Projects and Azure Boards](https://docs.github.com/en/issues/planning-and-tracking-with-projects/learning-about-projects/about-projects) | 1.1 step 1 | `peer-1.1-b` | `cp-portfolio` | — |
| 04 | **1.1-04** [Trace a defect through review, tests and a deployed build](https://learn.microsoft.com/en-us/azure/devops/pipelines/test/requirements-traceability?view=azure-devops) | 1.1 step 3 | Investigation 1.1 · `peer-1.1-a` | `cp-boards-link` | — |

### 1.2 · DevOps metrics, dashboards and queries

| Example | Task and reference | Guide step | Try | Sample question | Follow-up |
| ---: | --- | --- | --- | --- | --- |
| 05 | **1.2-01** [Read a flow dashboard and identify the queue](https://learn.microsoft.com/en-us/azure/devops/report/dashboards/cycle-time-and-lead-time?view=azure-devops) | 1.2 step 1 | Investigation 1.2 | `cp-flow-scatter` | — |
| 06 | **1.2-02** [Build a sprint query and check remaining scope](https://learn.microsoft.com/en-us/azure/devops/boards/queries/using-queries?view=azure-devops) | — | `peer-1.2-b` | `cp-iteration` | — |
| 07 | **1.2-03** [Find development work waiting for review](https://learn.microsoft.com/en-us/azure/devops/repos/git/view-pull-requests?view=azure-devops) | 1.2 step 2 | Investigation 1.2 | `cp-team-query` | **Partial** The investigation finds aging work items. Apply a reviewer filter to a PR list and decide how to measure review wait. |
| 08 | **1.2-04** [Choose the denominator for a test pass trend](https://learn.microsoft.com/en-us/azure/devops/report/powerbi/sample-test-analytics-pass-rate-trend-test?view=azure-devops) | — | — | `cp-defects` | **Partial** The local question checks which results count. Adapt the sample Analytics query to one pipeline, one test and a defined period. |
| 09 | **1.2-05** [Query unresolved security findings across repositories](https://docs.github.com/en/code-security/how-tos/view-and-interpret-data/analyze-organization-data/viewing-security-insights) | — | — | — | **Missing** No local security reporting exercise. Choose a tool and reporting period, then compare the affected repositories before and after a filter. |
| 10 | **1.2-06** [Compare deployment frequency and failed changes](https://dora.dev/guides/dora-metrics/) | 1.2 step 3 | Term Deployment frequency | `cp-failure-rate` | **Partial** The calculations use prepared counts. Sketch a query that counts distinct production deployments even when one change triggers several alerts. |
| 11 | **1.2-07** [Measure recovery from incident timestamps](https://learn.microsoft.com/en-us/azure/well-architected/reliability/metrics) | 1.2 step 3 | Term Mean time to recover | `cp-recovery` | **Partial** The exercise measures one outage. Choose start and end events, then sketch how you would group incidents to compare recovery times. |

### 1.3 · Collaboration and communication

| Example | Task and reference | Guide step | Try | Sample question | Follow-up |
| ---: | --- | --- | --- | --- | --- |
| 12 | **1.3-01** [Document a workflow in Markdown and Mermaid](https://learn.microsoft.com/en-us/azure/devops/project/wiki/markdown-guidance?view=azure-devops) | — | `peer-1.3-a` | `cp-markdown-link` | **Partial** Diagram questions start with an existing page. Check how a relative link and a two-branch diagram render in the target wiki. |
| 13 | **1.3-02** [Prepare customer-facing release notes](https://docs.github.com/en/repositories/releasing-projects-on-github/automatically-generated-release-notes) | 1.3 step 2 | Investigation 1.3 | `cp-release-labelling` | — |
| 13 | **1.3-03** [Publish a machine-readable API contract](https://learn.microsoft.com/en-us/aspnet/core/fundamentals/openapi/aspnetcore-openapi?view=aspnetcore-10.0) | — | — | `cp-api-response` | **Partial** The question reads one response. Trace how to generate the full document during a build and publish it with the release. |
| 14 | **1.3-04** [Generate a changelog between two release tags](https://git-scm.com/docs/git-shortlog) | 1.3 step 1 | Term Release notes | `cp-notes-span` | **Partial** The guide uses merged PRs. Plan a build step that writes a Git history summary for the chosen tag range into the release notes. |
| 15 | **1.3-05** [Filter webhook events and handle repeat deliveries](https://docs.github.com/en/webhooks/using-webhooks/best-practices-for-using-webhooks) | 1.3 step 3 | Investigation 1.3 | `cp-hook-delay` | — |
| 16 | **1.3-06** [Connect GitHub repositories to an Azure Boards project](https://learn.microsoft.com/en-us/azure/devops/boards/github/connect-to-github?view=azure-devops) | 1.1 step 1 | Investigation 1.1 | `cp-link-locations` | **Partial** Most practice assumes the connection exists. Identify the administrator and repository grant needed before testing a work item link. |
| 17 | **1.3-07** [Send scoped work updates to a Teams channel](https://learn.microsoft.com/en-us/azure/devops/boards/integrations/boards-teams?view=azure-devops) | 1.3 step 3 | Investigation 1.3 | `cp-channel` | **Partial** The channel question selects an integration. Sketch a subscription for a single team and change type. |

## 2 · Source control

### 2.1 · Branching strategies and pull requests

| Example | Task and reference | Guide step | Try | Sample question | Follow-up |
| ---: | --- | --- | --- | --- | --- |
| 18 | **2.1-01** [Choose trunk, feature or release branches for a support policy](https://learn.microsoft.com/en-us/azure/devops/repos/git/git-branching-guidance?view=azure-devops) | 2.1 step 1 | Investigation 2.1 | `cp-strategy-match` | — |
| 19 | **2.1-02** [Require the right reviewers and a current PR build](https://learn.microsoft.com/en-us/azure/devops/repos/git/branch-policies?view=azure-devops) | 2.1 step 2 | Investigation 2.1 · `peer-2.1-b` | `cp-validation` | — |
| 20 | **2.1-03** [Restrict merge methods and protect the target branch](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches) | 2.1 step 3 | `peer-2.1-a` | `cp-linear` | — |

### 2.2 · Repository configuration and management

| Example | Task and reference | Guide step | Try | Sample question | Follow-up |
| ---: | --- | --- | --- | --- | --- |
| 21 | **2.2-01** [Keep large binaries out of ordinary Git history with LFS](https://docs.github.com/en/repositories/working-with-files/managing-large-files/configuring-git-large-file-storage) | 2.2 step 4 | Investigation 2.2 | `cp-large-audio` | — |
| 21 | **2.2-02** [Recognize a repository that uses git-fat](https://github.com/jedbrown/git-fat/blob/master/README.md) | — | — | — | **Missing** No local git-fat example. Identify how its tracking rules and separate content storage affect a fresh clone. |
| 22 | **2.2-03** [Distinguish Scalar maintenance from sparse checkout](https://git-scm.com/docs/scalar) | — | — | `cp-monorepo` | **Partial** The questions focus on tool choice. Explain what background maintenance does and which files a sparse checkout changes. |
| 22 | **2.2-04** [Share a versioned component between repositories](https://git-scm.com/book/en/v2/Git-Tools-Submodules) | — | — | — | **Missing** No local submodule exercise. Trace how a consumer adopts a new submodule commit and compare a package dependency. |
| 23 | **2.2-05** [Give contributors the minimum repository rights](https://learn.microsoft.com/en-us/azure/devops/repos/git/set-git-repository-permissions?view=azure-devops) | — | — | `cp-entitlement` | **Partial** The questions cover access and roles. Trace a group permission from a project to one repository and check effective access. |
| 24 | **2.2-06** [Mark and publish an approved release revision](https://git-scm.com/docs/git-tag) | — | Investigation 2.2 | `cp-release-tag` | — |
| 25 | **2.2-07** [Recover a path, lost branch tip or published change](https://git-scm.com/docs/git-restore) | 2.2 step 1 | Investigation 2.2 | `cp-restore-path` | — |
| 26 | **2.2-08** [Distinguish untracking a file from cleaning its history](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository) | — | Term Git revert | `cp-unstage` | **Partial** Local Git practice covers the index and undoing changes. For an exposed secret, study credential revocation and the separate impact of a coordinated history cleanup. |

## 3 · Build and release pipelines

### 3.1 · Package management

| Example | Task and reference | Guide step | Try | Sample question | Follow-up |
| ---: | --- | --- | --- | --- | --- |
| 27 | **3.1-01** [Choose GitHub Packages or Azure Artifacts for a consumer](https://docs.github.com/en/packages/learn-github-packages/about-permissions-for-github-packages) | 3.1 step 1 | `peer-3.1-a` | `cp-packages-scope` | **Partial** Practice emphasizes access rules. Compare two private registries for the package format, consumer identity and upstream requirements. |
| 28 | **3.1-02** [Restore upstream packages and promote a tested version](https://learn.microsoft.com/en-us/azure/devops/artifacts/feeds/views?view=azure-devops) | 3.1 step 2 | Investigation 3.1 | `cp-upstream` | — |
| 29 | **3.1-03** [Version a dependency by API impact and lock its resolution](https://semver.org/) | 3.1 step 3 | Investigation 3.1 · `peer-3.1-b` | `cp-semver-match` | — |
| 29 | **3.1-04** [Read a calendar version at a month or year boundary](https://calver.org/) | — | — | `cp-calver` | **Partial** Only one question uses CalVer. Write two releases in one month and the first in the following year under a stated format. |
| 30 | **3.1-05** [Identify the exact pipeline artifact to promote](https://learn.microsoft.com/en-us/azure/devops/pipelines/artifacts/pipeline-artifacts?view=azure-devops) | 3.8 step 3 | Lab `artifact` | `cp-cache-artifact` | — |

### 3.2 · Testing strategy for pipelines

| Example | Task and reference | Guide step | Try | Sample question | Follow-up |
| ---: | --- | --- | --- | --- | --- |
| 31 | **3.2-01** [Enforce a security or quality decision before release](https://learn.microsoft.com/en-us/azure/devops/pipelines/release/approvals/gates?view=azure-devops) | 3.2 step 3 | Lab `approval` · `peer-4.3-b` | `cp-scan-gate` | **Partial** Practice covers blocking checks. Compare a sampled Classic gate with an approval on a protected YAML resource. |
| 32 | **3.2-02** [Place local, unit, integration and load tests by risk](https://learn.microsoft.com/en-us/azure/well-architected/design-guides/testing) | 3.2 step 1 | `peer-3.2-b` | `cp-test-scope` | — |
| 33 | **3.2-03** [Run tests and publish usable reports after failures](https://learn.microsoft.com/en-us/azure/devops/pipelines/tasks/reference/publish-test-results-v2?view=azure-pipelines) | 3.2 step 2 | Lab `results` · Lab `gh-status` · Investigation 3.2 | `cp-result-merge` | — |
| 33 | **3.2-04** [Split a suite across eligible test agents](https://learn.microsoft.com/en-us/azure/devops/pipelines/test/parallel-testing-vstest?view=azure-devops) | 3.3 step 2 | Investigation 3.3 · `peer-3.2-a` | `cp-matrix-time` | **Partial** Local tasks cover capacity and test counts. Work out how the test runner assigns batches when tests have unequal durations. |
| 34 | **3.2-05** [Publish coverage and enforce a change threshold](https://learn.microsoft.com/en-us/azure/devops/pipelines/test/review-code-coverage-results?view=azure-devops) | 3.2 step 3 | Investigation 3.2 | `cp-coverage-file` | — |

### 3.3 · Pipeline platform, agents and runners

| Example | Task and reference | Guide step | Try | Sample question | Follow-up |
| ---: | --- | --- | --- | --- | --- |
| 35 | **3.3-01** [Choose Azure Pipelines or GitHub Actions for a release](https://docs.github.com/en/actions/tutorials/migrate-to-github-actions/manual-migrations/migrate-from-azure-pipelines) | — | Term Continuous delivery | `cp-platform` | **Partial** Tool-specific questions assume a platform. Match a repository, private runner requirement and release approval to each option, then justify a choice. |
| 36 | **3.3-02** [Plan agent tools, licenses, cost and private connectivity](https://learn.microsoft.com/en-us/azure/devops/pipelines/agents/agents?view=azure-devops) | 3.3 step 1 | Investigation 3.3 | `cp-capability` | — |
| 37 | **3.3-03** [Connect a GitHub repository to Azure Pipelines](https://learn.microsoft.com/en-us/azure/devops/pipelines/repos/github?view=azure-devops) | — | — | `cp-github-app` | **Partial** One question selects the connection. Trace repository authorization, PR validation and the status reported back to GitHub. |
| 41 | **3.3-04** [Combine hosted jobs with private, repeatable VM agents](https://learn.microsoft.com/en-us/azure/devops/pipelines/agents/scale-set-agents?view=azure-devops) | 3.3 step 1 | Investigation 3.3 | `cp-private-agent` | **Partial** Hybrid job placement is covered. Sketch the VM image, installed tools, network path and cleanup policy for a private worker. |

### 3.4 · Pipeline authoring in YAML

| Example | Task and reference | Guide step | Try | Sample question | Follow-up |
| ---: | --- | --- | --- | --- | --- |
| 38 | **3.4-01** [Predict which branch, path or PR starts a run](https://learn.microsoft.com/en-us/azure/devops/pipelines/repos/azure-repos-git?view=azure-devops) | — | Lab `trigger` · Lab `gh-filters` · Investigation 3.4 | `cp-pr-trigger` | — |
| 38 | **3.4-02** [Separate schedules from upstream completion triggers](https://learn.microsoft.com/en-us/azure/devops/pipelines/process/scheduled-triggers?view=azure-devops) | — | `peer-3.4-b` | `cp-schedule-shadow` | — |
| 39 | **3.4-03** [Write YAML that handles failures, skips and cancellation](https://learn.microsoft.com/en-us/azure/devops/pipelines/process/conditions?view=azure-devops) | 3.4 step 2 | Lab `guard` · Lab `strict` · Lab `cleanup` | `cp-condition-regression` | — |
| 39 | **3.4-04** [Trace parameters and outputs between jobs and stages](https://learn.microsoft.com/en-us/azure/devops/pipelines/process/variables?view=azure-devops) | 3.4 step 4 | Lab `parameter` · Lab `output` · Lab `signal` · Lab `gh-output` · Lab `gh-env` | — | — |
| 40 | **3.4-05** [Schedule parallel checks and a dependent release](https://learn.microsoft.com/en-us/azure/devops/pipelines/process/stages?view=azure-devops) | 3.4 step 1 | Lab `join` · Lab `gh-needs` · Lab `stages` · Investigation 3.4 | — | — |
| 42 | **3.4-06** [Reuse YAML templates with typed inputs](https://learn.microsoft.com/en-us/azure/devops/pipelines/process/templates?view=azure-devops) | 3.4 step 4 | Lab `parameter` | `cp-reuse` | — |
| 42 | **3.4-07** [Share settings between pipelines with variable groups](https://learn.microsoft.com/en-us/azure/devops/pipelines/library/variable-groups?view=azure-devops) | — | — | `cp-new-name` | **Partial** Most local examples use Key Vault. Sketch how two Azure pipelines would import one group and restrict its use. |
| 42 | **3.4-08** [Identify what belongs in a Classic task group](https://learn.microsoft.com/en-us/azure/devops/pipelines/library/task-groups?view=azure-devops) | — | — | — | **Missing** No local task group exercise. Pick a repeated sequence, identify its inputs and compare the Classic definition with a reusable YAML template. |
| 43 | **3.4-09** [Protect a deployment with an environment approval](https://learn.microsoft.com/en-us/azure/devops/pipelines/process/approvals?view=azure-devops) | 3.4 step 3 | Lab `approval` · Lab `gh-review` | `cp-environment-review` | — |

### 3.5 · Deployment strategies

| Example | Task and reference | Guide step | Try | Sample question | Follow-up |
| ---: | --- | --- | --- | --- | --- |
| 44 | **3.5-01** [Compare canary, ring, blue-green and A/B releases](https://learn.microsoft.com/en-us/azure/well-architected/operational-excellence/safe-deployments) | 3.5 step 1 | Investigation 3.5 · Lab `ring` | `cp-rollout-match` | — |
| 44 | **3.5-02** [Decide when to use a feature flag for a rollout](https://learn.microsoft.com/en-us/azure/azure-app-configuration/manage-feature-flags) | 3.6 step 3 | Term Feature flag | `cp-dark-launch` | — |
| 45 | **3.5-03** [Order prerequisite deployments before consumers](https://learn.microsoft.com/en-us/azure/devops/pipelines/process/stages?view=azure-devops) | 3.6 step 1 | Lab `stages` · Lab `dispatch` | `cp-ordered-releases` | — |
| 46 | **3.5-04** [Balance traffic and preserve availability during slot swaps](https://learn.microsoft.com/en-us/azure/app-service/deploy-staging-slots) | 3.5 step 2 | Investigation 3.6 · `peer-3.5-a` | `cp-swap-order` | — |
| 46 | **3.5-05** [Plan capacity and readiness during a rolling update](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/) | 3.5 step 2 | `peer-3.5-b` | `cp-rolling` | — |
| 47 | **3.5-06** [Plan an urgent patch across supported release lines](https://learn.microsoft.com/en-us/devops/operate/how-microsoft-operates-devops) | 2.1 step 1 | Investigation 2.1 | `cp-backport-review` | **Partial** The branch exercises stop before rollout. Identify the production baseline, required checks, release owner, recovery step and other branches that need the repair. |
| 48 | **3.5-07** [Set stop conditions and exercise a recovery path](https://learn.microsoft.com/en-us/azure/well-architected/operational-excellence/safe-deployments) | 3.5 step 3 | Lab `rollback` | `cp-swap-back` | — |

### 3.6 · Implementing deployments

| Example | Task and reference | Guide step | Try | Sample question | Follow-up |
| ---: | --- | --- | --- | --- | --- |
| 49 | **3.6-01** [Target and refresh flags with Azure App Configuration](https://learn.microsoft.com/en-us/azure/azure-app-configuration/manage-feature-flags) | 3.6 step 3 | Investigation 3.6 · `peer-3.6-a` | `cp-flag-filter` | — |
| 50 | **3.6-02** [Deliver the tested container image to the right target](https://learn.microsoft.com/en-us/azure/devops/pipelines/ecosystems/kubernetes/deploy?view=azure-devops) | 3.6 step 2 | Investigation 3.5 · `peer-3.5-a` | `cp-image-digest` | **Partial** The case changes routing for deployed revisions. Identify the manifest, registry and image reference that a deployment task needs. |
| 50 | **3.6-03** [Deploy a built package and run deployment scripts](https://learn.microsoft.com/en-us/azure/app-service/deploy-azure-pipelines) | 3.6 step 2 | Lab `artifact` · Lab `rollback` · `peer-3.6-b` | `cp-lifecycle` | **Partial** The labs move artifacts and order scripts. Identify the actual package path, target slot and post-deployment check in a deployment task. |
| 51 | **3.6-04** [Coordinate a database task with a compatible app version](https://learn.microsoft.com/en-us/azure/devops/pipelines/targets/azure-sqldb?view=azure-devops) | 3.6 step 1 | Term Expand and contract | `cp-expand` | **Partial** Migration safety is covered. Read the database task inputs and identify the target, deployment artifact and error path. |

### 3.7 · Infrastructure as code

| Example | Task and reference | Guide step | Try | Sample question | Follow-up |
| ---: | --- | --- | --- | --- | --- |
| 52 | **3.7-01** [Choose resource provisioning or guest configuration](https://learn.microsoft.com/en-us/azure/governance/machine-configuration/overview/01-overview-concepts) | 3.7 step 4 | Investigation 3.7 | `cp-iac-choice` | — |
| 53 | **3.7-02** [Audit or correct drift with Azure Machine Configuration](https://learn.microsoft.com/en-us/azure/governance/machine-configuration/concepts/remediation-options) | 3.7 step 4 | Investigation 3.7 | `cp-guest-policy` | — |
| 54 | **3.7-03** [Review and test an infrastructure revision before applying it](https://learn.microsoft.com/en-us/azure/azure-resource-manager/bicep/deploy-what-if) | 3.7 step 2 | Investigation 3.7 | `cp-preview-order` | — |
| 55 | **3.7-04** [Plan the transition from Azure Automation State Configuration](https://learn.microsoft.com/en-us/azure/governance/machine-configuration/migrate-from-azure-automation) | — | — | — | **Missing** No local migration exercise. Compare existing desired state configuration (DSC) files with machine assignments and identify what must change before retirement. |
| 56 | **3.7-05** [Trace self-service in Azure Deployment Environments](https://learn.microsoft.com/en-us/azure/deployment-environments/quickstart-create-and-configure-projects) | — | Investigation 3.7 | `cp-catalog-source` | **Partial** The case covers the model. Trace a catalog item to its project, identity and environment type in the setup example. |

### 3.8 · Maintaining pipelines

| Example | Task and reference | Guide step | Try | Sample question | Follow-up |
| ---: | --- | --- | --- | --- | --- |
| 57 | **3.8-01** [Diagnose failures, slow runs and flaky tests](https://learn.microsoft.com/en-us/azure/devops/pipelines/test/flaky-test-management?view=azure-devops) | 3.8 step 4 | Term Flaky test | `cp-failure-trend` | — |
| 58 | **3.8-02** [Reduce repeat work without losing required outputs](https://learn.microsoft.com/en-us/azure/devops/pipelines/release/caching?view=azure-devops) | 3.8 step 2 | Investigation 3.8 · `peer-3.8-b` | `cp-cache-inexact` | — |
| 59 | **3.8-03** [Find the cheapest useful increase in parallel capacity](https://learn.microsoft.com/en-us/azure/devops/pipelines/licensing/concurrent-jobs?view=azure-devops) | 3.8 step 1 | Lab `parallel` · `peer-3.4-a` | `cp-parallel-price` | — |
| 60 | **3.8-04** [Preserve the required build and release evidence](https://learn.microsoft.com/en-us/azure/devops/pipelines/policies/retention?view=azure-devops) | 3.8 step 3 | Investigation 3.8 · `peer-3.8-a` | `cp-retention-window` | — |
| 60 | **3.8-05** [Keep required dependency versions during feed cleanup](https://learn.microsoft.com/en-us/azure/devops/artifacts/how-to/delete-and-recover-packages?view=azure-devops) | 3.1 step 2 | — | `cp-feed-sources` | **Partial** The questions focus on restoring and promoting packages. Check how a feed policy treats downloaded versions and those promoted to a view. |
| 61 | **3.8-06** [Move a Classic build and release to YAML safely](https://learn.microsoft.com/en-us/azure/devops/pipelines/release/from-classic-pipelines?view=azure-devops) | — | — | `cp-classic` | **Partial** One untimed question covers cutover. Map triggers, task groups, service connections and approvals, then plan one publishing path during migration. |

### 3.9 · Bicep

| Example | Task and reference | Guide step | Try | Sample question | Follow-up |
| ---: | --- | --- | --- | --- | --- |
| 55 | **3.9-01** [Model an ARM deployment in Bicep across scopes](https://learn.microsoft.com/en-us/azure/azure-resource-manager/bicep/existing-resource) | 3.9 step 2 | Investigation 3.9 · `peer-3.9-a` | `cp-lookup-group` | — |
| 55 | **3.9-02** [Pass safe inputs and outputs between Bicep modules](https://learn.microsoft.com/en-us/azure/azure-resource-manager/bicep/modules) | 3.9 step 4 | Investigation 3.9 · `peer-3.9-b` | `cp-mod-out` | — |

## 4 · Security and compliance

### 4.1 · Authentication and authorization

| Example | Task and reference | Guide step | Try | Sample question | Follow-up |
| ---: | --- | --- | --- | --- | --- |
| 62 | **4.1-01** [Compare Entra service principals and managed identities](https://learn.microsoft.com/en-us/entra/architecture/secure-service-accounts) | 4.1 step 1 | Investigation 4.1 | `cp-identity-pairs` | **Partial** Practice emphasizes system-assigned and user-assigned identities. Decide what changes if a host cannot use either type directly. |
| 63 | **4.1-02** [Scope GITHUB_TOKEN or choose a GitHub App](https://docs.github.com/en/apps/creating-github-apps/about-creating-github-apps/deciding-when-to-build-a-github-app) | — | `peer-4.1-b` · Lab `gh-token` | `cp-token` | — |
| 63 | **4.1-03** [Recognize when a GitHub personal token is appropriate](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens) | — | — | `cp-token` | **Partial** The token appears as an alternative. Compare fine-grained resource selection, expiry and owner approval with an app installation. |
| 64 | **4.1-04** [Authorize a service connection for a deployment](https://learn.microsoft.com/en-us/azure/devops/pipelines/library/connect-to-azure?view=azure-devops) | 4.1 step 3 | Term Service connection | `cp-connection` | — |
| 64 | **4.1-05** [Limit and replace an Azure DevOps personal token](https://learn.microsoft.com/en-us/azure/devops/organizations/accounts/use-personal-access-tokens-to-authenticate?view=azure-devops) | — | — | — | **Missing** No local Azure DevOps PAT exercise. For a legacy client, identify the necessary scope, expiry and replacement plan. |
| 65 | **4.1-06** [Assign GitHub repository roles for delegated work](https://docs.github.com/en/organizations/managing-user-access-to-your-organizations-repositories/managing-repository-roles/repository-roles-for-an-organization) | — | Investigation 4.1 | `cp-triage` | — |
| 66 | **4.1-07** [Grant Azure DevOps rights through security groups](https://learn.microsoft.com/en-us/azure/devops/organizations/security/add-manage-security-groups?view=azure-devops) | — | `peer-4.1-a` | `cp-entitlement` | **Partial** Examples cover access levels and area permissions. Map a group to a project role and check the effective permission on a single repository. |
| 67 | **4.1-08** [Choose Stakeholder access or an outside collaborator role](https://learn.microsoft.com/en-us/azure/devops/organizations/security/access-levels?view=azure-devops) | — | `peer-4.1-a` | `cp-entitlement` | — |
| 68 | **4.1-09** [Set up a project and divide work between teams](https://learn.microsoft.com/en-us/azure/devops/organizations/settings/add-teams?view=azure-devops) | — | `peer-1.2-b` | `cp-iteration` | **Partial** Existing questions assume teams and paths exist. Draw each team’s area ownership, iteration calendar and backlog boundary. |

### 4.2 · Sensitive information in automation

| Example | Task and reference | Guide step | Try | Sample question | Follow-up |
| ---: | --- | --- | --- | --- | --- |
| 69 | **4.2-01** [Choose the right Key Vault object and access role](https://learn.microsoft.com/en-us/azure/key-vault/general/overview) | 4.2 step 3 | Term Azure Key Vault | `cp-vault-object` | **Partial** The exercises emphasize secret reads. Identify what rotates for a key or certificate and which application depends on it. |
| 70 | **4.2-02** [Use GitHub OIDC and scope any remaining secrets](https://docs.github.com/en/actions/how-tos/secure-your-work/security-harden-deployments/oidc-in-azure) | 4.2 step 1 | Investigation 4.2 · `peer-4.2-a` · `peer-4.2-b` · Lab `gh-oidc` | `cp-trust-match` | — |
| 70 | **4.2-03** [Federate an Azure pipeline and map vault secrets](https://learn.microsoft.com/en-us/azure/devops/pipelines/library/connect-to-azure?view=azure-devops) | 4.1 step 3 | Term Workload identity federation | `cp-connection` | **Partial** The questions cover connection scope and mapped values. Trace the federation setup and distinguish trust from access to the target. |
| 71 | **4.2-04** [Protect a signing file during deployment](https://learn.microsoft.com/en-us/azure/devops/pipelines/library/secure-files?view=azure-devops) | 4.2 step 3 | — | `cp-secure-upload` | — |
| 72 | **4.2-05** [Keep credentials out of arguments and logs](https://learn.microsoft.com/en-us/azure/devops/pipelines/security/secrets?view=azure-devops) | 4.2 step 3 | Investigation 4.2 · Lab `gh-token` | `cp-env-map` | — |

### 4.3 · Security and compliance scanning

| Example | Task and reference | Guide step | Try | Sample question | Follow-up |
| ---: | --- | --- | --- | --- | --- |
| 73 | **4.3-01** [Place code, license, dependency and secret checks](https://docs.github.com/en/code-security/getting-started/github-security-features) | 4.3 step 2 | Investigation 4.3 · `peer-4.3-b` | `cp-scan-map` | — |
| 74 | **4.3-02** [Connect an Azure DevOps organization to Defender for Cloud](https://learn.microsoft.com/en-us/azure/defender-for-cloud/quickstart-onboard-devops) | — | — | `cp-multi-cloud` | **Partial** The question identifies the service. Trace the prerequisites, organization selection and evidence of a working connector. |
| 75 | **4.3-03** [Set up GitHub security checks for source and secrets](https://docs.github.com/en/code-security/getting-started/quickstart-for-securing-your-repository) | 4.3 step 1 | Investigation 4.3 | `cp-codeql` | — |
| 75 | **4.3-04** [Configure Advanced Security for Azure Repos](https://learn.microsoft.com/en-us/azure/devops/repos/security/configure-github-advanced-security-features?view=azure-devops) | — | — | — | **Missing** No untimed configuration example for Azure Repos. Identify repository enablement, pipeline scan tasks and PR reporting prerequisites. |
| 76 | **4.3-05** [Verify the GitHub Advanced Security connection to Defender](https://learn.microsoft.com/en-us/azure/defender-for-cloud/github-advanced-security-deploy) | — | — | `cp-multi-cloud` | **Partial** The overview question stops at the dashboard. Use the setup walkthrough to identify what links a repository finding to cloud context. |
| 77 | **4.3-06** [Scan an image and follow its digest into production](https://learn.microsoft.com/en-us/azure/defender-for-cloud/agentless-vulnerability-assessment-azure) | 4.3 step 4 | Investigation 4.3 | `cp-image-scan` | — |
| 77 | **4.3-07** [Run CodeQL in the build container](https://docs.github.com/en/code-security/tutorials/customize-code-scanning/run-in-a-container) | — | — | `cp-codeql` | **Partial** The local question identifies the scanner. Trace where checkout, initialization, compilation and analysis run in the workflow example. |
| 78 | **4.3-08** [Triage a Dependabot alert for an existing dependency](https://docs.github.com/en/code-security/concepts/supply-chain-security/dependabot-alerts) | 4.3 step 3 | Investigation 4.3 · `peer-4.3-a` | `cp-remediate` | — |

## 5 · Instrumentation

### 5.1 · Configuring monitoring

| Example | Task and reference | Guide step | Try | Sample question | Follow-up |
| ---: | --- | --- | --- | --- | --- |
| 79 | **5.1-01** [Turn a log query into a useful team alert](https://learn.microsoft.com/en-us/azure/azure-monitor/alerts/alerts-logic-apps?tabs=send-teams-message) | 5.1 step 2 | Investigation 5.1 | `cp-log-alert` | **Partial** Alerts and recipients have local practice. Sketch the link between a log search alert and a task in the team’s workflow. |
| 80 | **5.1-02** [Collect requests and dependencies in Application Insights](https://learn.microsoft.com/en-us/azure/azure-monitor/app/opentelemetry-enable) | 5.1 step 1 | Investigation 5.1 · `peer-5.1-b` | `cp-outgoing` | — |
| 80 | **5.1-03** [Connect a virtual machine to VM insights](https://learn.microsoft.com/en-us/azure/azure-monitor/vm/vminsights-enable-portal) | — | `peer-5.1-a` | — | **Partial** One review covers an absent signal. Trace the monitoring agent, data collection rule and destination for a new VM. |
| 80 | **5.1-04** [Collect Kubernetes logs with Container insights](https://learn.microsoft.com/en-us/azure/azure-monitor/containers/kubernetes-monitoring-enable) | 5.1 step 1 | — | `cp-pods` | **Partial** The local question identifies the service. Locate the collection settings, workspace and log streams for a new cluster. |
| 80 | **5.1-05** [Route storage logs to the right workspace](https://learn.microsoft.com/en-us/azure/storage/blobs/monitor-blob-storage) | 5.1 step 1 | Term Diagnostic setting | `cp-diagnostic` | — |
| 80 | **5.1-06** [Inspect network topology and connection health](https://learn.microsoft.com/en-us/azure/network-watcher/network-insights-overview) | — | — | — | **Missing** No local Network Insights exercise. Pick two endpoints and decide which topology view, health signal and connection test would narrow down a failure. |
| 81 | **5.1-07** [Create and filter an Insights chart in GitHub Projects](https://docs.github.com/en/issues/planning-and-tracking-with-projects/viewing-insights-from-your-project/configuring-charts) | — | — | — | **Missing** No local chart setup. Choose an issue filter and grouping for a chart of work by owner, then explain which items it omits. |
| 81 | **5.1-08** [Read GitHub Actions usage and performance insights](https://docs.github.com/en/organizations/collaborating-with-groups-in-organizations/viewing-github-actions-metrics-for-your-organization) | — | — | — | **Missing** No untimed GitHub metrics task. Identify which report would help with a slow workflow and which would help with usage trends. |
| 82 | **5.1-09** [Set up GitHub Actions failure notifications](https://docs.github.com/en/subscriptions-and-notifications/how-tos/managing-github-actions-notifications) | — | — | — | **Missing** No direct untimed configuration task. Contrast a personal failed-run notification with a workflow that alerts a shared channel. |
| 82 | **5.1-10** [Notify a team about an Azure Pipelines event](https://learn.microsoft.com/en-us/azure/devops/organizations/notifications/manage-team-group-global-organization-notifications?view=azure-devops) | 1.3 step 3 | — | `cp-hook-service` | **Partial** The question covers a custom webhook. Design a built-in subscription for a particular pipeline, outcome and recipient group. |

### 5.2 · Analyzing metrics and logs

| Example | Task and reference | Guide step | Try | Sample question | Follow-up |
| ---: | --- | --- | --- | --- | --- |
| 83 | **5.2-01** [Compare CPU, memory, disk and network evidence](https://learn.microsoft.com/en-us/azure/azure-monitor/vm/vminsights-performance) | — | — | `cp-metric-log` | **Partial** The local CPU question only selects an alert type. Compare four resource charts over the same time range before attributing a slowdown. |
| 84 | **5.2-02** [Compare usage with latency and failure trends](https://learn.microsoft.com/en-us/azure/azure-monitor/app/usage) | 5.2 step 2 | `peer-5.2-b` | `cp-p95` | **Partial** Latency and request counts have local practice. Use the usage walkthrough to distinguish users, sessions and events. |
| 85 | **5.2-03** [Follow a slow request through its distributed trace](https://learn.microsoft.com/en-us/azure/azure-monitor/app/app-map) | 5.2 step 3 | Investigation 5.2 | `cp-parent` | — |
| 86 | **5.2-04** [Filter, group and interpret telemetry with KQL](https://learn.microsoft.com/en-us/kusto/query/tutorials/learn-common-operators?view=microsoft-fabric) | 5.2 step 2 | Investigation 5.2 · `peer-5.2-a` | `cp-aggregate-filter` | — |
