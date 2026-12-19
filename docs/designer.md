# Pipeline designer

Use **Free design** to predict what can start, what has to wait and what will still run after a failure. The same jobs can be shown as Azure Pipelines or GitHub Actions YAML. The designer calculates timing locally. It never queues a real run, executes a script or evaluates a cloud expression. Keep real credentials and private files out of the editor.

## A three-run experiment

Start from the original five jobs. Build takes 3 minutes. Unit takes 5 and Scan takes 4. Both need Build. Package takes 2 and needs both checks. Summary takes 1 and waits for Package with `always()`. Before each change, predict when Scan can start and whether Package will run.

| Setup | Unit | Scan | Package | Summary | Elapsed | Work |
| --- | --- | --- | --- | --- | --- | --- |
| One slot | 3–8 | 8–12 | 12–14 | 14–15 | 15 min | 15 job-minutes |
| Two slots | 3–8 | 3–7 | 8–10 | 10–11 | 11 min | 15 job-minutes |
| Two slots with a failed Scan | 3–8 | 3–7, fails | Skipped at 8 | 8–9 | 9 min | 13 job-minutes |

With one slot, Scan is ready at minute 3 and waits five minutes for Unit. A second slot lets those jobs overlap. A third would leave the 11-minute chain from Build through Unit, Package and Summary unchanged.

When Scan fails at minute 7, Unit still needs one more minute. The simulator resolves Package at minute 8 once both inputs have finished. Summary can then report the failure. Try removing its `always()` condition and predicting the effect. For another test, add an ordinary job that waits only for Summary. The original failure is still in that job’s dependency chain.

**Can a missing check hide in a healthy run?** Restore the original five jobs and use two slots. Remove Scan from the prerequisites of Package. When both tests pass, the run still takes 11 minutes because Unit finishes later. Now fail Scan. Package starts at minute 8 despite the failure. Restore the link and repeat the failure to verify the fix.

## Equivalent intent in the two files

| Intent | Azure Pipelines | GitHub Actions |
| --- | --- | --- |
| Select the run event | [`trigger: none`](https://learn.microsoft.com/en-us/azure/devops/pipelines/yaml-schema/trigger?view=azure-pipelines) disables push CI. Other trigger mechanisms can still exist. | [`on: workflow_dispatch`](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#workflow_dispatch) enables a manual run. The web button requires the file on the default branch. |
| Select a hosted image | Set [`pool.vmImage`](https://learn.microsoft.com/en-us/azure/devops/pipelines/yaml-schema/pool?view=azure-pipelines) once for these jobs. | Set [`runs-on`](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#jobsjob_idruns-on) on each job. |
| Declare a job | Put [`job` first](https://learn.microsoft.com/en-us/azure/devops/pipelines/yaml-schema/jobs-job?view=azure-pipelines) in a list item. | Use the [job ID as a mapping key](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#jobsjob_id). |
| Wait for other jobs | List IDs under [`dependsOn`](https://learn.microsoft.com/en-us/azure/devops/pipelines/process/phases?view=azure-devops#dependencies). | List IDs under [`needs`](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#jobsjob_idneeds). |
| Override the default check | Put `always()` in [`condition`](https://learn.microsoft.com/en-us/azure/devops/pipelines/process/conditions?view=azure-devops). | Put `always()` in [`if`](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#jobsjob_idif). |
| Show a harmless placeholder | One [`script` step](https://learn.microsoft.com/en-us/azure/devops/pipelines/yaml-schema/steps-script?view=azure-pipelines) echoes the job ID. | One [`run` step](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#jobsjob_idstepsrun) echoes the job ID. |

## How to read the timeline

- **Ready** is zero for a job with no prerequisites. Otherwise it is the latest end time among its direct prerequisites. **Queue time** is the interval from ready to start.
- **Slots** represent simultaneous workers. A waiting job with an earlier ready time goes first. A tie goes to the first declaration in the file. This gives repeatable comparisons. Providers control their own dispatch order. Azure describes [agent and parallel job requirements](https://learn.microsoft.com/en-us/azure/devops/pipelines/process/phases?view=azure-devops), and GitHub describes [parallel jobs](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#jobs).
- **Elapsed** ends with the last completed job. **Work** adds the running time of all jobs. The selected failure consumes its full duration. Skips consume no work and occupy no slot. The simulator resolves all immediate skips before breaking ties for newly eligible jobs.
- **Success** checks the dependency chain. Azure documents [recursive checks for jobs in one pool](https://learn.microsoft.com/en-us/azure/devops/pipelines/process/conditions?view=azure-devops). GitHub describes [failure and skip propagation](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#jobsjob_idneeds). In this model, `always()` changes only the condition of the job carrying it. That job still waits for its dependencies, and a successful report does not clear an earlier failure.
- **Scope** is one Azure stage with a shared pool or one GitHub workflow. The simulation leaves out cancellation, retries, approvals, provisioning, matrices and step execution. Review the [Azure status functions](https://learn.microsoft.com/en-us/azure/devops/pipelines/process/expressions?view=azure-devops#job-status-check-functions) and [GitHub guidance on `always()`](https://docs.github.com/en/actions/reference/workflows-and-actions/expressions#always) before using conditions in a real deployment.

## Editing boundaries

The shared editor accepts one to eight jobs. IDs start with an ASCII letter and contain at most 18 letters, digits or underscores. Match the exact case of the ID in every reference. Two IDs that differ only by case would be ambiguous here. Forward references work. Repeated dependencies, missing jobs, self-links and cycles require a repair.

These limits keep the exercise portable. Compare the [Azure naming rules](https://learn.microsoft.com/en-us/azure/devops/organizations/settings/naming-restrictions?view=azure-devops) and [reserved deployment keywords](https://learn.microsoft.com/en-us/azure/devops/pipelines/process/deployment-jobs?view=azure-devops) with [GitHub’s job ID rules](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#jobsjob_id). The editor reserves the exact names `deploy`, `deployment`, `true`, `false`, `null`, `yes`, `no`, `on`, `off`, `prototype` and names inherited from `Object.prototype`, ignoring case.

Keep the generated trigger, `ubuntu-latest` image and single `echo ID` step for each job. A rename also needs a matching echo and updated references. Omit a condition for normal success or set it to `always()`. GitHub’s optional expression braces are supported. Other expressions and extra YAML fields get a diagnostic.

Formatting preserves job order, IDs, dependency order and the condition choice. It standardizes indentation, quotes, event syntax and list layout, omits empty dependency lists and drops comments. A single prerequisite can be a string or a list. Slots (1–4), whole minutes per job (1–20) and the optional failure are simulation controls outside the YAML.

The [lightweight graph validator](../src/designer/shape.mjs) also checks saved graphs. The [engine](../src/designer/engine.mjs) uses the [bounded YAML reader](../src/pipeline/yaml.mjs) and returns source lines for job IDs and edit problems. Run `node --test tests/designer-engine.test.mjs` to check both file formats, diagnostics, failure propagation, slot usage and dispatch order.
