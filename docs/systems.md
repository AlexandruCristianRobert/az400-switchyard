# Interactive examples for teams, source control, security and monitoring

Each of these 37 short lessons starts with an ungraded experiment. The inputs change a small, fictional situation. A learner can compare what happened, explain why and try a different problem in the lesson’s scored section. All 109 outcomes are local examples. They use no cloud subscription, live credentials or telemetry.

## A ten-minute exercise for a pipeline learner

1. **Open 1.2-06.** Predict whether eight alerts on rollout A should change the failure rate. Next, split those alerts across A and B. Explain which count belongs in the denominator.
2. **Open 4.2-03.** Start with a subject mismatch. Restore trust and identify which service now refuses the request. Grant the narrow read permission in the example and trace the successful path.
3. **Open 5.1-08.** Add four minutes of queue time and then four minutes of execution time in separate runs. Explain how an identical wait for feedback can produce different runner usage.
4. **Try the new scenario in your weakest lesson.** Before checking, describe the evidence that would change your decision. Return later and see whether you can explain the same rule with the example closed.

In the app, use **Learn → Short lessons**. The references below are internal lesson IDs. For example, append `#/brief/1.2-06` to the app address to open the deployment example.

## What each comparison holds constant

The source column points to the underlying product behavior or measurement. Names, times, incident records, alert thresholds, dates, capacities, deployment history and sample permissions belong to these examples. They are illustrative teaching inputs.

