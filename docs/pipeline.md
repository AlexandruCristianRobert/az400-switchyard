# Switchyard pipeline workshop

Edit the YAML for a fictional travel booking service. Predict a result, run all cases, then fix one counterexample at a time. Try again with the hints and reference solution closed. A useful final check is to explain what breaks if you remove one dependency, permission or condition.

The 24 exercises cover 212 scenarios. The suggested times add up to 224 minutes of practice. Within a three-hour study day, reserve 30 to 50 minutes for a group of related exercises. On the next day, repeat a missed exercise without the solution and explain the first failed case in your own words.

## Read the trace

In **Wait for both checks**, Fares takes three simulated minutes and Tickets takes five. Two agents are available. With only Fares in the dependency list, Package starts at minute 3 while Tickets is still running. A passing run can therefore hide the defect. The slow-check and failed-check cases expose it in different ways.

```yaml
- job: Package
  dependsOn: [Fares, Tickets]
  steps:
  - script: npm run package
```

The repaired job starts at minute 5 and finishes at minute 7. Both test jobs still start at minute 0. If Tickets fails, Package stays skipped. Putting Tickets after Fares would protect the package while giving up useful parallelism.

A **passing case** means the observed behavior matches the requirement. A failed test job, a canceled command or a skipped deployment can all be correct. For example, when packaging itself fails, hiding that error with `continueOnError` would turn the case into a mismatch. When no run queues, inspect the event and the trigger filters.

Times are offsets in minutes from the start of the simulated run. Skipped jobs consume no agent time. An Azure stage or a GitHub job can wait for an environment review. Its trace reports the time spent waiting in `wait`. Subtract this from `start` to find the minute the review began. A rejected review can consume time even though no deployment command ran.

## What the simulator does

- A local parser reads one YAML document, validates the supported fields, checks references and rejects dependency cycles. Errors point to a source line. Windows and Unix line endings, ordinary YAML comments, flow lists and block scalars work.
- The supplied commands are fixtures with known effects. No script, workflow command, action or shell expression is executed. The simulator makes no network requests and reads no credentials. Keep real tokens, private YAML and secrets out of the editor. The surrounding study app may save progress locally.
- Retain the exercise's job and stage identifiers, supplied commands, action references and ordinary step order. The lifecycle exercise allows moving the supplied commands between hooks. Within this scope the grader accepts equivalent YAML layouts and alternative conditions.
- Each case runs both the edited plan and a reference plan against the same fixed inputs. The comparison uses observable outcomes, including whether work was queued, which steps existed, which checks ran, what was published and whether a deployment was attempted. Timing and access requirements apply where relevant. The source text is never compared with the solution text.
- The cases are finite. Passing them demonstrates the modeled behavior for those inputs. For a real deployment, validate the full configuration in the service and test its permissions, cancellation, rollback and error handling separately.

## Azure Pipelines

The 16 exercises cover 138 scenarios. The lab assumes Azure DevOps Services, one Linux agent pool, preinstalled sample tooling, and two eligible agents and parallel jobs unless a case changes capacity. The booking team and its commands are fictional.

| Exercises | Focus |
| --- | --- |
| join, parallel | Fan-in, critical path, eligible agents and parallel job limits |
| results, cleanup | JUnit publication, failed assertions, missing results, cancellation and cleanup |
| guard, strict, trigger | Full refs, CI reasons, warnings, branch and path filters |
| output, parameter, artifact | Named outputs, template insertion and per-run artifact names |
| stages, signal | Optional stages, skipped parents and cross-stage output paths |
| approval, ring, rollback, dispatch | Resource checks, progressive exposure, runOnce hooks and release eligibility |

### Azure rules worth rehearsing

