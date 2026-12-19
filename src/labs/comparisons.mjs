const azure='https://learn.microsoft.com/en-us/azure/'
const dev=path=>azure+'devops/'+path+'?view=azure-devops'
export const comparisons=[
  {
    id:'condition',topic:'3.2',title:'Report or deploy?',
    common:'A single Azure Pipelines job runs tests, then a second step. The tests can pass or fail. The job still has an agent and no steps are skipped.',
    question:'Which condition belongs on the second step?',
    cases:[
      ['Publish the report after a pass or failure, but skip it if the run is canceled.',1,'succeededOrFailed() still allows a report after failed tests. It excludes cancellation.'],
      ['Deploy a package only when the tests pass.',0,'The default success check blocks the deployment if tests fail. A custom condition would replace that guard.']
    ],
    options:['succeeded()','succeededOrFailed()','always()'],
    clues:['Whether the steps share an agent','Whether to continue after test failure','Whether the test step can be skipped'],
    clue:1,
    rule:'Start with the included outcomes. A report often has to run after failure. A normal release must stop. always() can also permit cancellation-time cleanup when its parent is running.',
    sources:[{label:'Conditions in Azure Pipelines',url:dev('pipelines/process/conditions')}]
  },
  {
    id:'capacity',topic:'3.3',title:'Capacity or capability?',
    common:'A job needs a signing tool in an authorized self-hosted Azure Pipelines pool. Two agents are online and idle. They have permissions to run this pipeline.',
    question:'What should the team fix first?',
    cases:[
      ['One self-hosted parallel slot is free. No agent advertises the required tool capability.',2,'The slot is free. Install the tool on an eligible agent and make sure its capability is registered before trying again.'],
      ['Both agents have the required tool. Every organizational self-hosted parallel slot is occupied by a different pool.',0,'An idle matching agent still needs parallel capacity for this pool type. Wait for, release or add an appropriate slot.']
    ],
    options:['Free or add a self-hosted parallel job','Add a parallel job for Microsoft-hosted agents','Provision an agent that satisfies the demand'],
    clues:['Which scheduling requirement is unsatisfied','Whether this pipeline can access the pool','Whether idle agents are online in the pool'],
    clue:0,
    rule:'Job scheduling needs an eligible agent and an available parallel job. Check both before paying for more capacity.',
    sources:[{label:'Agent capabilities and demands',url:dev('pipelines/agents/agents')},
      {label:'Parallel jobs',url:dev('pipelines/licensing/concurrent-jobs')}]
  },
  {
    id:'rollout',topic:'3.5',title:'Swap or route traffic?',
    common:'An App Service application has a production slot and a warmed staging slot containing the candidate. The existing plan supports slots. Both versions can use the current database.',
    question:'What is the smallest change that satisfies the rollout requirement?',
    cases:[
      ['Move the whole audience to the candidate in one cutover. Keep the previous version ready for a reverse swap.',0,'With production as the target, a slot swap moves the candidate into production. The old version moves into the source slot.'],
      ['Expose a small percentage of new visitors to the candidate while the rest continue on the previous version.',2,'Set a traffic percentage for staging and observe it before promotion. Automatic routing can keep a client on the selected slot.']
    ],
    options:['Swap staging into production','Redeploy the candidate to production in place','Route a percentage of production traffic to staging'],
    clues:['Whether the candidate needs a warm-up','Whether both versions can read the database','Whether all visitors should move at once'],
    clue:2,
    rule:'A slot swap changes which version serves production. Percentage routing lets two versions serve different parts of the audience. It is not a promise of an exact request count.',
    sources:[{label:'Slot swap and traffic routing',url:azure+'app-service/deploy-staging-slots'}]
  },
  {
    id:'infrastructure',topic:'3.9',title:'Create or reference?',
    common:'A resource-group-scoped Bicep file needs a storage account in the same resource group. Its name is supplied at deployment time.',
    question:'How should the storage account appear in this Bicep file?',
    cases:[
      ['The platform team manages the account. This file must only read its endpoint.',1,'The existing declaration names the account without deploying it. Read the endpoint using the symbolic resource.'],
      ['This application owns the account and must provision it in every new environment.',2,'A deployable resource declaration specifies its desired configuration. An existing reference cannot create the missing account.']
    ],
    options:['Write the endpoint as a literal string','Declare the resource with existing','Declare a managed resource with its configuration'],
    clues:['Whether the scope is a resource group','Who owns the lifecycle of the resource','Whether the account name is a parameter'],
    clue:1,
    rule:'Treat lifecycle ownership as the deciding fact. A module can read a resource managed elsewhere with existing, while its own resources need deployable declarations.',
    sources:[{label:'Existing Bicep resources',url:azure+'azure-resource-manager/bicep/existing-resource'}]
  },
  {
    id:'identity',topic:'4.1',title:'Identity or permission?',
    common:'A GitHub Actions workflow uses OpenID Connect to deploy to Azure. The intended Azure tenant, client ID and deployment scope are known. The job can request a token.',
    question:'Which boundary needs attention now?',
    cases:[
      ['Azure Login rejects the assertion. Its subject names environment prod, while the trust expects a main branch subject.',0,'Trust validation fails before Azure issues the session. Match the intended subject, issuer and audience in the federated credential.'],
      ['Azure Login succeeds for the expected principal. The resource operation then returns AuthorizationFailed and that principal has no assignment at the scope.',1,'Authentication worked. Grant only the actions needed by that principal at the correct Azure scope.']
    ],
    options:['Correct the federated trust for the intended subject','Review Azure RBAC for the service principal','Give the workflow repository write permission'],
    clues:['Which workflow environment is selected','Whether the app uses federated sign-in','Which operation fails first'],
    clue:2,
    rule:'Separate a token exchange failure from a resource authorization failure. GitHub repository permissions cannot substitute for an Azure role.',
    sources:[{label:'OpenID Connect sign-in',url:azure+'developer/github/connect-from-azure-openid-connect'},
      {label:'Azure RBAC troubleshooting',url:azure+'role-based-access-control/troubleshooting'}]
  },
  {
    id:'git',topic:'2.2',title:'Undo or replay?',
    common:'Commit 4df7021 is an isolated, ordinary commit. The team requires a pull request and must preserve published history. Start on a fresh working branch from the relevant target.',
    question:'Which command creates the required change?',
    cases:[
      ['The commit is already on the release branch. Remove its effect without deleting subsequent work.',2,'A revert adds a new commit that reverses the selected change. Published history and later changes can remain.'],
      ['The commit is on main only. Apply its fix to the release branch without bringing other features.',0,'Cherry-pick replays the chosen change on the checked-out branch. Review dependencies and possible conflicts.']
    ],
    options:['git cherry-pick 4df7021','git reset --hard 4df7021','git revert 4df7021'],
    clues:['Whether to add or reverse the change','Whether a pull request is required','Whether published history can change'],
    clue:0,
    rule:'Use revert to create an inverse change and cherry-pick to copy a selected change. Rewriting branch history would violate this brief.',
    sources:[{label:'Git revert',url:'https://git-scm.com/docs/git-revert'},
      {label:'Azure Repos cherry-pick',url:dev('repos/git/cherry-pick')}]
  },
  {
    id:'metrics',topic:'1.2',title:'Lead time or cycle time?',
    common:'In Azure Boards a bug is created on Monday at 09:00, moves to In Progress on Wednesday at 09:00 and reaches Completed on Friday at 09:00. It is never reopened.',
    question:'Which measurement answers this stakeholder’s question?',
    cases:[
      ['Support asks how long the requester waited from filing through completion.',1,'Monday to Friday is four elapsed days. Lead time includes the time waiting to start.'],
      ['The engineering team asks how long it took after active work began.',2,'Wednesday to Friday is two elapsed days. Cycle time starts at the first qualifying active state.']
    ],
    options:['Cycle time · 4 days','Lead time · 4 days','Cycle time · 2 days'],
    clues:['When the clock stops','Whether to count a reopened interval','When the clock starts'],
    clue:2,
    rule:'For these Azure Boards widgets, lead time starts at item creation and cycle time starts when work begins. Both end at completion. Define the metric before interpreting a chart.',
    sources:[{label:'Azure Boards lead time and cycle time',url:dev('report/dashboards/cycle-time-and-lead-time')}]
  },
  {
    id:'signal',topic:'5.2',title:'Which telemetry table?',
    common:'Application Insights sends unsampled data to a Log Analytics workspace. The ticket API calls a remote payment service. You query the workspace with KQL.',
    question:'Which table has the individual events you need?',
    cases:[
      ['Measure durations recorded by the ticket API for each call it made to the payment service.',2,'From the ticket API’s perspective the payment call is an outgoing dependency. Filter its target and inspect DurationMs.'],
      ['Measure the end-to-end server durations of incoming requests handled by the ticket API.',0,'An incoming operation on the ticket API is a request. Its duration may include several dependencies.']
    ],
    options:['AppRequests','AppExceptions','AppDependencies'],
    clues:['Whether telemetry is sampled','Which service sends the call being timed','Whether the query uses a workspace scope'],
    clue:1,
    rule:'For a given service, incoming operations are requests and outgoing calls are dependencies. Workspace table names differ from the Application Insights query scope.',
    sources:[{label:'AppDependencies schema',url:azure+'azure-monitor/reference/tables/appdependencies'},
      {label:'AppRequests schema',url:azure+'azure-monitor/reference/tables/apprequests'}]
  }
]
export const comparisonBy=Object.fromEntries(comparisons.map(x=>[x.id,x]))
