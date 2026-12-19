// Local task IDs keep related decisions together when a study guide example spans several skills.
// See docs/objectives.md for the scope crosswalk and the distinction between partial and missing practice.
const activity = kind => id => ({ kind, id })
const guide = activity('guide')
const incident = activity('incident')
const lab = activity('lab')
const peer = activity('peer')
const term = activity('term')
const question = activity('question')

export const objectives = [
  // 1.1 · Traceability and flow of work
  {
    id: '1.1-01', topic: '1.1',
    title: 'Plan GitHub flow and limit work waiting for review',
    lesson: 'Link the change',
    activities: [guide('1.1'), question('cp-flow-path'), question('cp-draft'), question('cp-blocker')],
    gap: null,
    source: {
      label: 'Walk through GitHub flow',
      url: 'https://docs.github.com/en/get-started/using-github/github-flow'
    }
  },
  {
    id: '1.1-02', topic: '1.1',
    title: 'Route issue feedback to the person who can act',
    lesson: null,
    activities: [question('cp-draft'), question('cp-closed-bug'), question('cp-cross-repo')],
    gap: 'The questions cover issue closure and early review. Pick a notification filter and explain which follow-up you would miss if you muted the thread.',
    source: {
      label: 'Triage and subscribe to GitHub notifications',
      url: 'https://docs.github.com/en/subscriptions-and-notifications/how-tos/viewing-and-triaging-notifications/managing-notifications-from-your-inbox'
    }
  },
  {
    id: '1.1-03', topic: '1.1',
    title: 'Track repository work in GitHub Projects and Azure Boards',
    lesson: 'Start with a work item',
    activities: [guide('1.1'), question('cp-portfolio'), question('cp-two-trackers'), peer('peer-1.1-b')],
    gap: null,
    source: {
      label: 'Organize work in GitHub Projects',
      url: 'https://docs.github.com/en/issues/planning-and-tracking-with-projects/learning-about-projects/about-projects'
    }
  },
  {
    id: '1.1-04', topic: '1.1',
    title: 'Trace a defect through review, tests and a deployed build',
    lesson: 'Follow the evidence',
    activities: [guide('1.1'), incident('1.1'), question('cp-boards-link'), term('Traceability'), peer('peer-1.1-a')],
    gap: null,
    source: {
      label: 'Trace requirements to test results',
      url: 'https://learn.microsoft.com/en-us/azure/devops/pipelines/test/requirements-traceability?view=azure-devops'
    }
  },

  // 1.2 · DevOps metrics, dashboards and queries
  {
    id: '1.2-01', topic: '1.2',
    title: 'Read a flow dashboard and identify the queue',
    lesson: 'Measure the wait',
    activities: [guide('1.2'), incident('1.2'), question('cp-flow-scatter'), question('cp-cfd-band'), term('Cycle time')],
    gap: null,
    source: {
      label: 'Configure lead and cycle time widgets',
      url: 'https://learn.microsoft.com/en-us/azure/devops/report/dashboards/cycle-time-and-lead-time?view=azure-devops'
    }
  },
  {
    id: '1.2-02', topic: '1.2',
    title: 'Build a sprint query and check remaining scope',
    lesson: null,
    activities: [question('cp-iteration'), question('cp-burndown'), peer('peer-1.2-b'), term('Work Item Query Language')],
    gap: null,
    source: {
      label: 'Create and save an Azure Boards query',
      url: 'https://learn.microsoft.com/en-us/azure/devops/boards/queries/using-queries?view=azure-devops'
    }
  },
  {
    id: '1.2-03', topic: '1.2',
    title: 'Find development work waiting for review',
    lesson: 'Look for a growing queue',
    activities: [guide('1.2'), incident('1.2'), question('cp-team-query'), question('cp-work-item-priority')],
    gap: 'The investigation finds aging work items. Apply a reviewer filter to a PR list and decide how to measure review wait.',
    source: {
      label: 'Filter Azure Repos pull requests',
      url: 'https://learn.microsoft.com/en-us/azure/devops/repos/git/view-pull-requests?view=azure-devops'
    }
  },
  {
    id: '1.2-04', topic: '1.2',
    title: 'Choose the denominator for a test pass trend',
    lesson: null,
    activities: [question('cp-defects')],
    gap: 'The local question checks which results count. Adapt the sample Analytics query to one pipeline, one test and a defined period.',
    source: {
      label: 'Build a test pass rate trend report',
      url: 'https://learn.microsoft.com/en-us/azure/devops/report/powerbi/sample-test-analytics-pass-rate-trend-test?view=azure-devops'
    }
  },
  {
    id: '1.2-05', topic: '1.2',
    title: 'Query unresolved security findings across repositories',
    lesson: null,
    activities: [],
    gap: 'No local security reporting exercise. Choose a tool and reporting period, then compare the affected repositories before and after a filter.',
    source: {
      label: 'Filter the GitHub security overview',
      url: 'https://docs.github.com/en/code-security/how-tos/view-and-interpret-data/analyze-organization-data/viewing-security-insights'
    }
  },
  {
    id: '1.2-06', topic: '1.2',
    title: 'Compare deployment frequency and failed changes',
    lesson: 'Separate speed from reliability',
    activities: [guide('1.2'), question('cp-failure-rate'), question('cp-weighted-failure'), term('Deployment frequency')],
    gap: 'The calculations use prepared counts. Sketch a query that counts distinct production deployments even when one change triggers several alerts.',
    source: {
      label: 'Compare DORA delivery metrics',
      url: 'https://dora.dev/guides/dora-metrics/'
    }
  },
  {
    id: '1.2-07', topic: '1.2',
    title: 'Measure recovery from incident timestamps',
    lesson: 'Separate speed from reliability',
    activities: [guide('1.2'), question('cp-recovery'), term('Mean time to recover')],
    gap: 'The exercise measures one outage. Choose start and end events, then sketch how you would group incidents to compare recovery times.',
    source: {
      label: 'Define recovery and reliability metrics',
      url: 'https://learn.microsoft.com/en-us/azure/well-architected/reliability/metrics'
    }
  },

  // 1.3 · Collaboration and communication
  {
    id: '1.3-01', topic: '1.3',
    title: 'Document a workflow in Markdown and Mermaid',
    lesson: null,
    activities: [question('cp-markdown-link'), question('cp-diagram-dependency'), peer('peer-1.3-a')],
    gap: 'Diagram questions start with an existing page. Check how a relative link and a two-branch diagram render in the target wiki.',
    source: {
      label: 'Use Markdown and Mermaid in Azure DevOps wikis',
      url: 'https://learn.microsoft.com/en-us/azure/devops/project/wiki/markdown-guidance?view=azure-devops'
    }
  },
  {
    id: '1.3-02', topic: '1.3',
    title: 'Prepare customer-facing release notes',
    lesson: 'Use labels as categories',
    activities: [guide('1.3'), incident('1.3'), question('cp-release-labelling'), question('cp-notes-file')],
    gap: null,
    source: {
      label: 'Generate and organize GitHub release notes',
      url: 'https://docs.github.com/en/repositories/releasing-projects-on-github/automatically-generated-release-notes'
    }
  },
  {
    id: '1.3-03', topic: '1.3',
    title: 'Publish a machine-readable API contract',
    lesson: null,
    activities: [question('cp-api-response')],
    gap: 'The question reads one response. Trace how to generate the full document during a build and publish it with the release.',
    source: {
      label: 'Generate an OpenAPI document in ASP.NET Core',
      url: 'https://learn.microsoft.com/en-us/aspnet/core/fundamentals/openapi/aspnetcore-openapi?view=aspnetcore-10.0'
    }
  },
  {
    id: '1.3-04', topic: '1.3',
    title: 'Generate a changelog between two release tags',
    lesson: 'Start from the release boundary',
    activities: [guide('1.3'), question('cp-notes-span'), question('cp-notes'), term('Release notes')],
    gap: 'The guide uses merged PRs. Plan a build step that writes a Git history summary for the chosen tag range into the release notes.',
    source: {
      label: 'Summarize a range of commits with git shortlog',
      url: 'https://git-scm.com/docs/git-shortlog'
    }
  },
  {
    id: '1.3-05', topic: '1.3',
    title: 'Filter webhook events and handle repeat deliveries',
    lesson: 'Route the right event',
    activities: [guide('1.3'), incident('1.3'), question('cp-hook-delay'), question('cp-hook-repeat')],
    gap: null,
    source: {
      label: 'Design a GitHub webhook receiver',
      url: 'https://docs.github.com/en/webhooks/using-webhooks/best-practices-for-using-webhooks'
    }
  },
  {
    id: '1.3-06', topic: '1.3',
    title: 'Connect GitHub repositories to an Azure Boards project',
    lesson: 'Start with a work item',
    activities: [guide('1.1'), incident('1.1'), question('cp-link-locations'), question('cp-boards-transitions')],
    gap: 'Most practice assumes the connection exists. Identify the administrator and repository grant needed before testing a work item link.',
    source: {
      label: 'Set up Azure Boards and GitHub',
      url: 'https://learn.microsoft.com/en-us/azure/devops/boards/github/connect-to-github?view=azure-devops'
    }
  },
  {
    id: '1.3-07', topic: '1.3',
    title: 'Send scoped work updates to a Teams channel',
    lesson: 'Route the right event',
    activities: [guide('1.3'), question('cp-channel'), incident('1.3')],
    gap: 'The channel question selects an integration. Sketch a subscription for a single team and change type.',
    source: {
      label: 'Add Azure Boards to Microsoft Teams',
      url: 'https://learn.microsoft.com/en-us/azure/devops/boards/integrations/boards-teams?view=azure-devops'
    }
  },

  // 2.1 · Branching strategies and pull requests
  {
    id: '2.1-01', topic: '2.1',
    title: 'Choose trunk, feature or release branches for a support policy',
    lesson: 'Choose a branch lifetime',
    activities: [guide('2.1'), incident('2.1'), question('cp-strategy-match'), question('cp-release-fix')],
    gap: null,
    source: {
      label: 'Plan a branching and release workflow',
      url: 'https://learn.microsoft.com/en-us/azure/devops/repos/git/git-branching-guidance?view=azure-devops'
    }
  },
  {
    id: '2.1-02', topic: '2.1',
    title: 'Require the right reviewers and a current PR build',
    lesson: 'Enforce the checks on the target',
    activities: [guide('2.1'), incident('2.1'), question('cp-validation'), question('cp-reset-vote'), peer('peer-2.1-b')],
    gap: null,
    source: {
      label: 'Configure Azure Repos branch policies',
      url: 'https://learn.microsoft.com/en-us/azure/devops/repos/git/branch-policies?view=azure-devops'
    }
  },
  {
    id: '2.1-03', topic: '2.1',
    title: 'Restrict merge methods and protect the target branch',
    lesson: 'Choose the history',
    activities: [guide('2.1'), question('cp-linear'), question('cp-policy-combination'), question('cp-protection'), peer('peer-2.1-a')],
    gap: null,
    source: {
      label: 'Configure protected branches on GitHub',
      url: 'https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches'
    }
  },

  // 2.2 · Repository configuration and management
  {
    id: '2.2-01', topic: '2.2',
    title: 'Keep large binaries out of ordinary Git history with LFS',
    lesson: 'Keep large files manageable',
    activities: [guide('2.2'), incident('2.2'), question('cp-large-audio'), question('cp-pointers')],
    gap: null,
    source: {
      label: 'Configure Git LFS tracking',
      url: 'https://docs.github.com/en/repositories/working-with-files/managing-large-files/configuring-git-large-file-storage'
    }
  },
  {
    id: '2.2-02', topic: '2.2',
    title: 'Recognize a repository that uses git-fat',
    lesson: null,
    activities: [],
    gap: 'No local git-fat example. Identify how its tracking rules and separate content storage affect a fresh clone.',
    source: {
      label: 'Read the original git-fat usage guide',
      url: 'https://github.com/jedbrown/git-fat/blob/master/README.md'
    }
  },
  {
    id: '2.2-03', topic: '2.2',
    title: 'Distinguish Scalar maintenance from sparse checkout',
    lesson: null,
    activities: [question('cp-monorepo'), question('cp-sparse')],
    gap: 'The questions focus on tool choice. Explain what background maintenance does and which files a sparse checkout changes.',
    source: {
      label: 'Register and maintain a repository with Scalar',
      url: 'https://git-scm.com/docs/scalar'
    }
  },
  {
    id: '2.2-04', topic: '2.2',
    title: 'Share a versioned component between repositories',
    lesson: null,
    activities: [],
    gap: 'No local submodule exercise. Trace how a consumer adopts a new submodule commit and compare a package dependency.',
    source: {
      label: 'Work through a Git submodule update',
      url: 'https://git-scm.com/book/en/v2/Git-Tools-Submodules'
    }
  },
  {
    id: '2.2-05', topic: '2.2',
    title: 'Give contributors the minimum repository rights',
    lesson: null,
    activities: [question('cp-entitlement'), question('cp-contract'), question('cp-triage')],
    gap: 'The questions cover access and roles. Trace a group permission from a project to one repository and check effective access.',
    source: {
      label: 'Set Azure Repos repository permissions',
      url: 'https://learn.microsoft.com/en-us/azure/devops/repos/git/set-git-repository-permissions?view=azure-devops'
    }
  },
  {
    id: '2.2-06', topic: '2.2',
    title: 'Mark and publish an approved release revision',
    lesson: null,
    activities: [incident('2.2'), question('cp-release-tag'), question('cp-publish-one'), term('Annotated tag')],
    gap: null,
    source: {
      label: 'Create and inspect Git tags',
      url: 'https://git-scm.com/docs/git-tag'
    }
  },
  {
    id: '2.2-07', topic: '2.2',
    title: 'Recover a path, lost branch tip or published change',
    lesson: 'Restore a file',
    activities: [guide('2.2'), incident('2.2'), question('cp-restore-path'), question('cp-lost-ref'), question('cp-revert-merge')],
    gap: null,
    source: {
      label: 'Restore a path from another revision',
      url: 'https://git-scm.com/docs/git-restore'
    }
  },
  {
    id: '2.2-08', topic: '2.2',
    title: 'Distinguish untracking a file from cleaning its history',
    lesson: null,
    activities: [question('cp-unstage'), term('Git revert')],
    gap: 'Local Git practice covers the index and undoing changes. For an exposed secret, study credential revocation and the separate impact of a coordinated history cleanup.',
    source: {
      label: 'Handle sensitive files in Git history',
      url: 'https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository'
    }
  },

  // 3.1 · Package management
  {
    id: '3.1-01', topic: '3.1',
    title: 'Choose GitHub Packages or Azure Artifacts for a consumer',
    lesson: 'Publish once',
    activities: [guide('3.1'), peer('peer-3.1-a'), question('cp-packages-scope'), question('cp-feed-map')],
    gap: 'Practice emphasizes access rules. Compare two private registries for the package format, consumer identity and upstream requirements.',
    source: {
      label: 'Compare GitHub Packages registry permissions',
      url: 'https://docs.github.com/en/packages/learn-github-packages/about-permissions-for-github-packages'
    }
  },
  {
    id: '3.1-02', topic: '3.1',
    title: 'Restore upstream packages and promote a tested version',
    lesson: 'Promote the exact version',
    activities: [guide('3.1'), incident('3.1'), question('cp-upstream'), question('cp-promote'), question('cp-feed-role')],
    gap: null,
    source: {
      label: 'Set up Azure Artifacts views and promotions',
      url: 'https://learn.microsoft.com/en-us/azure/devops/artifacts/feeds/views?view=azure-devops'
    }
  },
  {
    id: '3.1-03', topic: '3.1',
    title: 'Version a dependency by API impact and lock its resolution',
    lesson: 'Communicate compatibility',
    activities: [guide('3.1'), incident('3.1'), question('cp-semver-match'), question('cp-precedence'), peer('peer-3.1-b')],
    gap: null,
    source: {
      label: 'Apply the Semantic Versioning rules',
      url: 'https://semver.org/'
    }
  },
  {
    id: '3.1-04', topic: '3.1',
    title: 'Read a calendar version at a month or year boundary',
    lesson: null,
    activities: [question('cp-calver')],
    gap: 'Only one question uses CalVer. Write two releases in one month and the first in the following year under a stated format.',
    source: {
      label: 'Compare CalVer conventions',
      url: 'https://calver.org/'
    }
  },
  {
    id: '3.1-05', topic: '3.1',
    title: 'Identify the exact pipeline artifact to promote',
    lesson: 'Publish required outputs',
    activities: [guide('3.8'), lab('artifact'), question('cp-cache-artifact'), term('Pipeline artifact')],
    gap: null,
    source: {
      label: 'Publish and download pipeline artifacts',
      url: 'https://learn.microsoft.com/en-us/azure/devops/pipelines/artifacts/pipeline-artifacts?view=azure-devops'
    }
  },

  // 3.2 · Testing strategy for pipelines
  {
    id: '3.2-01', topic: '3.2',
    title: 'Enforce a security or quality decision before release',
    lesson: 'Enforce the outcome',
    activities: [guide('3.2'), question('cp-scan-gate'), question('cp-enforce-check'), lab('approval'), peer('peer-4.3-b')],
    gap: 'Practice covers blocking checks. Compare a sampled Classic gate with an approval on a protected YAML resource.',
    source: {
      label: 'Set up release gates in Classic pipelines',
      url: 'https://learn.microsoft.com/en-us/azure/devops/pipelines/release/approvals/gates?view=azure-devops'
    }
  },
  {
    id: '3.2-02', topic: '3.2',
    title: 'Place local, unit, integration and load tests by risk',
    lesson: 'Place the tests',
    activities: [guide('3.2'), question('cp-test-scope'), question('cp-load-threshold'), peer('peer-3.2-b')],
    gap: null,
    source: {
      label: 'Plan tests across the release lifecycle',
      url: 'https://learn.microsoft.com/en-us/azure/well-architected/design-guides/testing'
    }
  },
  {
    id: '3.2-03', topic: '3.2',
    title: 'Run tests and publish usable reports after failures',
    lesson: 'Publish the results',
    activities: [guide('3.2'), lab('results'), lab('gh-status'), incident('3.2'), question('cp-result-merge')],
    gap: null,
    source: {
      label: 'Configure the test results task',
      url: 'https://learn.microsoft.com/en-us/azure/devops/pipelines/tasks/reference/publish-test-results-v2?view=azure-pipelines'
    }
  },
  {
    id: '3.2-04', topic: '3.2',
    title: 'Split a suite across eligible test agents',
    lesson: 'Match job requirements',
    activities: [guide('3.3'), incident('3.3'), question('cp-matrix-time'), peer('peer-3.2-a')],
    gap: 'Local tasks cover capacity and test counts. Work out how the test runner assigns batches when tests have unequal durations.',
    source: {
      label: 'Distribute VSTest across multiple agents',
      url: 'https://learn.microsoft.com/en-us/azure/devops/pipelines/test/parallel-testing-vstest?view=azure-devops'
    }
  },
  {
    id: '3.2-05', topic: '3.2',
    title: 'Publish coverage and enforce a change threshold',
    lesson: 'Enforce the outcome',
    activities: [guide('3.2'), incident('3.2'), question('cp-coverage-file'), question('cp-coverage-delta'), question('cp-coverage-gate')],
    gap: null,
    source: {
      label: 'Configure code coverage reporting and PR checks',
      url: 'https://learn.microsoft.com/en-us/azure/devops/pipelines/test/review-code-coverage-results?view=azure-devops'
    }
  },

  // 3.3 · Pipeline platform, agents and runners
  {
    id: '3.3-01', topic: '3.3',
    title: 'Choose Azure Pipelines or GitHub Actions for a release',
    lesson: null,
    activities: [question('cp-platform'), question('cp-github-app'), term('Continuous delivery')],
    gap: 'Tool-specific questions assume a platform. Match a repository, private runner requirement and release approval to each option, then justify a choice.',
    source: {
      label: 'Compare Azure Pipelines and GitHub Actions',
      url: 'https://docs.github.com/en/actions/tutorials/migrate-to-github-actions/manual-migrations/migrate-from-azure-pipelines'
    }
  },
  {
    id: '3.3-02', topic: '3.3',
    title: 'Plan agent tools, licenses, cost and private connectivity',
    lesson: 'Place each job separately',
    activities: [guide('3.3'), incident('3.3'), question('cp-capability'), question('cp-job-slots'), question('cp-runner-maintenance')],
    gap: null,
    source: {
      label: 'Choose and maintain Azure Pipelines agents',
      url: 'https://learn.microsoft.com/en-us/azure/devops/pipelines/agents/agents?view=azure-devops'
    }
  },
  {
    id: '3.3-03', topic: '3.3',
    title: 'Connect a GitHub repository to Azure Pipelines',
    lesson: null,
    activities: [question('cp-github-app')],
    gap: 'One question selects the connection. Trace repository authorization, PR validation and the status reported back to GitHub.',
    source: {
      label: 'Build GitHub repositories with Azure Pipelines',
      url: 'https://learn.microsoft.com/en-us/azure/devops/pipelines/repos/github?view=azure-devops'
    }
  },
  {
    id: '3.3-04', topic: '3.3',
    title: 'Combine hosted jobs with private, repeatable VM agents',
    lesson: 'Place each job separately',
    activities: [guide('3.3'), incident('3.3'), question('cp-private-agent'), question('cp-runner-maintenance')],
    gap: 'Hybrid job placement is covered. Sketch the VM image, installed tools, network path and cleanup policy for a private worker.',
    source: {
      label: 'Create scale set agents from a custom VM image',
      url: 'https://learn.microsoft.com/en-us/azure/devops/pipelines/agents/scale-set-agents?view=azure-devops'
    }
  },

  // 3.4 · Pipeline authoring in YAML
  {
    id: '3.4-01', topic: '3.4',
    title: 'Predict which branch, path or PR starts a run',
    lesson: null,
    activities: [lab('trigger'), lab('gh-filters'), incident('3.4'), question('cp-pr-trigger')],
    gap: null,
    source: {
      label: 'Configure Azure Repos CI and PR validation',
      url: 'https://learn.microsoft.com/en-us/azure/devops/pipelines/repos/azure-repos-git?view=azure-devops'
    }
  },
  {
    id: '3.4-02', topic: '3.4',
    title: 'Separate schedules from upstream completion triggers',
    lesson: null,
    activities: [question('cp-schedule-shadow'), peer('peer-3.4-b'), term('Trigger')],
    gap: null,
    source: {
      label: 'Configure scheduled pipeline triggers',
      url: 'https://learn.microsoft.com/en-us/azure/devops/pipelines/process/scheduled-triggers?view=azure-devops'
    }
  },
  {
    id: '3.4-03', topic: '3.4',
    title: 'Write YAML that handles failures, skips and cancellation',
    lesson: 'Keep the success check',
    activities: [guide('3.4'), lab('guard'), lab('strict'), lab('cleanup'), question('cp-condition-regression')],
    gap: null,
    source: {
      label: 'Write Azure Pipelines conditions',
      url: 'https://learn.microsoft.com/en-us/azure/devops/pipelines/process/conditions?view=azure-devops'
    }
  },
  {
    id: '3.4-04', topic: '3.4',
    title: 'Trace parameters and outputs between jobs and stages',
    lesson: 'Choose the evaluation time',
    activities: [guide('3.4'), lab('parameter'), lab('output'), lab('signal'), lab('gh-output'), lab('gh-env')],
    gap: null,
    source: {
      label: 'Use variables and pass outputs between jobs',
      url: 'https://learn.microsoft.com/en-us/azure/devops/pipelines/process/variables?view=azure-devops'
    }
  },
  {
    id: '3.4-05', topic: '3.4',
    title: 'Schedule parallel checks and a dependent release',
    lesson: 'Draw the execution order',
    activities: [guide('3.4'), lab('join'), lab('gh-needs'), lab('stages'), incident('3.4')],
    gap: null,
    source: {
      label: 'Define dependencies between pipeline stages',
      url: 'https://learn.microsoft.com/en-us/azure/devops/pipelines/process/stages?view=azure-devops'
    }
  },
  {
    id: '3.4-06', topic: '3.4',
    title: 'Reuse YAML templates with typed inputs',
    lesson: 'Choose the evaluation time',
    activities: [guide('3.4'), question('cp-reuse'), lab('parameter'), question('cp-runtime-structure'), term('YAML template')],
    gap: null,
    source: {
      label: 'Build and enforce shared YAML templates',
      url: 'https://learn.microsoft.com/en-us/azure/devops/pipelines/process/templates?view=azure-devops'
    }
  },
  {
    id: '3.4-07', topic: '3.4',
    title: 'Share settings between pipelines with variable groups',
    lesson: null,
    activities: [question('cp-new-name'), question('cp-variable-snapshot')],
    gap: 'Most local examples use Key Vault. Sketch how two Azure pipelines would import one group and restrict its use.',
    source: {
      label: 'Use and authorize variable groups',
      url: 'https://learn.microsoft.com/en-us/azure/devops/pipelines/library/variable-groups?view=azure-devops'
    }
  },
  {
    id: '3.4-08', topic: '3.4',
    title: 'Identify what belongs in a Classic task group',
    lesson: null,
    activities: [],
    gap: 'No local task group exercise. Pick a repeated sequence, identify its inputs and compare the Classic definition with a reusable YAML template.',
    source: {
      label: 'Create and version a Classic task group',
      url: 'https://learn.microsoft.com/en-us/azure/devops/pipelines/library/task-groups?view=azure-devops'
    }
  },
  {
    id: '3.4-09', topic: '3.4',
    title: 'Protect a deployment with an environment approval',
    lesson: 'Protect the resource',
    activities: [guide('3.4'), lab('approval'), lab('gh-review'), question('cp-environment-review'), question('cp-protected-input')],
    gap: null,
    source: {
      label: 'Configure checks on protected resources',
      url: 'https://learn.microsoft.com/en-us/azure/devops/pipelines/process/approvals?view=azure-devops'
    }
  },

  // 3.5 · Deployment strategies
  {
    id: '3.5-01', topic: '3.5',
    title: 'Compare canary, ring, blue-green and A/B releases',
    lesson: 'Limit exposure',
    activities: [guide('3.5'), incident('3.5'), lab('ring'), question('cp-rollout-match'), question('cp-experiment')],
    gap: null,
    source: {
      label: 'Plan progressive exposure and release checks',
      url: 'https://learn.microsoft.com/en-us/azure/well-architected/operational-excellence/safe-deployments'
    }
  },
  {
    id: '3.5-02', topic: '3.5',
    title: 'Decide when to use a feature flag for a rollout',
    lesson: 'Control exposure',
    activities: [guide('3.6'), question('cp-dark-launch'), question('cp-flag-switch'), term('Feature flag')],
    gap: null,
    source: {
      label: 'Manage flags in Azure App Configuration',
      url: 'https://learn.microsoft.com/en-us/azure/azure-app-configuration/manage-feature-flags'
    }
  },
  {
    id: '3.5-03', topic: '3.5',
    title: 'Order prerequisite deployments before consumers',
    lesson: 'Expand the schema',
    activities: [guide('3.6'), lab('stages'), lab('dispatch'), question('cp-ordered-releases'), question('cp-expand')],
    gap: null,
    source: {
      label: 'Make later stages depend on earlier deployments',
      url: 'https://learn.microsoft.com/en-us/azure/devops/pipelines/process/stages?view=azure-devops'
    }
  },
  {
    id: '3.5-04', topic: '3.5',
    title: 'Balance traffic and preserve availability during slot swaps',
    lesson: 'Choose the infrastructure',
    activities: [guide('3.5'), incident('3.6'), question('cp-swap-order'), question('cp-slot-settings'), peer('peer-3.5-a')],
    gap: null,
    source: {
      label: 'Configure App Service slots and traffic routing',
      url: 'https://learn.microsoft.com/en-us/azure/app-service/deploy-staging-slots'
    }
  },
  {
    id: '3.5-05', topic: '3.5',
    title: 'Plan capacity and readiness during a rolling update',
    lesson: 'Choose the infrastructure',
    activities: [guide('3.5'), question('cp-rolling'), peer('peer-3.5-b'), term('Readiness probe')],
    gap: null,
    source: {
      label: 'Check a Kubernetes rolling update',
      url: 'https://kubernetes.io/docs/concepts/workloads/controllers/deployment/'
    }
  },
  {
    id: '3.5-06', topic: '3.5',
    title: 'Plan an urgent patch across supported release lines',
    lesson: 'Choose a branch lifetime',
    activities: [guide('2.1'), incident('2.1'), question('cp-backport-review'), question('cp-release-fix')],
    gap: 'The branch exercises stop before rollout. Identify the production baseline, required checks, release owner, recovery step and other branches that need the repair.',
    source: {
      label: 'Follow a production hotfix through a release branch',
      url: 'https://learn.microsoft.com/en-us/devops/operate/how-microsoft-operates-devops'
    }
  },
  {
    id: '3.5-07', topic: '3.5',
    title: 'Set stop conditions and exercise a recovery path',
    lesson: 'Agree on the decision',
    activities: [guide('3.5'), lab('rollback'), question('cp-swap-back'), question('cp-traffic-mixture'), question('cp-migration-retry')],
    gap: null,
    source: {
      label: 'Plan recovery when a rollout fails',
      url: 'https://learn.microsoft.com/en-us/azure/well-architected/operational-excellence/safe-deployments'
    }
  },

  // 3.6 · Implementing deployments
  {
    id: '3.6-01', topic: '3.6',
    title: 'Target and refresh flags with Azure App Configuration',
    lesson: 'Control exposure',
    activities: [guide('3.6'), incident('3.6'), question('cp-flag-filter'), question('cp-flag-stale'), peer('peer-3.6-a')],
    gap: null,
    source: {
      label: 'Set targeting and rollout options for feature flags',
      url: 'https://learn.microsoft.com/en-us/azure/azure-app-configuration/manage-feature-flags'
    }
  },
  {
    id: '3.6-02', topic: '3.6',
    title: 'Deliver the tested container image to the right target',
    lesson: 'Deploy a compatible version',
    activities: [guide('3.6'), question('cp-image-digest'), incident('3.5'), peer('peer-3.5-a'), term('Image digest')],
    gap: 'The case changes routing for deployed revisions. Identify the manifest, registry and image reference that a deployment task needs.',
    source: {
      label: 'Deploy Kubernetes manifests from a pipeline',
      url: 'https://learn.microsoft.com/en-us/azure/devops/pipelines/ecosystems/kubernetes/deploy?view=azure-devops'
    }
  },
  {
    id: '3.6-03', topic: '3.6',
    title: 'Deploy a built package and run deployment scripts',
    lesson: 'Deploy a compatible version',
    activities: [guide('3.6'), lab('artifact'), lab('rollback'), peer('peer-3.6-b'), question('cp-lifecycle')],
    gap: 'The labs move artifacts and order scripts. Identify the actual package path, target slot and post-deployment check in a deployment task.',
    source: {
      label: 'Deploy an App Service package from Azure Pipelines',
      url: 'https://learn.microsoft.com/en-us/azure/app-service/deploy-azure-pipelines'
    }
  },
  {
    id: '3.6-04', topic: '3.6',
    title: 'Coordinate a database task with a compatible app version',
    lesson: 'Expand the schema',
    activities: [guide('3.6'), question('cp-expand'), question('cp-migration-retry'), term('Expand and contract')],
    gap: 'Migration safety is covered. Read the database task inputs and identify the target, deployment artifact and error path.',
    source: {
      label: 'Deploy a SQL project or script from a pipeline',
      url: 'https://learn.microsoft.com/en-us/azure/devops/pipelines/targets/azure-sqldb?view=azure-devops'
    }
  },

  // 3.7 · Infrastructure as code
  {
    id: '3.7-01', topic: '3.7',
    title: 'Choose resource provisioning or guest configuration',
    lesson: 'Handle guest configuration',
    activities: [guide('3.7'), incident('3.7'), question('cp-iac-choice'), question('cp-guest-policy'), term('Configuration drift')],
    gap: null,
    source: {
      label: 'Compare machine policy and resource configuration',
      url: 'https://learn.microsoft.com/en-us/azure/governance/machine-configuration/overview/01-overview-concepts'
    }
  },
  {
    id: '3.7-02', topic: '3.7',
    title: 'Audit or correct drift with Azure Machine Configuration',
    lesson: 'Handle guest configuration',
    activities: [guide('3.7'), incident('3.7'), question('cp-guest-policy'), term('Configuration drift')],
    gap: null,
    source: {
      label: 'Compare Azure Machine Configuration assignment modes',
      url: 'https://learn.microsoft.com/en-us/azure/governance/machine-configuration/concepts/remediation-options'
    }
  },
  {
    id: '3.7-03', topic: '3.7',
    title: 'Review and test an infrastructure revision before applying it',
    lesson: 'Check the right layer',
    activities: [guide('3.7'), incident('3.7'), question('cp-preview-order'), question('cp-review-inputs'), question('cp-same-source')],
    gap: null,
    source: {
      label: 'Preview Bicep changes at the deployment scope',
      url: 'https://learn.microsoft.com/en-us/azure/azure-resource-manager/bicep/deploy-what-if'
    }
  },
  {
    id: '3.7-04', topic: '3.7',
    title: 'Plan the transition from Azure Automation State Configuration',
    lesson: null,
    activities: [],
    gap: 'No local migration exercise. Compare existing desired state configuration (DSC) files with machine assignments and identify what must change before retirement.',
    source: {
      label: 'Plan a migration to Azure Machine Configuration',
      url: 'https://learn.microsoft.com/en-us/azure/governance/machine-configuration/migrate-from-azure-automation'
    }
  },
  {
    id: '3.7-05', topic: '3.7',
    title: 'Trace self-service in Azure Deployment Environments',
    lesson: null,
    activities: [incident('3.7'), question('cp-catalog-source'), term('Azure Deployment Environments')],
    gap: 'The case covers the model. Trace a catalog item to its project, identity and environment type in the setup example.',
    source: {
      label: 'Set up a dev center, catalog and project',
      url: 'https://learn.microsoft.com/en-us/azure/deployment-environments/quickstart-create-and-configure-projects'
    }
  },

  // 3.8 · Maintaining pipelines
  {
    id: '3.8-01', topic: '3.8',
    title: 'Diagnose failures, slow runs and flaky tests',
    lesson: 'Track reliability separately',
    activities: [guide('3.8'), question('cp-failure-trend'), question('cp-flaky'), question('cp-longest'), term('Flaky test'), question('cp-quality-rate')],
    gap: null,
    source: {
      label: 'Investigate flaky tests in Azure Pipelines',
      url: 'https://learn.microsoft.com/en-us/azure/devops/pipelines/test/flaky-test-management?view=azure-devops'
    }
  },
  {
    id: '3.8-02', topic: '3.8',
    title: 'Reduce repeat work without losing required outputs',
    lesson: 'Cache replaceable inputs',
    activities: [guide('3.8'), incident('3.8'), question('cp-cache-inexact'), peer('peer-3.8-b'), question('cp-cache-artifact')],
    gap: null,
    source: {
      label: 'Configure and troubleshoot pipeline caching',
      url: 'https://learn.microsoft.com/en-us/azure/devops/pipelines/release/caching?view=azure-devops'
    }
  },
  {
    id: '3.8-03', topic: '3.8',
    title: 'Find the cheapest useful increase in parallel capacity',
    lesson: 'Separate queue time from execution',
    activities: [guide('3.8'), lab('parallel'), question('cp-parallel-price'), question('cp-job-utilization'), peer('peer-3.4-a')],
    gap: null,
    source: {
      label: 'Plan parallel jobs and costs',
      url: 'https://learn.microsoft.com/en-us/azure/devops/pipelines/licensing/concurrent-jobs?view=azure-devops'
    }
  },
  {
    id: '3.8-04', topic: '3.8',
    title: 'Preserve the required build and release evidence',
    lesson: 'Publish required outputs',
    activities: [guide('3.8'), incident('3.8'), question('cp-retention-window'), question('cp-retention-target'), peer('peer-3.8-a')],
    gap: null,
    source: {
      label: 'Set retention for Azure Pipelines runs',
      url: 'https://learn.microsoft.com/en-us/azure/devops/pipelines/policies/retention?view=azure-devops'
    }
  },
  {
    id: '3.8-05', topic: '3.8',
    title: 'Keep required dependency versions during feed cleanup',
    lesson: 'Promote the exact version',
    activities: [guide('3.1'), question('cp-feed-sources'), question('cp-promote')],
    gap: 'The questions focus on restoring and promoting packages. Check how a feed policy treats downloaded versions and those promoted to a view.',
    source: {
      label: 'Configure Azure Artifacts feed retention',
      url: 'https://learn.microsoft.com/en-us/azure/devops/artifacts/how-to/delete-and-recover-packages?view=azure-devops'
    }
  },
  {
    id: '3.8-06', topic: '3.8',
    title: 'Move a Classic build and release to YAML safely',
    lesson: null,
    activities: [question('cp-classic')],
    gap: 'One untimed question covers cutover. Map triggers, task groups, service connections and approvals, then plan one publishing path during migration.',
    source: {
      label: 'Migrate a Classic pipeline to YAML',
      url: 'https://learn.microsoft.com/en-us/azure/devops/pipelines/release/from-classic-pipelines?view=azure-devops'
    }
  },

  // 3.9 · Bicep
  {
    id: '3.9-01', topic: '3.9',
    title: 'Model an ARM deployment in Bicep across scopes',
    lesson: 'Reference the right scope',
    activities: [guide('3.9'), incident('3.9'), question('cp-lookup-group'), question('cp-implicit'), peer('peer-3.9-a')],
    gap: null,
    source: {
      label: 'Reference a resource at another scope',
      url: 'https://learn.microsoft.com/en-us/azure/azure-resource-manager/bicep/existing-resource'
    }
  },
  {
    id: '3.9-02', topic: '3.9',
    title: 'Pass safe inputs and outputs between Bicep modules',
    lesson: 'Expose a safe value',
    activities: [guide('3.9'), incident('3.9'), question('cp-mod-out'), question('cp-param-sort'), peer('peer-3.9-b')],
    gap: null,
    source: {
      label: 'Create, reuse and call Bicep modules',
      url: 'https://learn.microsoft.com/en-us/azure/azure-resource-manager/bicep/modules'
    }
  },

  // 4.1 · Authentication and authorization
  {
    id: '4.1-01', topic: '4.1',
    title: 'Compare Entra service principals and managed identities',
    lesson: 'Choose the identity lifetime',
    activities: [guide('4.1'), incident('4.1'), question('cp-identity-pairs'), question('cp-redeploy'), term('Service principal')],
    gap: 'Practice emphasizes system-assigned and user-assigned identities. Decide what changes if a host cannot use either type directly.',
    source: {
      label: 'Choose a Microsoft Entra service account',
      url: 'https://learn.microsoft.com/en-us/entra/architecture/secure-service-accounts'
    }
  },
  {
    id: '4.1-02', topic: '4.1',
    title: 'Scope GITHUB_TOKEN or choose a GitHub App',
    lesson: null,
    activities: [question('cp-token'), question('cp-installation'), question('cp-token-narrow'), peer('peer-4.1-b'), lab('gh-token')],
    gap: null,
    source: {
      label: 'Decide when to build a GitHub App',
      url: 'https://docs.github.com/en/apps/creating-github-apps/about-creating-github-apps/deciding-when-to-build-a-github-app'
    }
  },
  {
    id: '4.1-03', topic: '4.1',
    title: 'Recognize when a GitHub personal token is appropriate',
    lesson: null,
    activities: [question('cp-token')],
    gap: 'The token appears as an alternative. Compare fine-grained resource selection, expiry and owner approval with an app installation.',
    source: {
      label: 'Manage GitHub personal access tokens',
      url: 'https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens'
    }
  },
  {
    id: '4.1-04', topic: '4.1',
    title: 'Authorize a service connection for a deployment',
    lesson: 'Separate deployment from execution',
    activities: [guide('4.1'), question('cp-connection'), question('cp-service-auth'), term('Service connection')],
    gap: null,
    source: {
      label: 'Create an Azure Resource Manager service connection',
      url: 'https://learn.microsoft.com/en-us/azure/devops/pipelines/library/connect-to-azure?view=azure-devops'
    }
  },
  {
    id: '4.1-05', topic: '4.1',
    title: 'Limit and replace an Azure DevOps personal token',
    lesson: null,
    activities: [],
    gap: 'No local Azure DevOps PAT exercise. For a legacy client, identify the necessary scope, expiry and replacement plan.',
    source: {
      label: 'Manage Azure DevOps personal access tokens',
      url: 'https://learn.microsoft.com/en-us/azure/devops/organizations/accounts/use-personal-access-tokens-to-authenticate?view=azure-devops'
    }
  },
  {
    id: '4.1-06', topic: '4.1',
    title: 'Assign GitHub repository roles for delegated work',
    lesson: null,
    activities: [incident('4.1'), question('cp-triage'), question('cp-contract')],
    gap: null,
    source: {
      label: 'Compare GitHub organization repository roles',
      url: 'https://docs.github.com/en/organizations/managing-user-access-to-your-organizations-repositories/managing-repository-roles/repository-roles-for-an-organization'
    }
  },
  {
    id: '4.1-07', topic: '4.1',
    title: 'Grant Azure DevOps rights through security groups',
    lesson: null,
    activities: [question('cp-entitlement'), peer('peer-4.1-a')],
    gap: 'Examples cover access levels and area permissions. Map a group to a project role and check the effective permission on a single repository.',
    source: {
      label: 'Create and manage Azure DevOps security groups',
      url: 'https://learn.microsoft.com/en-us/azure/devops/organizations/security/add-manage-security-groups?view=azure-devops'
    }
  },
  {
    id: '4.1-08', topic: '4.1',
    title: 'Choose Stakeholder access or an outside collaborator role',
    lesson: null,
    activities: [peer('peer-4.1-a'), question('cp-entitlement'), question('cp-contract')],
    gap: null,
    source: {
      label: 'Compare Azure DevOps access levels',
      url: 'https://learn.microsoft.com/en-us/azure/devops/organizations/security/access-levels?view=azure-devops'
    }
  },
  {
    id: '4.1-09', topic: '4.1',
    title: 'Set up a project and divide work between teams',
    lesson: null,
    activities: [question('cp-iteration'), peer('peer-1.2-b')],
    gap: 'Existing questions assume teams and paths exist. Draw each team’s area ownership, iteration calendar and backlog boundary.',
    source: {
      label: 'Configure an Azure DevOps team',
      url: 'https://learn.microsoft.com/en-us/azure/devops/organizations/settings/add-teams?view=azure-devops'
    }
  },

  // 4.2 · Sensitive information in automation
  {
    id: '4.2-01', topic: '4.2',
    title: 'Choose the right Key Vault object and access role',
    lesson: 'Protect remaining secrets',
    activities: [guide('4.2'), question('cp-vault-object'), question('cp-vault-plane'), question('cp-variable-snapshot'), term('Azure Key Vault')],
    gap: 'The exercises emphasize secret reads. Identify what rotates for a key or certificate and which application depends on it.',
    source: {
      label: 'Compare Key Vault secrets, keys and certificates',
      url: 'https://learn.microsoft.com/en-us/azure/key-vault/general/overview'
    }
  },
  {
    id: '4.2-02', topic: '4.2',
    title: 'Use GitHub OIDC and scope any remaining secrets',
    lesson: 'Establish trust',
    activities: [guide('4.2'), incident('4.2'), question('cp-trust-match'), peer('peer-4.2-a'), peer('peer-4.2-b'), lab('gh-oidc')],
    gap: null,
    source: {
      label: 'Configure OpenID Connect for Azure in GitHub Actions',
      url: 'https://docs.github.com/en/actions/how-tos/secure-your-work/security-harden-deployments/oidc-in-azure'
    }
  },
  {
    id: '4.2-03', topic: '4.2',
    title: 'Federate an Azure pipeline and map vault secrets',
    lesson: 'Separate deployment from execution',
    activities: [guide('4.1'), question('cp-connection'), question('cp-rotated'), question('cp-new-name'), term('Workload identity federation')],
    gap: 'The questions cover connection scope and mapped values. Trace the federation setup and distinguish trust from access to the target.',
    source: {
      label: 'Configure federation for an Azure service connection',
      url: 'https://learn.microsoft.com/en-us/azure/devops/pipelines/library/connect-to-azure?view=azure-devops'
    }
  },
  {
    id: '4.2-04', topic: '4.2',
    title: 'Protect a signing file during deployment',
    lesson: 'Protect remaining secrets',
    activities: [guide('4.2'), question('cp-secure-upload'), question('cp-secure-rotation'), question('cp-file-boundary')],
    gap: null,
    source: {
      label: 'Authorize a secure file for a pipeline',
      url: 'https://learn.microsoft.com/en-us/azure/devops/pipelines/library/secure-files?view=azure-devops'
    }
  },
  {
    id: '4.2-05', topic: '4.2',
    title: 'Keep credentials out of arguments and logs',
    lesson: 'Protect remaining secrets',
    activities: [guide('4.2'), incident('4.2'), question('cp-env-map'), question('cp-structured-mask'), question('cp-logging'), lab('gh-token')],
    gap: null,
    source: {
      label: 'Handle secrets safely in Azure Pipelines',
      url: 'https://learn.microsoft.com/en-us/azure/devops/pipelines/security/secrets?view=azure-devops'
    }
  },

  // 4.3 · Security and compliance scanning
  {
    id: '4.3-01', topic: '4.3',
    title: 'Place code, license, dependency and secret checks',
    lesson: 'Review source and dependency changes',
    activities: [guide('4.3'), incident('4.3'), question('cp-scan-map'), question('cp-license'), peer('peer-4.3-b')],
    gap: null,
    source: {
      label: 'Select GitHub security features for a repository',
      url: 'https://docs.github.com/en/code-security/getting-started/github-security-features'
    }
  },
  {
    id: '4.3-02', topic: '4.3',
    title: 'Connect an Azure DevOps organization to Defender for Cloud',
    lesson: null,
    activities: [question('cp-multi-cloud')],
    gap: 'The question identifies the service. Trace the prerequisites, organization selection and evidence of a working connector.',
    source: {
      label: 'Onboard Azure DevOps to Defender for Cloud',
      url: 'https://learn.microsoft.com/en-us/azure/defender-for-cloud/quickstart-onboard-devops'
    }
  },
  {
    id: '4.3-03', topic: '4.3',
    title: 'Set up GitHub security checks for source and secrets',
    lesson: 'Protect the push',
    activities: [guide('4.3'), incident('4.3'), question('cp-codeql'), question('cp-supported-secret'), question('cp-dependency-pr')],
    gap: null,
    source: {
      label: 'Set up code, dependency and secret scanning',
      url: 'https://docs.github.com/en/code-security/getting-started/quickstart-for-securing-your-repository'
    }
  },
  {
    id: '4.3-04', topic: '4.3',
    title: 'Configure Advanced Security for Azure Repos',
    lesson: null,
    activities: [],
    gap: 'No untimed configuration example for Azure Repos. Identify repository enablement, pipeline scan tasks and PR reporting prerequisites.',
    source: {
      label: 'Configure GitHub Advanced Security for Azure DevOps',
      url: 'https://learn.microsoft.com/en-us/azure/devops/repos/security/configure-github-advanced-security-features?view=azure-devops'
    }
  },
  {
    id: '4.3-05', topic: '4.3',
    title: 'Verify the GitHub Advanced Security connection to Defender',
    lesson: null,
    activities: [question('cp-multi-cloud')],
    gap: 'The overview question stops at the dashboard. Use the setup walkthrough to identify what links a repository finding to cloud context.',
    source: {
      label: 'Deploy and validate the Defender integration',
      url: 'https://learn.microsoft.com/en-us/azure/defender-for-cloud/github-advanced-security-deploy'
    }
  },
  {
    id: '4.3-06', topic: '4.3',
    title: 'Scan an image and follow its digest into production',
    lesson: 'Inspect the built image',
    activities: [guide('4.3'), incident('4.3'), question('cp-image-scan'), question('cp-registry-running'), question('cp-image-digest')],
    gap: null,
    source: {
      label: 'Review Defender container vulnerability assessment',
      url: 'https://learn.microsoft.com/en-us/azure/defender-for-cloud/agentless-vulnerability-assessment-azure'
    }
  },
  {
    id: '4.3-07', topic: '4.3',
    title: 'Run CodeQL in the build container',
    lesson: null,
    activities: [question('cp-codeql')],
    gap: 'The local question identifies the scanner. Trace where checkout, initialization, compilation and analysis run in the workflow example.',
    source: {
      label: 'Configure CodeQL analysis inside a container',
      url: 'https://docs.github.com/en/code-security/tutorials/customize-code-scanning/run-in-a-container'
    }
  },
  {
    id: '4.3-08', topic: '4.3',
    title: 'Triage a Dependabot alert for an existing dependency',
    lesson: 'Watch existing dependencies',
    activities: [guide('4.3'), incident('4.3'), question('cp-remediate'), question('cp-new-advisory'), peer('peer-4.3-a')],
    gap: null,
    source: {
      label: 'Use Dependabot alerts to assess dependencies',
      url: 'https://docs.github.com/en/code-security/concepts/supply-chain-security/dependabot-alerts'
    }
  },

  // 5.1 · Configuring monitoring
  {
    id: '5.1-01', topic: '5.1',
    title: 'Turn a log query into a useful team alert',
    lesson: 'Define the alert rule',
    activities: [guide('5.1'), incident('5.1'), question('cp-log-alert'), question('cp-shared-oncall'), question('cp-maintenance-scope')],
    gap: 'Alerts and recipients have local practice. Sketch the link between a log search alert and a task in the team’s workflow.',
    source: {
      label: 'Route Azure Monitor alerts through Logic Apps',
      url: 'https://learn.microsoft.com/en-us/azure/azure-monitor/alerts/alerts-logic-apps?tabs=send-teams-message'
    }
  },
  {
    id: '5.1-02', topic: '5.1',
    title: 'Collect requests and dependencies in Application Insights',
    lesson: 'Collect the right signal',
    activities: [guide('5.1'), incident('5.1'), question('cp-outgoing'), question('cp-availability'), term('Telemetry'), peer('peer-5.1-b')],
    gap: null,
    source: {
      label: 'Enable OpenTelemetry for Application Insights',
      url: 'https://learn.microsoft.com/en-us/azure/azure-monitor/app/opentelemetry-enable'
    }
  },
  {
    id: '5.1-03', topic: '5.1',
    title: 'Connect a virtual machine to VM insights',
    lesson: null,
    activities: [peer('peer-5.1-a')],
    gap: 'One review covers an absent signal. Trace the monitoring agent, data collection rule and destination for a new VM.',
    source: {
      label: 'Enable VM insights in Azure Monitor',
      url: 'https://learn.microsoft.com/en-us/azure/azure-monitor/vm/vminsights-enable-portal'
    }
  },
  {
    id: '5.1-04', topic: '5.1',
    title: 'Collect Kubernetes logs with Container insights',
    lesson: 'Collect the right signal',
    activities: [guide('5.1'), question('cp-pods')],
    gap: 'The local question identifies the service. Locate the collection settings, workspace and log streams for a new cluster.',
    source: {
      label: 'Set up Azure Monitor for AKS',
      url: 'https://learn.microsoft.com/en-us/azure/azure-monitor/containers/kubernetes-monitoring-enable'
    }
  },
  {
    id: '5.1-05', topic: '5.1',
    title: 'Route storage logs to the right workspace',
    lesson: 'Collect the right signal',
    activities: [guide('5.1'), question('cp-diagnostic'), question('cp-diagnostic-routing'), term('Diagnostic setting')],
    gap: null,
    source: {
      label: 'Collect and analyze Blob Storage monitoring data',
      url: 'https://learn.microsoft.com/en-us/azure/storage/blobs/monitor-blob-storage'
    }
  },
  {
    id: '5.1-06', topic: '5.1',
    title: 'Inspect network topology and connection health',
    lesson: null,
    activities: [],
    gap: 'No local Network Insights exercise. Pick two endpoints and decide which topology view, health signal and connection test would narrow down a failure.',
    source: {
      label: 'Explore Azure Monitor Network Insights',
      url: 'https://learn.microsoft.com/en-us/azure/network-watcher/network-insights-overview'
    }
  },
  {
    id: '5.1-07', topic: '5.1',
    title: 'Create and filter an Insights chart in GitHub Projects',
    lesson: null,
    activities: [],
    gap: 'No local chart setup. Choose an issue filter and grouping for a chart of work by owner, then explain which items it omits.',
    source: {
      label: 'Configure charts in GitHub Projects',
      url: 'https://docs.github.com/en/issues/planning-and-tracking-with-projects/viewing-insights-from-your-project/configuring-charts'
    }
  },
  {
    id: '5.1-08', topic: '5.1',
    title: 'Read GitHub Actions usage and performance insights',
    lesson: null,
    activities: [],
    gap: 'No untimed GitHub metrics task. Identify which report would help with a slow workflow and which would help with usage trends.',
    source: {
      label: 'Explore organization-level Actions metrics',
      url: 'https://docs.github.com/en/organizations/collaborating-with-groups-in-organizations/viewing-github-actions-metrics-for-your-organization'
    }
  },
  {
    id: '5.1-09', topic: '5.1',
    title: 'Set up GitHub Actions failure notifications',
    lesson: null,
    activities: [],
    gap: 'No direct untimed configuration task. Contrast a personal failed-run notification with a workflow that alerts a shared channel.',
    source: {
      label: 'Manage GitHub Actions notifications',
      url: 'https://docs.github.com/en/subscriptions-and-notifications/how-tos/managing-github-actions-notifications'
    }
  },
  {
    id: '5.1-10', topic: '5.1',
    title: 'Notify a team about an Azure Pipelines event',
    lesson: 'Route the right event',
    activities: [guide('1.3'), question('cp-hook-service')],
    gap: 'The question covers a custom webhook. Design a built-in subscription for a particular pipeline, outcome and recipient group.',
    source: {
      label: 'Configure team notification subscriptions',
      url: 'https://learn.microsoft.com/en-us/azure/devops/organizations/notifications/manage-team-group-global-organization-notifications?view=azure-devops'
    }
  },

  // 5.2 · Analyzing metrics and logs
  {
    id: '5.2-01', topic: '5.2',
    title: 'Compare CPU, memory, disk and network evidence',
    lesson: null,
    activities: [question('cp-metric-log')],
    gap: 'The local CPU question only selects an alert type. Compare four resource charts over the same time range before attributing a slowdown.',
    source: {
      label: 'Analyze VM performance in Azure Monitor',
      url: 'https://learn.microsoft.com/en-us/azure/azure-monitor/vm/vminsights-performance'
    }
  },
  {
    id: '5.2-02', topic: '5.2',
    title: 'Compare usage with latency and failure trends',
    lesson: 'Filter and aggregate',
    activities: [guide('5.2'), question('cp-p95'), question('cp-sample-rate'), question('cp-weight'), peer('peer-5.2-b'), question('cp-instrument')],
    gap: 'Latency and request counts have local practice. Use the usage walkthrough to distinguish users, sessions and events.',
    source: {
      label: 'Analyze user activity in Application Insights',
      url: 'https://learn.microsoft.com/en-us/azure/azure-monitor/app/usage'
    }
  },
  {
    id: '5.2-03', topic: '5.2',
    title: 'Follow a slow request through its distributed trace',
    lesson: 'Trace the cause',
    activities: [guide('5.2'), incident('5.2'), question('cp-parent'), question('cp-dependency-join'), question('cp-trace-critical')],
    gap: null,
    source: {
      label: 'Investigate services with Application Map',
      url: 'https://learn.microsoft.com/en-us/azure/azure-monitor/app/app-map'
    }
  },
  {
    id: '5.2-04', topic: '5.2',
    title: 'Filter, group and interpret telemetry with KQL',
    lesson: 'Filter and aggregate',
    activities: [guide('5.2'), incident('5.2'), question('cp-aggregate-filter'), question('cp-five-minute-total'), peer('peer-5.2-a')],
    gap: null,
    source: {
      label: 'Practice common Kusto operators',
      url: 'https://learn.microsoft.com/en-us/kusto/query/tutorials/learn-common-operators?view=microsoft-fabric'
    }
  },
]
