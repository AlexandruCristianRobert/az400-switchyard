# Follow-up questions for placement and rehearsals

The [rehearsal extensions](../src/extensions/rehearsal.mjs) cover 34 decisions that previously had no standalone practice match. Each has one core exercise and one challenge. All 68 questions include their own evidence, a rule, an explanation for every choice and a short changed scenario that works even when the report does not display the original exhibit.

The collection contains 41 single-answer and 27 two-answer exercises. Learners can try the second exercise after a mistake without opening a different assessment or a shared case study. Keep the assessment forms and their scores separate from this practice.

## Using the data

Import the named export `rehearsalExtensions`. The ID suffix `-1` identifies core practice and `-2` identifies the challenge. The `original` field identifies the associated assessment item for routing only. The question is complete on its own.

- Preserve `topic` when registering the exercise. Use the existing activity destination for the associated decision.
- For a related set, exclude the current item and everything already in the session. A follow-up may point to its standalone partner. Never add the source assessment item to the related set.
- Keep answer keys attached to the original option indices when the app shuffles choices. Two-answer selections accept either order.
- Use `tip.prompt` for the extra scenario and reveal `tip.answer` on request. The self-check is unscored.

## Editorial references

Each exercise links to its product documentation. The references below also help an editor compare the two decisions in each pair.

