// Each Find phrase occurs in the named section of the English Microsoft Learn page.
export const pipelines = [
  {
    id: 'audit-cache',
    topic: '3.8',
    title: 'An audit on a clean agent',
    scenario: 'An Azure Pipelines audit job needs the crawler’s exact URL list. A fresh agent can fetch missing browser packages. Which design preserves the list and reuses downloads across runs?',
    options: [
      'Keep the list and packages in separate caches.',
      'Cache the list and publish downloads as an artifact.',
      'Publish the list as an artifact and cache packages.',
      'Cache packages and crawl again during the audit.'
    ],
    correct: 2,
    why: [
      'A miss on the URL cache would leave the audit without its required input.',
      'This protects replaceable downloads while the audit still needs a cache hit for its URL list.',
      'A pipeline artifact carries the original list. A cache miss costs another package download.',
      'A second crawl may discover different URLs. The audit would no longer verify the original list.'
    ],
    page: 'Pipeline caching',
    url: 'https://learn.microsoft.com/en-us/azure/devops/pipelines/release/caching?view=azure-devops',
    query: 'Azure Pipelines reuse downloaded dependencies',
    find: 'specific files',
    heading: 'When to use pipeline artifacts versus pipeline caching',
    summary: 'Use an artifact to hand a required output to another job. Cache files that a later run can recreate if the lookup misses.',
    trap: 'Before studying cache keys, ask what the next job would do on a miss.',
    recall: 'What if a fresh install beats cache restore?',
    rule: 'Skip that cache. Saving and restoring together should cost less time than the work avoided.'
  },
  {
    id: 'stage-verdict',
    topic: '3.4',
    title: 'A missing audit result',
    scenario: 'In Azure Pipelines, stage CI runs an ordinary job called Audit. Its step tally exports ok with isOutput=true. Which key replaces __ in the next stage’s condition?',
    code: `condition: >-
  and(succeeded(), eq(
    dependencies.CI.outputs['__'],
    'true'))`,
    options: ['Audit.tally.ok', 'tally.ok', 'CI.Audit.tally.ok', 'Audit.ok'],
    correct: 0,
    why: [
      'CI selects the stage. Its output map uses the source job, step and variable as one key.',
      'The shorter key needs a path that already selects Audit. This path selects only the stage.',
      'CI already selects the source stage. Repeating it inside the key looks up a different entry.',
      'The missing step name matters. The job can have several steps that publish outputs.'
    ],
    page: 'Expressions',
    url: 'https://learn.microsoft.com/en-us/azure/devops/pipelines/process/expressions?view=azure-devops',
    query: 'Azure Pipelines expressions dependencies outputs',
    find: 'at a stage level',
    heading: 'Stage to stage dependencies',
    summary: 'The source step declares isOutput=true. At stage level, dependencies selects the source stage. An ordinary job’s output key joins the job, step and variable names with dots.',
    trap: 'Locate the condition first. A variable mapped inside a job in another stage follows a different path.',
    recall: 'Which output key would a sibling job in CI use?',
    rule: 'Use tally.ok after dependencies.Audit.outputs. The path already selects the job.'
  },
  {
    id: 'hourly-overlap',
    topic: '3.4',
    title: 'An hourly scan runs long',
    scenario: 'This YAML schedule is active in Azure DevOps Services. At the next hour, the previous scan is still running and nothing has changed. What does the scheduler do?',
    code: `schedules:
- cron: '0 * * * *'
  always: true
  batch: true`,
    options: [
      'Skip the run because nothing changed.',
      'Request another run at the scheduled time.',
      'Cancel the earlier scan and replace it.',
      'Skip this hour because a scan is active.'
    ],
    correct: 1,
    why: [
      'The change test applies when always is false. This schedule ignores that test.',
      'With both flags true, the schedule still requests a run during the previous scan.',
      'Batch controls whether to request new work. It does not cancel the active scan.',
      'Batch can prevent overlap when always is disabled. Both flags are enabled here.'
    ],
    page: 'Configure schedules for pipelines',
    url: 'https://learn.microsoft.com/en-us/azure/devops/pipelines/process/scheduled-triggers?view=azure-devops',
    query: 'Azure Pipelines overlapping scheduled triggers',
    find: 'Batch considerations',
    heading: 'Batch considerations for scheduled triggers',
    summary: 'With always set to true, a cron schedule can fire during an active scheduled run. Batch prevents overlap only when always is false.',
    trap: 'Read the table row for both flags. The description of batch alone misses their interaction.',
    recall: 'With always off, what else besides a change is required?',
    rule: 'The previous scheduled run must have finished because batch is still true.'
  },
  {
    id: 'queue-input',
    topic: '3.4',
    title: 'A host name arrives late',
    scenario: 'In Azure Pipelines, a Boolean choice on the run form adds tests. A probe finds the next task’s host at run time. Which pair holds the choice and host, in order?',
    options: [
      'Two runtime parameters',
      'Two ordinary variables',
      'A variable, then a runtime parameter',
      'A runtime parameter, then a variable'
    ],
    correct: 3,
    why: [
      'Both inputs would be fixed before the probe runs. It could not supply the host name.',
      'A variable works for the host, but an ordinary variable lacks the form’s typed Boolean selector.',
      'This leaves the switch without a Boolean type and puts the changing host in an immutable input.',
      'The typed parameter shapes the job list. A variable passes the discovered host to the next task.'
    ],
    page: 'Runtime parameters',
    url: 'https://learn.microsoft.com/en-us/azure/devops/pipelines/process/runtime-parameters?view=azure-devops',
    query: 'Azure Pipelines queue input evaluation',
    find: 'Mutability',
    heading: 'What is the difference between parameters and variables?',
    summary: 'A Boolean runtime parameter is fixed when the template expands. A step can update a variable that a later task reads with macro syntax.',
    trap: 'The word runtime can mislead. Check evaluation time and mutability together.',
    recall: 'When does a later task expand $(host) after an update?',
    rule: 'The macro expands just before the consuming task runs, so it sees the latest value.'
  },
  {
    id: 'pending-review',
    topic: '3.4',
    title: 'The approver changes mid-run',
    scenario: 'An Azure Pipelines environment check starts with Ana as sole approver. The owner replaces her with Max while the request is pending. Who remains eligible for this approval?',
    options: [
      'Ana only',
      'Either Ana or Max',
      'Max only',
      'Neither until the stage is retried'
    ],
    correct: 0,
    why: [
      'Ana was the sole reviewer when the checks began. The pending request keeps that list.',
      'The pending check does not merge the earlier and revised lists.',
      'Max joined the list after the check captured the eligible reviewers.',
      'The original reviewer can still decide. This edit alone creates no need to retry.'
    ],
    page: 'Define approvals and checks',
    url: 'https://learn.microsoft.com/en-us/azure/devops/pipelines/process/approvals?view=azure-devops',
    query: 'Azure Pipelines environment approval users',
    find: 'list of users',
    heading: 'Approvals',
    summary: 'Azure records the eligible approvers when checks start. Editing the approval list later leaves that pending request unchanged.',
    trap: 'Deferred approvals change when a decision takes effect. Here the question is who can make it.',
    recall: 'How many members must approve if one group is the sole approver?',
    rule: 'One eligible member can approve for the group. Any other checks must also pass.'
  },
  {
    id: 'retry-scope',
    topic: '3.5',
    title: 'A partially updated fleet',
    scenario: 'An Azure Pipelines rollout targets 12 VMs. One VM fails in the second batch and the stage stops. On a stage retry with the same targets, which VMs receive the rollout?',
    code: `strategy:
  rolling:
    maxParallel: 3`,
    options: [
      'Only the failed VM',
      'Only the VMs still waiting',
      'Only the second batch',
      'All 12 selected VMs'
    ],
    correct: 3,
    why: [
      'Retrying a stage repeats deployment beyond the machine that reported the failure.',
      'Untouched machines are included, but the earlier batches also receive the deployment again.',
      'The three-VM limit sets the batch size. It gives the retry no saved starting point.',
      'Azure repeats the deployment across the selected fleet, including earlier successes.'
    ],
    page: 'Deployment jobs',
    url: 'https://learn.microsoft.com/en-us/azure/devops/pipelines/process/deployment-jobs?view=azure-devops',
    query: 'Azure Pipelines rolling stage retry',
    find: 'retry a stage',
    heading: 'Rolling deployment strategy',
    summary: 'For rolling deployments to VMs, maxParallel controls batch size. Retrying the stage repeats the deployment on every selected VM, including those already updated.',
    trap: 'The page has two rolling sections. Find the retry note under the first, before the examples.',
    recall: 'How many VMs can update together at 25% of 12?',
    rule: 'Up to three VMs per batch. The target set still contains all twelve machines.'
  }
]
