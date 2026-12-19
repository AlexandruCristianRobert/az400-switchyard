# Lead a ticket service release

Take a 22-minute block after practising job conditions and artifact downloads. Choose **Refund a cancelled train** first. On another day try **Change a return ticket** without looking at your earlier answers. Each starts from its own pull request in Azure Repos and ends with a live traffic recommendation.

## How to study

| Study minutes | What to do |
| --- | --- |
| 0–5 | Inspect the target branch. Name what a fresh push should invalidate. Read the job output and predict the result if the last audit only partially succeeds. |
| 5–10 | Write down the merge commit, run ID and release version. Check whether the download happens inside that build. Separate permission to use a connection from permission to publish to the app. |
| 10–14 | Read the exact time at which checks started. Compare it with the approval window or the change in reviewers. |
| 14–19 | State what counts as a failure. Check the estimated traffic per version, calculate the candidate rate and choose an action. |
| 19–22 | Explain your choice out loud from memory. Answer the changed scenario before revealing its explanation. Revisit the documentation attached to one difficult decision. |

For a shorter second pass, revisit only your first incorrect recommendation. Identify the evidence that ruled it out and the effect the correction had on the release. Then try the other mission from memory.

## What changes during the run

Every decision has three choices. A second reviewer checks your recommendation before the release team acts. The record preserves your first choice even if the reviewer supplies a safe correction. Finish all seven steps, including steps after a mistake.

- A corrected branch policy or YAML gate changes which scheduled merge and build receipt you receive. The release manifest, Azure access review and traffic decision follow that receipt.
- A later arrival can put the stage inside the launch window. It can also put the start of checks on the opposite side of a shift change.
- The canary gets 10% of the requests. A late start can miss the afternoon rush. The decision then depends on whether the team has enough evidence to change traffic.
- The release clock uses simulated UTC. The counter records extra review minutes. A correction can overlap a wait for the launch window or the two-hour observation period.

The app never contacts Azure, runs a shell script, authenticates to a tenant or executes KQL. Merge hashes, pipeline runs, the custom role, access audits and telemetry are fictional. The time windows, correction costs, minimum sample size and failure limits are team rules for this exercise. Real release decisions require a workload-specific health model, enough observation time, incident response procedures and a verified recovery path.

## Product references

| Stage | What to check in Microsoft documentation |
| --- | --- |
| Protect the merge | [Azure Repos branch policies](https://learn.microsoft.com/en-us/azure/devops/repos/git/branch-policies?view=azure-devops) distinguish the trigger from the build requirement. The approval reset choices also differ in what happens to a wait or rejection. |
| Gate the package | A [custom condition](https://learn.microsoft.com/en-us/azure/devops/pipelines/process/conditions?view=azure-devops) must account for prior status. Compare the [job status functions and same-stage output syntax](https://learn.microsoft.com/en-us/azure/devops/pipelines/process/expressions?view=azure-devops). The fictional scripts use [logging commands](https://learn.microsoft.com/en-us/azure/devops/pipelines/scripts/logging-commands?view=azure-devops) to emit a decision and report the audit outcome. |
| Trace the build | For [DownloadPipelineArtifact@2](https://learn.microsoft.com/en-us/azure/devops/pipelines/tasks/reference/download-pipeline-artifact-v2?view=azure-pipelines), distinguish the pipeline definition ID from the build ID. Compare a current-run selection with a specific external run. |
| Check access | [Azure Resource Manager service connections](https://learn.microsoft.com/en-us/azure/devops/pipelines/library/connect-to-azure?view=azure-devops) support workload identity federation and individual pipeline authorization. [An Azure role assignment](https://learn.microsoft.com/en-us/azure/role-based-access-control/overview) connects the identity, permitted operations and scope. |
| Release the canary | [Approvals and checks](https://learn.microsoft.com/en-us/azure/devops/pipelines/process/approvals?view=azure-devops) explain when the reviewer list is fixed and when a deferred approval takes effect. |
| Measure failures | Verify [AppRequests field types](https://learn.microsoft.com/en-us/azure/azure-monitor/reference/tables/apprequests) and [UTC datetime values](https://learn.microsoft.com/en-us/kusto/query/scalar-data-types/datetime?view=microsoft-fabric). Compare [countif](https://learn.microsoft.com/en-us/kusto/query/countif-aggregation-function?view=microsoft-fabric) with [sumif](https://learn.microsoft.com/en-us/kusto/query/sumif-aggregation-function?view=microsoft-fabric). Review [grouped aggregation](https://learn.microsoft.com/en-us/kusto/query/summarize-operator?view=microsoft-fabric), [sum](https://learn.microsoft.com/en-us/kusto/query/sum-aggregation-function?view=microsoft-fabric) and [string prefix matching](https://learn.microsoft.com/en-us/kusto/query/startswith-operator?view=microsoft-fabric). |
| Decide on traffic | [Azure Well-Architected guidance on safe deployment](https://learn.microsoft.com/en-us/azure/well-architected/operational-excellence/safe-deployments) describes progressive exposure, meaningful health checks and recovery when the candidate causes a regression. |

<details>
<summary>Instructor notes and independent numerical checks</summary>

With no rework the two missions share a deliberately similar distribution of responses. The initial result should change when the service contract changes.

| Canary | Estimated requests | Conflicts | HTTP 5xx | Count both kinds | Count only 5xx |
| --- | ---: | ---: | ---: | ---: | ---: |
| Afternoon rush | 1,000 | 17 | 3 | 2.00% | 0.30% |
| Quieter window | 600 | 3 | 2 | 0.83% | 0.33% |

For refunds a conflict also counts as a failed operation. During the rush there are 20 failures among 1,000 candidate requests, above the team’s 1% limit. The older version has 45 failures in 9,000 requests. Combining both would give 65 in 10,000, hiding the candidate regression.

The exchange team treats conflicts as expected when another traveller books the requested seat. Its release gate considers 5xx errors. Three in 1,000 allows one more wave, to 25%. A quiet window for either mission supplies only 600 candidate requests, below the team’s floor of 900. Keep observing the 10% slice. In these examples all other checks are green and changing the traffic split is reversible.

</details>

## Model and tests

The entry point is [src/release/index.mjs](../src/release/index.mjs). Persist the mission ID and selected option IDs. Calling `simulate(id, picks)` replays the choices and returns fresh JSON-compatible data. The history contains the evidence as it appeared before each decision, the selected option, the explanation, a reference and the resulting board. The field `count` is the maximum of seven decisions. Completed choices are counted by `history.length`. To validate imported prefixes, use `validRun(id, picks)`.

Run `node --test tests/release-drill.test.mjs` to enumerate 4,374 complete paths and 6,560 states including prefixes and endpoints. The suite also parses the YAML alternatives, compares artifact selections with the simulated build receipts, checks time and reviewer boundaries, verifies the traffic arithmetic, and rejects malformed choice lists. The KQL tests check query structure and window boundaries. No service is provisioned.
