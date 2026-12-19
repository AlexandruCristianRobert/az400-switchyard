// Four useful fragments and one plausible alternative per exercise. Position
// labels make the intended reading order explicit even when the file format
// accepts multiple key orders. We grade this brief, not arbitrary source code.
const ms='https://learn.microsoft.com/en-us/azure/'
const dev=path=>ms+'devops/'+path+'?view=azure-devops'
export const builds=[
  {
    id:'jobs',topic:'3.4',title:'Join two test jobs',file:'azure-pipelines.yml',language:'yaml',
    brief:'Two independent checks can start at the same time. Assemble the Package job so it runs only after both pass. Follow the team’s layout, with dependencies before steps.',
    before:'jobs:\n- job: Fares\n  steps:\n  - script: npm run check:fares\n- job: Tickets\n  steps:\n  - script: npm run check:tickets',
    slots:['Declare a sibling job','Name every direct dependency','Open the step list','Run the build inside the job'],
    pieces:['- job: Package','  dependsOn: [Fares, Tickets]','  steps:','  - script: npm run package','  dependsOn: Tickets'],
    reasons:[
      'Start a new entry in the jobs list at the same depth as Fares and Tickets.',
      'An earlier position in this file creates no dependency. Name every check that has to finish.',
      'The script belongs to the steps of Package, at the same nesting level as the other job properties.',
      'Inside steps, add the packaging command as a list item.'
    ],
    wrong:'Waiting for Tickets alone lets Package start while the fare check is still running. Neither check waits for the other.',
    rule:'Independent jobs can overlap. A dependency list joins the branches. The default condition requires the dependencies to succeed.',
    source:{url:dev('pipelines/process/phases'),label:'Azure job dependencies'}
  },
  {
    id:'workflow',topic:'3.3',title:'Rebuild a GitHub workflow',file:'.github/workflows/check.yml',language:'yaml',
    brief:'Start on pushes to main. Test on a Linux runner and run a separate packaging job only when the tests succeed. Use the team’s layout, with triggers above jobs and needs above runs-on.',
    before:'name: Fare checks',
    slots:['Limit the push event','Start a job map and run the test','Declare the dependent job and its prerequisite','Choose its runner and steps'],
    pieces:['on:\n  push:\n    branches: [main]',
      'jobs:\n  test:\n    runs-on: ubuntu-latest\n    steps:\n      - run: echo "Run fare tests"',
      '  package:\n    needs: test',
      '    runs-on: ubuntu-latest\n    steps:\n      - run: echo "Package the release"',
      '  package:\n    dependsOn: test'],
    reasons:[
      'A push filter under on scopes the workflow before the job graph exists.',
      'GitHub jobs form a mapping keyed by their identifiers. The first job owns its runner and its steps.',
      'Start a new sibling job and refer to the ID test. The GitHub key here is needs.',
      'The second job needs its own runner. The example uses echo commands to illustrate scheduling.'
    ],
    wrong:'dependsOn is the Azure Pipelines spelling. In GitHub Actions the package job waits using needs.',
    rule:'Filter events under on. For a normal downstream job, needs creates an edge with a default success requirement.',
    source:{url:'https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-jobs',label:'GitHub job dependencies'}
  },
  {
    id:'rollout',topic:'3.5',title:'Prepare a slot swap',file:'Production runbook',language:'steps',
    brief:'A Windows App Service plan supports slots and swap with preview. App Service Authentication is disabled. A staging slot already exists. Verify a read-only health page under target settings before committing the swap.',
    slots:['Prepare the slot settings','Load the tested candidate','Begin the first phase','Verify and commit'],
    pieces:[
      'Mark the environment-specific connection string as a deployment slot setting for both slots.',
      'Deploy the tested package to staging and check that the app starts.',
      'Start a swap with preview from staging to production. Wait for warm-up to finish.',
      'Check the source slot’s read-only health page. Complete the swap only if healthy. Otherwise cancel the preview.',
      'Enable auto swap so staging is promoted when deployment finishes.'
    ],
    reasons:[
      'Set up the environment-specific values before starting the deployment.',
      'Staging must contain the release candidate before you warm it with target settings.',
      'Start the two-phase operation with production as the target. During preview the source can use production settings.',
      'Test the warmed source instance before routing production traffic to it. Keep this probe free of side effects.'
    ],
    wrong:'Auto swap can promote a warmed deployment without the required manual preview check. The brief needs a decision between the two phases.',
    rule:'Slot-specific values stay with their destination. Preview applies target settings to the source during warm-up, so treat test requests with care.',
    source:{url:ms+'app-service/deploy-staging-slots',label:'App Service swap phases and exceptions'}
  },
  {
    id:'bicep',topic:'3.9',title:'Reference an existing network',file:'network.bicep',language:'bicep',
    brief:'A separate team owns a virtual network in another resource group in this subscription. Return its ID without configuring it. Use the team’s order of inputs, symbolic declaration, scope and output.',
    slots:['Name the two inputs','Declare a reference only','Resolve the name in the owner’s resource group','Expose the network resource ID'],
    pieces:[
      'param networkName string\nparam networkGroup string',
      "resource vnet 'Microsoft.Network/virtualNetworks@2023-11-01' existing = {",
      '  name: networkName\n  scope: resourceGroup(networkGroup)\n}',
      'output networkId string = vnet.id',
      "resource vnet 'Microsoft.Network/virtualNetworks@2023-11-01' = {"
    ],
    reasons:[
      'Parameterise both the name and the separate resource group.',
      'The existing keyword tells Bicep to resolve a resource owned elsewhere.',
      'The declaration needs both the name and the other resource group as its scope.',
      'Use the symbolic name’s id property to return the fully qualified identifier.'
    ],
    wrong:'A declaration without existing describes a deployment. This module has no permission or configuration to manage that network.',
    rule:'Use existing to reference a resource. Set its scope explicitly when it lives outside the deployment’s resource group.',
    source:{url:ms+'azure-resource-manager/bicep/existing-resource',label:'Reference existing resources in Bicep'}
  },
  {
    id:'identity',topic:'4.2',title:'Request a federated token',file:'Identity handoff',language:'steps',
    brief:'A GitHub Actions deployment to the prod environment must sign in to Azure without a stored client secret. The Entra application already exists. Order the handoff from trust setup to a scoped deployment.',
    slots:['Set up trust and authorization','Allow a token request in the job','Sign in as the application','Make an authorized resource operation'],
    pieces:[
      'Configure a federated identity credential matching the repository and prod environment. Assign the service principal a narrow Azure role.',
      'Use environment: prod on the job. Set id-token: write under permissions and allow only other permissions the job needs.',
      'Use Azure Login with the client, tenant and subscription IDs. Exchange the GitHub identity token through the matching trust.',
      'Run the deployment against the permitted resource group using the Azure session.',
      'Give GITHUB_TOKEN contents: write so Azure will allow resource changes.'
    ],
    reasons:[
      'The identity needs both a matching trust relationship and permission at the resource scope.',
      'A workflow needs permission to request an identity token. The environment also affects the subject claim.',
      'Azure Login can now exchange the identity assertion for Azure access without a stored password.',
      'The access token identifies the principal. Its Azure role determines which operation will succeed.'
    ],
    wrong:'Repository contents permission cannot grant a role on an Azure resource. It also expands the repository permissions unnecessarily.',
    rule:'Token request, trust validation and resource authorization are three separate checks. Inspect the first one that fails.',
    source:{url:ms+'developer/github/connect-from-azure-openid-connect',label:'OpenID Connect from GitHub to Azure'}
  },
  {
    id:'git',topic:'2.1',title:'Bring a fix across safely',file:'Backport checklist',language:'steps',
    brief:'A single, independent fix 61beea2 is on main. The release/7 branch cannot receive new features. Work on a new branch from the latest remote release tip, verify locally and use a pull request.',
    slots:['Refresh references','Branch from the maintenance line','Copy just the independent change','Validate before requesting a merge'],
    pieces:['git fetch origin','git switch -c backport/271 origin/release/7','git cherry-pick 61beea2',
      'Run the release tests. Push backport/271 and open a PR targeting release/7.',
      'git merge origin/main'],
    reasons:[
      'Refresh remote-tracking references before creating the short-lived branch.',
      'Base the backport on the release branch to preserve its version and dependencies.',
      'Apply only the selected change as a new commit. If conflicts appear, resolve and retest or abort the cherry-pick.',
      'Verify the maintenance build and review it against the correct target.'
    ],
    wrong:'Merging main would carry unrelated changes. The release policy calls for a single selected fix.',
    rule:'A cherry-pick replays a chosen change on the current line. Check that the selected commit is independent and test the result.',
    source:{url:dev('repos/git/cherry-pick'),label:'Cherry-pick a fix into another branch'}
  },
  {
    id:'flow',topic:'1.1',title:'Trace a release',file:'Change record',language:'steps',
    brief:'An auditor wants to follow one customer request through a linked pull request, a tested build and a production deployment. The same package must be used at every stage.',
    slots:['Record intent','Connect code to the request','Establish build identity','Preserve identity in production'],
    pieces:[
      'Create work item 271 with the acceptance criteria for a fare change.',
      'Link the PR to 271. Review, validate and merge the change under the branch policy.',
      'Build the merge commit, run the tests and publish a versioned artifact with its source and run IDs.',
      'Deploy that artifact. Keep the environment record with the run ID and the exact artifact version.',
      'Check out the current main branch and build a replacement artifact during production deployment.'
    ],
    reasons:[
      'The work item gives later links a stable business reference.',
      'The PR connects source history and the review decision to the requested change.',
      'The merge commit and run establish which output was tested.',
      'A deployment record points from the environment back to that same build. Use the linked PR to recover the reason.'
    ],
    wrong:'A rebuild can resolve a different commit or a dependency update. Its bits have not passed the tests recorded for the original artifact.',
    rule:'A traceable release connects intent, code, build output and deployment. Use immutable identifiers across the handoffs.',
    source:{url:dev('cross-service/end-to-end-traceability'),label:'End-to-end traceability in Azure DevOps'}
  },
  {
    id:'kql',topic:'5.2',title:'Rebuild a query',file:'failed-requests.kql',language:'kql',
    brief:'A Log Analytics workspace receives unsampled request telemetry. List the five App Service role names with the most failed incoming requests in the past 30 minutes. Use one combined filter and the supplied column names.',
    slots:['Start with incoming requests','Restrict both the time and outcome','Count failed rows per role','Rank by that count'],
    pieces:[
      'AppRequests',
      '| where TimeGenerated >= ago(30m) and Success == false',
      '| summarize Failed = count() by AppRoleName',
      '| top 5 by Failed desc',
      'AppDependencies'
    ],
    reasons:[
      'Select the workspace table for the inbound server operation.',
      'TimeGenerated and Success belong to individual request rows. Apply both predicates before aggregation.',
      'The filtered input contains one row per failed request in this example. Group it by role and name the count.',
      'The Failed column exists after summarize. Order descending and take only the first five rows.'
    ],
    wrong:'AppDependencies contains outgoing calls, such as a query to a database. That would count a different event.',
    rule:'Choose the event and scope first. Filter rows before grouping and rank the aggregate afterwards. With sampled telemetry, account for ItemCount.',
    source:{url:ms+'azure-monitor/reference/tables/apprequests',label:'Workspace AppRequests schema'}
  }
]
export const buildBy=Object.fromEntries(builds.map(x=>[x.id,x]))