| Pair prefix | Core exercise | Challenge | Product guidance |
| --- | --- | --- | --- |
| `xr-p02` | Combine a past assignment and a live state | Identify missing evidence for transition order | [Azure Boards historical assignment queries](https://learn.microsoft.com/en-us/azure/devops/boards/queries/wiql-syntax?view=azure-devops) and [Azure Boards query operators](https://learn.microsoft.com/en-us/azure/devops/boards/queries/query-operators-variables?view=azure-devops) |
| `xr-p05` | Follow a stage-filtered pipeline handoff | Resolve the YAML branch for a shared repository | [Pipeline completion triggers](https://learn.microsoft.com/en-us/azure/devops/pipelines/process/pipeline-triggers?view=azure-devops) |
| `xr-p06` | Let a tester opt into a slot | Compare exposure by clients and by requests | [App Service slot routing](https://learn.microsoft.com/en-us/azure/app-service/deploy-staging-slots) |
| `xr-p08` | Refresh a queued credential snapshot | Trace two jobs across a rotation | [When GitHub Actions reads secrets](https://docs.github.com/en/actions/reference/security/secrets) |
| `xr-a01` | Compare a skipped workflow and a skipped job | Evaluate mixed pull request diffs | [GitHub required status checks](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/troubleshooting-required-status-checks) and [Workflow path filters and pending checks](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax) |
| `xr-a02` | Observe a project’s auto-add events | Cover a second repository and its old issues | [Adding project items automatically](https://docs.github.com/en/issues/planning-and-tracking-with-projects/automating-your-project/adding-items-automatically) |
| `xr-a05` | Inspect a template check on a connection | Resolve the expected template path and ref | [Required template checks](https://learn.microsoft.com/en-us/azure/devops/pipelines/process/approvals?view=azure-devops) |
| `xr-a07` | Handle a verdict sent in the first response | Keep an external request pending until its verdict | [Azure Pipelines function check modes](https://learn.microsoft.com/en-us/azure/devops/pipelines/process/invoke-checks?view=azure-devops) |
| `xr-a09` | Filter by the target test case priority | Keep every top-level story in a linked report | [Azure Boards direct-links queries](https://learn.microsoft.com/en-us/azure/devops/boards/queries/using-queries?view=azure-devops) |
| `xr-a21` | Repair a connection after staff turnover | Audit ownership across several flows | [Power Automate shared flows and connections](https://learn.microsoft.com/en-us/power-automate/create-team-flows) and [Teams Workflows ownership](https://learn.microsoft.com/en-us/microsoftteams/m365-custom-connectors) |
| `xr-a25` | Investigate a successful automated label change | Choose a deliberate workflow handoff | [Triggers from a GitHub Actions workflow](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow) |
| `xr-a27` | Count alerts from several upstream workflows | Separate branch restrictions from job conditions | [GitHub workflow_run conclusions](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#workflow_run) |
| `xr-a28` | Identify the policy applied to a direct push | Audit a manager’s rights during PR completion | [Git branch bypass permissions](https://learn.microsoft.com/en-us/azure/devops/repos/git/branch-permissions?view=azure-devops) |
| `xr-a29` | Locate the file defining a restricted job | Verify an audited tag and full commit ID | [Workflow access to larger runners](https://docs.github.com/en/enterprise-cloud@latest/actions/how-tos/manage-runners/larger-runners/control-access) |
| `xr-a33` | Classify an unintended script exit | Bound a regression near skipped commits | [Automated git bisect runs](https://git-scm.com/docs/git-bisect) and the [first-run guard for 126 and 127](https://github.com/git/git/blob/master/builtin/bisect.c#L1190-L1223) |
| `xr-a35` | Identify a label URL’s destination | Trace a new revision as it becomes ready | [Container Apps revision labels](https://learn.microsoft.com/en-us/azure/container-apps/revisions) |
| `xr-a36` | Combine labels and revision names | Keep a three-way split on reviewed builds | [Azure CLI Container Apps traffic settings](https://learn.microsoft.com/en-us/cli/azure/containerapp/ingress/traffic?view=azure-cli-latest) |
| `xr-a37` | Find a platform provisioning message | Aggregate application events per revision | [Container Apps Log Analytics tables](https://learn.microsoft.com/en-us/azure/container-apps/log-monitoring) |
| `xr-b01` | Find which issue can start first | Correct a reversed issue dependency | [Issue dependency relationships](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/creating-issue-dependencies) |
| `xr-b04` | Diagnose repeated test execution | Configure a duration target in VSTest | [VSTest multi-agent distribution](https://learn.microsoft.com/en-us/azure/devops/pipelines/tasks/reference/vstest-v3?view=azure-pipelines) |
| `xr-b06` | Determine the two cross-project grants | Compare consumers running as distinct identities | [Azure Pipelines job authorization scope](https://learn.microsoft.com/en-us/azure/devops/pipelines/process/access-tokens?view=azure-devops) |
| `xr-b08` | Check container job host placement | Resolve a Linux runtime incompatibility | [Azure Pipelines job container requirements](https://learn.microsoft.com/en-us/azure/devops/pipelines/process/container-phases?view=azure-devops) |
| `xr-b16` | Separate stage start from stage duration | Evaluate two waiting runs before timeout | [Business Hours resource checks](https://learn.microsoft.com/en-us/azure/devops/pipelines/process/approvals?view=azure-devops) |
| `xr-b17` | Limit annotations to changes in the PR | Review build validation and annotation thresholds | [Defender for Cloud PR annotations](https://learn.microsoft.com/en-us/azure/defender-for-cloud/enable-pull-request-annotations) |
| `xr-b19` | Inspect what stays on disk after a stash | Keep a staged change ready for testing | [Git stash file selection](https://git-scm.com/docs/git-stash) |
| `xr-b23` | Follow a secret name across two stores | Use different reader credentials for each actor | [Dependabot workflows and secrets](https://docs.github.com/en/code-security/reference/supply-chain-security/troubleshoot-dependabot/dependabot-on-actions) |
| `xr-b24` | Evaluate two Boolean switches | Combine a string choice and a Boolean expression | [Typed manual workflow inputs](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#onworkflow_dispatchinputs) |
| `xr-b26` | Compare runner usage by platform | Reconcile metrics across reporting systems | [Organization GitHub Actions metrics](https://docs.github.com/en/organizations/collaborating-with-groups-in-organizations/viewing-github-actions-metrics-for-your-organization) |
| `xr-b30` | Identify the closest central package file | Apply a project exception after a parent import | [NuGet central package management](https://learn.microsoft.com/en-us/nuget/consume-packages/central-package-management) |
| `xr-b32` | Recompute shares after a failover | Compare origin selection at different edges | [Azure Front Door origin routing](https://learn.microsoft.com/en-us/azure/frontdoor/routing-methods) |
| `xr-b34` | Predict cleanup of a reused workspace | Preserve an approved artifact across workers | [Agent workspace cleanup options](https://learn.microsoft.com/en-us/azure/devops/pipelines/process/phases?view=azure-devops) |
| `xr-b36` | Apply an exact key selection | Resolve three overlapping configuration calls | [.NET App Configuration selectors](https://learn.microsoft.com/en-us/azure/azure-app-configuration/reference-dotnet-provider) |
| `xr-b37` | Diagnose a single faulty replica | Maintain service identities through autoscaling | [Application Map role names and nodes](https://learn.microsoft.com/en-us/azure/azure-monitor/app/app-map) |
| `xr-b39` | Trace simultaneous threshold decisions | Choose a sampling interval and approval order | [Classic deployment gate evaluation](https://learn.microsoft.com/en-us/azure/devops/pipelines/release/approvals/gates?view=azure-devops) |

For additional context, the linked-report example relies on [test case priority filters](https://learn.microsoft.com/en-us/azure/devops/test/reference-qa?view=azure-devops) and the [Tested By relationship](https://learn.microsoft.com/en-us/azure/devops/boards/queries/link-type-reference?view=azure-devops). The workspace example uses [pipeline artifacts for transfers between jobs](https://learn.microsoft.com/en-us/azure/devops/pipelines/artifacts/pipeline-artifacts?view=azure-devops).

## Verification

Run `node --test tests/rehearsal-extensions.test.mjs` from the project root. The [tests](../tests/rehearsal-extensions.test.mjs) check the pairs against all three assessment forms and confirm that each exercise can recommend its partner without linking back to the source assessment. They run all 4,224 answer orders through the practice engine, testing 119,424 combinations of order and selection. They also recompute selected answers from the evidence, including stage times, client percentages, origin eligibility and simultaneous gate thresholds.

These checks validate local content and scoring. They do not execute live deployments or verify behavior inside a customer tenant. When product behavior changes, recheck both the rule and the follow-up answer against the linked documentation.
