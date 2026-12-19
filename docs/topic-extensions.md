# Practice the same skill in a new situation

These 27 questions provide a second problem for each practice item that previously had no close match. Fourteen cover builds, deployment or infrastructure. Each question includes a small exhibit, feedback for every choice and a follow-up with a new constraint or goal. The scenarios and data are fictional. Your results here cannot predict an exam score.

## A ten-minute pipeline review

1. **Start with a decision you missed or guessed.** Read the example first. Name the setting, event or quantity that controls the result. For a schedule question, write down the clock and the trigger source separately.
2. **Make a prediction before looking at the choices.** For a deployment, draw one row per batch and leave space for any work that runs only once.
3. **Check the feedback.** Explain why the closest alternative fails under the stated conditions. Say what would need to change to make it work.
4. **Try the follow-up from memory.** Return the next day and repeat the decision with the original context. If your explanation still depends on remembering a choice’s position, revisit the product reference.

## Question map

Each ID in the table has a matching original ID without the `xt-` prefix. The two questions share a topic and can be studied in either order. These IDs are for locating entries in [the question data](../src/extensions/topics.mjs).

| Topic | Question | Decision to practice | Product reference |
| --- | --- | --- | --- |
| 1.1 | `xt-cp-portfolio` | Predict which items appear in a saved project view as the iteration changes. | [Filtering project views](https://docs.github.com/en/issues/planning-and-tracking-with-projects/customizing-views-in-your-project/filtering-projects) · [Single select](https://docs.github.com/en/issues/planning-and-tracking-with-projects/understanding-fields/about-single-select-fields) · [Iterations](https://docs.github.com/en/issues/planning-and-tracking-with-projects/understanding-fields/about-iteration-fields) |
| 1.2 | `xt-cp-recovery` | Explain how an earlier alert can change the interpretation of a faster restoration. | [Azure reliability metrics](https://learn.microsoft.com/en-us/azure/well-architected/reliability/metrics) |
| 1.3 | `xt-cp-markdown-link` | Make a guide display the same image on GitHub and in a local preview. | [Relative links and images](https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax) |
| 1.3 | `xt-cp-api-response` | Constrain a collection that can return zero or many stations. | [Schema objects](https://spec.openapis.org/oas/v3.1.1.html) · [Array validation](https://json-schema.org/understanding-json-schema/reference/array) |
| 2.2 | `xt-cp-lost-ref` | Locate the state immediately before an amend using the local reflog. | [Reflog selectors](https://git-scm.com/docs/git-reflog) · [Create a branch](https://git-scm.com/docs/git-branch) |
| 2.2 | `xt-cp-range-read` | Determine which commits a two-dot range includes across a merge. | [Revision ranges](https://git-scm.com/docs/gitrevisions) |
| 2.2 | `xt-cp-worktree-hotfix` | Start a repair without disturbing local edits in an existing checkout. | [Worktree add](https://git-scm.com/docs/git-worktree) · [Branch creation](https://git-scm.com/docs/git-branch) |
| 3.1 | `xt-cp-calver` | Apply one publication policy across the month boundary. | [Calendar version components](https://calver.org/) |
| 3.2 | `xt-cp-result-merge` | Count published runs for three separate groups of JUnit files. | [Publish Test Results task](https://learn.microsoft.com/en-us/azure/devops/pipelines/tasks/reference/publish-test-results-v2?view=azure-pipelines) |
| 3.3 | `xt-cp-private-agent` | Preserve hosted compilation while testing a private endpoint. | [Azure Pipelines pool syntax](https://learn.microsoft.com/en-us/azure/devops/pipelines/yaml-schema/pool?view=azure-pipelines) · [Agent connectivity](https://learn.microsoft.com/en-us/azure/devops/pipelines/agents/agents?view=azure-devops) |
| 3.3 | `xt-cp-platform` | Find the missing prerequisite for a manual workflow run. | [Running a workflow manually](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow) · [Workflow triggers](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax) |
| 3.3 | `xt-cp-github-app` | Identify which checks can repeat and which run owns the retry. | [Azure Pipelines GitHub Checks](https://learn.microsoft.com/en-us/azure/devops/pipelines/repos/github?view=azure-devops) |
| 3.3 | `xt-cp-matrix-finish` | Predict the impact of a failing required or preview job. | [Matrix failure handling](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax) |
| 3.4 | `xt-cp-schedule-shadow` | Check whether a proposed trigger supplies a stage condition’s input. | [Azure scheduled triggers](https://learn.microsoft.com/en-us/azure/devops/pipelines/process/scheduled-triggers?view=azure-devops) · [Cron variable](https://learn.microsoft.com/en-us/azure/devops/pipelines/build/variables?view=azure-devops) |
| 3.5 | `xt-cp-rolling` | Calculate the availability floor and the size limit during an update. | [Rolling update strategy](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/) |
| 3.6 | `xt-cp-ordered-releases` | Identify which deployment is eligible when a busy environment becomes free. | [Exclusive lock checks](https://learn.microsoft.com/en-us/azure/devops/pipelines/process/approvals?view=azure-devops) |
| 3.8 | `xt-cp-flaky` | Trace a flaky test record between branches and pipelines. | [Flaky test management](https://learn.microsoft.com/en-us/azure/devops/pipelines/test/flaky-test-management?view=azure-devops) |
| 3.8 | `xt-cp-classic` | Preserve a weekly start and a nonsecret setting in a new YAML build. | [Classic to YAML migration](https://learn.microsoft.com/en-us/azure/devops/pipelines/release/from-classic-pipelines?view=azure-devops) · [Cron and weekdays](https://learn.microsoft.com/en-us/azure/devops/pipelines/process/scheduled-triggers?view=azure-devops) |
| 3.9 | `xt-cp-param-secure` | Pass a sensitive list without converting it to text. | [Secure Bicep parameters](https://learn.microsoft.com/en-us/azure/azure-resource-manager/bicep/parameters) · [Sealed types](https://learn.microsoft.com/en-us/azure/azure-resource-manager/bicep/user-defined-data-types) |
| 3.9 | `xt-cp-batch-math` | Fit a series of deployments and one final check into a maintenance window. | [Bicep batch deployment](https://learn.microsoft.com/en-us/azure/azure-resource-manager/bicep/loops) |
| 3.9 | `xt-cp-loop-index` | Trace the names of modules when one site skips deployment. | [Bicep array loops and conditions](https://learn.microsoft.com/en-us/azure/azure-resource-manager/bicep/loops) · [Array syntax](https://learn.microsoft.com/en-us/azure/azure-resource-manager/bicep/data-types) |
| 4.1 | `xt-cp-triage` | Separate the actions available on an issue from those on shared label definitions. | [Repository role permissions](https://docs.github.com/en/organizations/managing-user-access-to-your-organizations-repositories/managing-repository-roles/repository-roles-for-an-organization) |
| 4.1 | `xt-cp-contract` | Give an external reviewer only the requested project access. | [Managing project access](https://docs.github.com/en/issues/planning-and-tracking-with-projects/managing-your-project/managing-access-to-your-projects) · [Outside collaborators](https://docs.github.com/en/organizations/managing-user-access-to-your-organizations-repositories/managing-outside-collaborators/adding-outside-collaborators-to-repositories-in-your-organization) |
| 4.1 | `xt-cp-entitlement` | Use both service access and repository permissions to review five clone attempts. | [Stakeholder access by service](https://learn.microsoft.com/en-us/azure/devops/organizations/security/stakeholder-access?view=azure-devops) · [Repository permissions](https://learn.microsoft.com/en-us/azure/devops/repos/git/set-git-repository-permissions?view=azure-devops) · [Access levels](https://learn.microsoft.com/en-us/azure/devops/organizations/security/access-levels?view=azure-devops) |
| 4.3 | `xt-cp-multi-cloud` | Evaluate the strength of the evidence for workload impact and scanner coverage. | [Defender for Cloud DevOps security](https://learn.microsoft.com/en-us/azure/defender-for-cloud/defender-for-devops-introduction) · [Repo discovery](https://learn.microsoft.com/en-us/azure/defender-for-cloud/quickstart-onboard-devops) |
| 5.1 | `xt-cp-availability` | Distinguish two HTTP 200 responses using the available response text. | [Standard availability tests](https://learn.microsoft.com/en-us/azure/azure-monitor/app/availability) |
| 5.1 | `xt-cp-pods` | Trace each log stream through two namespace filters. | [Container log filtering](https://learn.microsoft.com/en-us/azure/azure-monitor/containers/kubernetes-data-collection-configmap) |

## Where the example stops

- The outage report defines its own start and stop events. Teams may use different boundaries for recovery metrics. The release system also sets its own UTC calendar and counter policy.
- The migration exercise states a fixed offset. For a real conversion, check the offset on the intended day and account for any weekday change. The other scheduling exercise asks whether a UI schedule supplies the same information as a YAML trigger.
- The rolling update starts with healthy replicas and ignores terminating Pods. The batch exercise assumes equal task durations and excludes unlisted overhead. Neither calculation promises live deployment speed.
- The examples list effective permissions and any special policy assumptions. Check the actual grants, access level and target resource when diagnosing a real user’s access.

## Verification

Run `node --test tests/topic-extensions.test.mjs` from the project root. The [checks](../tests/topic-extensions.test.mjs) cover 20 single-answer and seven two-answer questions, all 1,320 answer orders and 34,560 selections across those orders. They parse relevant exhibits and independently calculate values including the rollout limits, test-run totals, recovery intervals and deployment batches. The product links above support behaviors that depend on the service. These tests run locally without calling cloud APIs.