- Jobs without dependencies can overlap. Stages default to the preceding stage. A custom condition replaces the default success requirement. A child cannot run when its parent is skipped. See [job dependencies](https://learn.microsoft.com/en-us/azure/devops/pipelines/process/phases?view=azure-devops), [stage order](https://learn.microsoft.com/en-us/azure/devops/pipelines/process/stages?view=azure-devops) and [pipeline conditions](https://learn.microsoft.com/en-us/azure/devops/pipelines/process/conditions?view=azure-devops).
- Status checks such as `failed()` follow the entire dependency graph. This workshop gives [named result and output lookups](https://learn.microsoft.com/en-us/azure/devops/pipelines/process/expressions?view=azure-devops#stage-to-stage-dependencies) direct scope. In the chain Build → Coach → Preview, add `dependsOn: [Build, Coach]` on Preview to read both results. A skipped Coach can otherwise hide the reason Build failed.
- A job dependency establishes order. Each [hosted job starts on a fresh agent](https://learn.microsoft.com/en-us/azure/devops/pipelines/process/phases?view=azure-devops#agent-pool-jobs). In the parallelism exercise, the supplied scripts handle publication and retrieval of the same compiled build. In the artifact exercise, you configure that transfer explicitly.
- Azure has [different naming rules](https://learn.microsoft.com/en-us/azure/devops/organizations/settings/naming-restrictions?view=azure-devops#azure-pipelines) for steps and variables. A step named `signal-ready` may export a dotted variable named `vote.state`. Use the complete key `['signal-ready.vote.state']` in a same-stage job output lookup. Avoid reserved variable prefixes and [extra spaces around output properties](https://learn.microsoft.com/en-us/azure/devops/pipelines/process/set-variables-scripts?view=azure-devops#faq).
- A failed advisory step can produce `SucceededWithIssues`. A success test accepts that result. Compare an exact dependency result when a warning should block promotion. The interpreter supports Boolean tests, strings, pipeline variables and selected [status and dependency expressions](https://learn.microsoft.com/en-us/azure/devops/pipelines/process/expressions?view=azure-devops).
- The Azure Repos exercise assumes implied CI is enabled. Its push filters use short branch names and case-sensitive repository paths. A separate branch policy queues the pull request case. The simulated pushes modify existing branches and carry no skip directive. See [Azure Repos Git triggers](https://learn.microsoft.com/en-us/azure/devops/pipelines/repos/azure-repos-git?view=azure-devops).
- The test task models the [JUnit publisher](https://learn.microsoft.com/en-us/azure/devops/pipelines/tasks/reference/publish-test-results-v2?view=azure-pipelines) against one fixture at `reports/TEST-reservations.xml`. The artifact lab models one [pipeline artifact](https://learn.microsoft.com/en-us/azure/devops/pipelines/artifacts/pipeline-artifacts?view=azure-devops) from `dist/` on the current run.
- In the output exercises the classifier supplies `decision` for later steps. The simulator recognizes one quoted `task.setvariable` command. It tracks named outputs from ordinary jobs. One Boolean parameter can control [step insertion](https://learn.microsoft.com/en-us/azure/devops/pipelines/process/runtime-parameters?view=azure-devops). General templates, arbitrary variable expressions, downloaded files and shell expansion are outside the model.
- In the deployment exercises, booking-prod has a preconfigured reviewer and booking-preview does not. [Resource checks](https://learn.microsoft.com/en-us/azure/devops/pipelines/process/approvals?view=azure-devops) run before the eligible stage starts. Rejection or expiry blocks the stage's jobs. The trace records the check separately and reports unstarted jobs as skipped.
- A [runOnce deployment](https://learn.microsoft.com/en-us/azure/devops/pipelines/yaml-schema/jobs-deployment-strategy-run-once?view=azure-pipelines) is condensed into one timeline row. Its hooks execute in lifecycle order. Each hook starts with its own step status. A successful restoration preserves the original deployment failure. The exercises use preinstalled booking tools and assume the agent remains available for cleanup.

## GitHub Actions

The eight workflows add 74 scenarios. They assume a private training repository, enough hosted Linux runners, a plan supporting required reviewers and an already configured booking-prod environment. The two action references identify [Checkout v7.0.1](https://github.com/actions/checkout/commit/3d3c42e5aac5ba805825da76410c181273ba90b1) and [Azure Login v3.0.1](https://github.com/Azure/login/commit/f5d393ae46f8fde4be8b75f32e3fc50e654ad0ca). These exact commit references are inert in the simulator.

| Exercises | Focus |
| --- | --- |
| gh-needs, gh-filters | Required jobs, skipped dependencies, push refs, PR bases and ordered path patterns |
| gh-status, gh-env, gh-output | Raw outcome, final conclusion, environment files and direct job outputs |
| gh-review, gh-token, gh-oidc | Job review, least privilege and federation with Azure |

### Moving between the two systems

| Decision | Azure Pipelines | GitHub Actions |
| --- | --- | --- |
| Wait for two jobs | `dependsOn: [Build, Test]` | `needs: [build, test]` |
| Restrict a job to main | Combine the full ref comparison with `succeeded()` | A plain ref comparison retains implicit `success()` |
| Read a named output | `dependencies.Build.outputs['vote.ready']` at job level | `needs.build.outputs.eligible` after mapping the step output on build |
| Review a deployment | Resource checks apply before the stage starts | Required reviewers gate the job referencing the environment |
| Investigate a tolerated error | Check for `SucceededWithIssues` | Compare a step's `outcome` and `conclusion` |

The exercises model [GitHub workflow syntax](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax), [status functions](https://docs.github.com/en/actions/reference/workflows-and-actions/expressions) and [context availability](https://docs.github.com/en/actions/reference/workflows-and-actions/contexts) separately. For instance, a pull request branch filter uses the base branch, while the simulated unmerged pull request ref is `refs/pull/42/merge`. A GitHub job's `needs` context exposes only direct prerequisites.

In the starter for **Gate the deployment job**, trace `verify → ship → notes` in the **Verification fails** case. The `always()` condition lets `ship` run after `verify` fails. Even if `ship` succeeds, `notes` stays skipped because its [default success check follows the whole dependency chain](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#jobsjob_idneeds).

Practice [ordered path filters](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#example-including-and-excluding-paths) with both a README in the booking root and an SVG inside the docs folder. An extension rule and a folder rule make different decisions on those files. Quote a negative pattern beginning with `!` so YAML treats it as text.

The simulated [environment and output files](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-commands) accept one supplied echo statement. A new job starts with its own environment. The source branch is an input to the model and never becomes executable text.

Every workflow compares effective grants. Preserve the supplied permissions except in the two access exercises. A job-level map replaces the workflow defaults. The lab models contents, issues, packages, actions, pull-requests and id-token. It assumes read access to contents and packages when permissions are omitted. Only the supplied symbolic [GitHub CLI token binding](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-github-cli) and named configuration variables are supported. The environment exercise models [review rejection](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/review-deployments) as a failed job with no runner steps.

The [OpenID Connect exercise](https://docs.github.com/en/actions/how-tos/secure-your-work/security-harden-deployments/oidc-in-azure) separates granting permission to request an identity token, exchanging it against a trusted Azure identity, and [authorizing the deployment in Azure](https://learn.microsoft.com/en-us/azure/developer/github/connect-from-azure-openid-connect). Its read-only scenario deliberately permits subscription access while withholding permission to change the deployment target.

## Bounds and verification

The workshop models the documented subset used by each exercise. It rejects arbitrary actions and scripts, unknown properties, unsupported expressions, tags, anchors, aliases and multiple documents. A document can contain up to 16,000 characters, 240 lines and 1,200 characters per line. Expressions have separate length, depth and term limits. Literal script contents are never interpreted by a shell.

Full repository diffs, fork restrictions, live policy settings, external templates, matrix expansion, agent provisioning, automatic artifact downloads, real cancellation races and provider outages are outside the simulation. The examples use small, explicit event samples. A selected fault occurs at its named step. Jobs tied for a free agent use declaration order as a deterministic local tie breaker.

From the project directory, run the focused suite or the full app tests.

```sh
node --test tests/pipeline*.test.mjs
npm test
```

The tests exercise the public `challenges` and `assess(id, yamlText)` interface in [the local engine](../src/pipeline/index.mjs). They check independently calculated timings, counterexamples, alternate edits, source-line diagnostics, malformed inputs and both sets of reference solutions.