| Lesson | Comparison | Product reference |
| --- | --- | --- |
| 1.1-02 | Watch the next untagged reply and the later personal mention after clearing a notice. | [GitHub inbox](https://docs.github.com/en/subscriptions-and-notifications/how-tos/viewing-and-triaging-notifications/managing-notifications-from-your-inbox) |
| 1.2-03 | Keep the bot report fixed. The team measures request to first human reply or the current time. | [Azure Repos filters](https://learn.microsoft.com/en-us/azure/devops/repos/git/view-pull-requests?view=azure-devops) |
| 1.2-04 | Use the exact sample pass-rate fraction with NotImpacted and NotExecuted handled separately. | [Analytics query](https://learn.microsoft.com/en-us/azure/devops/report/powerbi/sample-test-analytics-pass-rate-trend-test?view=azure-devops) |
| 1.2-05 | Count distinct repositories when two tools flag the same repository. | [Security overview](https://docs.github.com/en/code-security/how-tos/view-and-interpret-data/analyze-organization-data/viewing-security-insights) |
| 1.2-06 | Count deployments requiring immediate intervention. A deployment can raise many alerts. | [DORA metrics](https://dora.dev/guides/dora-metrics/) |
| 1.2-07 | Average the two detection-to-restoration intervals. Closing a ticket is separate. | [Azure reliability metrics](https://learn.microsoft.com/en-us/azure/well-architected/reliability/metrics) |
| 1.3-01 | Test a relative file path separately from Mermaid rendering. | [Wiki syntax](https://learn.microsoft.com/en-us/azure/devops/project/wiki/markdown-guidance?view=azure-devops) |
| 1.3-03 | Compare the current generated document with a prior document and a sample response. | [ASP.NET Core OpenAPI](https://learn.microsoft.com/en-us/aspnet/core/fundamentals/openapi/aspnetcore-openapi?view=aspnetcore-10.0) |
| 1.3-04 | Change the endpoints on a linear commit history. Group the included subjects by author. | [Git shortlog](https://git-scm.com/docs/git-shortlog) · [Revision ranges](https://git-scm.com/docs/gitrevisions) |
| 1.3-06 | Limit a new connection to the pilot repositories with an authorized operator. | [Azure Boards connection](https://learn.microsoft.com/en-us/azure/devops/boards/github/connect-to-github?view=azure-devops) |
| 1.3-07 | Keep the creation event fixed. Change the area or work item type. | [Boards for Teams](https://learn.microsoft.com/en-us/azure/devops/boards/integrations/boards-teams?view=azure-devops) |
| 2.2-02 | Compare the placeholder, active filters and retrieved image in a clean clone. | [git-fat project](https://github.com/jedbrown/git-fat/blob/master/README.md) |
| 2.2-03 | Keep background maintenance active while changing the cone-mode sparse selection. | [Scalar](https://git-scm.com/docs/scalar) · [Sparse checkout](https://git-scm.com/docs/git-sparse-checkout) |
| 2.2-04 | Compare the local checkout with the pin recorded in the shared parent. | [Git submodules](https://git-scm.com/book/en/v2/Git-Tools-Submodules) |
| 2.2-05 | Keep inherited Read. Change the grants on one repository with an unprotected branch. | [Azure Repos grants](https://learn.microsoft.com/en-us/azure/devops/repos/git/set-git-repository-permissions?view=azure-devops) · [Permission reference](https://learn.microsoft.com/en-us/azure/devops/organizations/security/permissions?view=azure-devops) |
| 2.2-08 | Track historical copies separately from the validity of the old password. | [GitHub incident guidance](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository) |
| 4.1-01 | Delete and recreate the function app. Compare the lifetimes of its credentials and principals. | [Microsoft Entra service accounts](https://learn.microsoft.com/en-us/entra/architecture/secure-service-accounts) · [App identity lifetimes](https://learn.microsoft.com/en-us/azure/app-service/overview-managed-identity) · [Certificate credentials](https://learn.microsoft.com/en-us/entra/identity-platform/certificate-credentials) |
| 4.1-03 | Compare repository selection and expiry on an approved read-only token. | [Fine-grained GitHub tokens](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens) |
| 4.1-05 | Observe the next request after regeneration and after updating the stored value. | [Azure DevOps PATs](https://learn.microsoft.com/en-us/azure/devops/organizations/accounts/use-personal-access-tokens-to-authenticate?view=azure-devops) |
| 4.1-07 | Combine two group assignments at the same scope for an ordinary member. | [Azure DevOps permissions](https://learn.microsoft.com/en-us/azure/devops/organizations/security/about-permissions?view=azure-devops) |
| 4.1-09 | Change area ownership separately from the sprint calendar. | [Azure Boards areas and iterations](https://learn.microsoft.com/en-us/azure/devops/organizations/settings/about-areas-iterations?view=azure-devops) · [Including subareas](https://learn.microsoft.com/en-us/azure/devops/organizations/settings/set-area-paths?view=azure-devops) |
| 4.2-01 | Compare a pinned key and a cached versionless reference before and after a client refresh. | [Azure Key Vault rotation](https://learn.microsoft.com/en-us/azure/key-vault/keys/how-to-configure-key-rotation) |
| 4.2-03 | Find the first failure at federation or at the protected data operation. | [Workload identity federation](https://learn.microsoft.com/en-us/azure/devops/pipelines/release/configure-workload-identity?view=azure-devops) · [Federated claims](https://learn.microsoft.com/en-us/entra/workload-id/workload-identity-federation) · [Blob data roles](https://learn.microsoft.com/en-us/azure/storage/blobs/assign-azure-role-data-access) |
| 4.3-02 | Vary the access level and third-party OAuth setting for a collection administrator. | [Defender onboarding](https://learn.microsoft.com/en-us/azure/defender-for-cloud/quickstart-onboard-devops) |
| 4.3-04 | Keep the default and target branches distinct and check for a scanning validation build. | [PR annotations](https://learn.microsoft.com/en-us/azure/devops/repos/security/configure-github-advanced-security-features?view=azure-devops) |
| 4.3-05 | Track a build into its image and a production pod. Missing inventory leaves deployment unknown. | [Defender deployment evidence](https://learn.microsoft.com/en-us/azure/defender-for-cloud/github-advanced-security-deploy) |
| 4.3-07 | Use a fresh traced Java compile in the same container as CodeQL or in a second one. | [CodeQL containers](https://docs.github.com/en/code-security/tutorials/customize-code-scanning/run-in-a-container) |
| 5.1-01 | Count grouped rows, total the column or inspect its maximum in one evaluation window. | [Alert actions](https://learn.microsoft.com/en-us/azure/azure-monitor/alerts/alerts-logic-apps?tabs=send-teams-message) · [Alert measurements](https://learn.microsoft.com/en-us/azure/azure-monitor/alerts/alerts-create-log-alert-rule) |
| 5.1-03 | Keep event routing active and vary the rule for performance counters. | [VM data collection](https://learn.microsoft.com/en-us/azure/azure-monitor/vm/monitor-virtual-machine-data-collection) |
| 5.1-04 | Compare namespace, stream and the intersection of both filters. | [ContainerLogV2 schema](https://learn.microsoft.com/en-us/azure/azure-monitor/reference/tables/containerlogv2) |
| 5.1-06 | Direct the same source to two ports with independently observed TCP outcomes. | [Connection Monitor](https://learn.microsoft.com/en-us/azure/network-watcher/connection-monitor-create-using-portal) · [Topology](https://learn.microsoft.com/en-us/azure/network-watcher/network-insights-topology) · [Resource Health](https://learn.microsoft.com/en-us/azure/service-health/resource-health-overview) |
| 5.1-07 | Count current items by iteration and priority. Apply one or two filters. | [Projects charts](https://docs.github.com/en/issues/planning-and-tracking-with-projects/viewing-insights-from-your-project/configuring-charts) · [Archived items](https://docs.github.com/en/issues/planning-and-tracking-with-projects/viewing-insights-from-your-project/about-insights-for-projects) |
| 5.1-08 | Hold the end-to-end wait constant in two runs with different queuing and execution times. | [Actions metrics](https://docs.github.com/en/organizations/collaborating-with-groups-in-organizations/viewing-github-actions-metrics-for-your-organization) |
| 5.1-09 | Distinguish a personal notice from a workflow message sent to the team. | [Workflow notifications](https://docs.github.com/en/actions/concepts/workflows-and-actions/notifications-for-workflow-runs) · [Workflow conditions](https://docs.github.com/en/actions/reference/workflows-and-actions/expressions) |
| 5.1-10 | Hold a matching work item edit fixed. Change only delivery to members, a role or an address. | [Team subscriptions](https://learn.microsoft.com/en-us/azure/devops/organizations/notifications/manage-team-group-global-organization-notifications?view=azure-devops) |
| 5.2-01 | Normalize rate measures to known example limits. Disk occupancy is a separate measure. | [VM performance](https://learn.microsoft.com/en-us/azure/azure-monitor/vm/vminsights-performance) |
| 5.2-02 | Count the same five events by anonymous browser identifiers and sessions. | [Application Insights usage](https://learn.microsoft.com/en-us/azure/azure-monitor/app/usage) |

## Model and checks

[`systems.mjs`](../src/diagrams/systems.mjs) exports a plain object keyed by lesson ID. Every example has two or three named states with a prompt, context and short explanation of each outcome. Switching a state selects a complete snapshot. A learner can compare the first and last states directly or revisit an intermediate step.

- The eight bar charts keep the same units, row order and maximum throughout an experiment. Counts represent the named objects in each row. The percentages in 5.2-01 use the stated limits for that one VM.
- Twelve paths follow a sequence. A blocked request can leave a later step unattempted, which carries different evidence from a failed request.
- Seventeen lists compare which items, permissions, files or recipients are affected by a change.
- Every state has a visible change in text or numbers. Colour is supplementary. The model contains no answer key and stores no score or user data.

Run the following command at the project root to verify the diagram data and the associated lessons.

```sh
node --test tests/systems.test.mjs tests/bridge-teams.test.mjs tests/bridge-ops.test.mjs
```

The checks compare lesson IDs, validate the row structure, test text length and detect duplicated transfer answers. They also recompute examples including pass rates, deployment failures, elapsed time, overlap between alert populations, Git ranges, runner usage and session counts. These deterministic checks cannot verify live cloud behavior. Recheck the relevant source when changing an example.
