// The last tuple entry, where present, selects a reference from the activity.
// Rebuilds and workshops offer a syntax cue after help and a transfer cue otherwise.
export const assemblyCues={
  jobs:[
    ['In Azure Pipelines, Fares and Tickets can overlap. What belongs on the Package job so it waits for both under the default success condition?',
     'Add dependsOn: [Fares, Tickets] to Package. Leave Fares and Tickets independent, and put the package command under Package’s steps.'],
    ['Two Azure jobs run in parallel. Package depends only on the faster one. What can happen to a slow failing test, and how should you repair the graph?',
     'Package can start before that test fails. List both tests under Package’s dependsOn and retain the default success condition.']
  ],
  workflow:[
    ['A GitHub Actions workflow should start on pushes to main. Package must wait for test. Where do those two rules go?',
     'Put the branch filter under on.push.branches. Inside the package job set needs: test. Keep its runner selection and steps under that job.'],
    ['A GitHub workflow lists test before package but both start together. How do you express the dependency and what happens on test failure by default?',
     'Add needs: test to package. YAML order alone does not impose that dependency. A failed test then prevents package from running under the default success requirement.']
  ],
  rollout:[
    ['An App Service release needs a human checkpoint before switching traffic. In what order should you configure slot settings, deploy, preview and verify?',
     'Set the environment-specific values as slot settings. Deploy to staging, start swap preview, inspect the warmed staging app and complete or cancel based on the result.'],
    ['A team must verify a new build under production settings before the customer cutover. Why choose App Service swap preview over automatic promotion?',
     'Preview gives the team a pause to check the source slot under the target settings. Use a safe probe and complete the swap only after the check passes.']
  ],
  bicep:[
    ['A Bicep file needs the ID of an existing network in a different resource group in the same subscription. Which declaration and scope fit?',
     'Declare the virtual network with existing, give its name and use scope: resourceGroup(networkGroup). Read its ID from the symbolic resource.'],
    ['A Bicep module must read a network managed by another team. What changes if you omit existing, and how do you avoid looking in the wrong resource group?',
     'An ordinary declaration describes a deployment. Reference the network with existing and set the resource group scope explicitly when it differs from the module’s scope.']
  ],
  identity:[
    ['A GitHub deployment uses a prod environment and Azure federation. What must match, what lets the job request a token and what authorizes deployment?',
     'Match the federated credential to the intended identity, including the environment subject. Set id-token: write on the job and give the Azure principal the required scoped role.'],
    ['A GitHub Actions job can request an OIDC token, but the Azure resource update fails after login. Why would contents: write be the wrong fix?',
     'Contents controls GitHub repository access. Check the authenticated Azure principal’s role and scope for the operation. Token request, trust and resource access are separate.']
  ],
  git:[
    ['A tested fix is one independent commit on main. How would you prepare a backport PR for release/8 without merging unrelated changes?',
     'Fetch the current refs, branch from origin/release/8, cherry-pick the selected commit, run release tests and open the PR against release/8.'],
    ['A maintainer cherry-picks a bug fix while still on main. Why does the current branch matter, and what should the target have been?',
     'Cherry-pick applies the selected change to the checked-out line. Start on a working branch from the intended release and test for missing dependencies there.']
  ],
  flow:[
    ['Which records should connect an approved work item to the exact bytes that reached production?',
     'Link the work item to the PR, its merge commit to the tested build, and the build’s versioned artifact and run ID to the environment deployment.'],
    ['A release passed staging but production rebuilt from the latest main. What evidence is now missing, and how should promotion change?',
     'The staging tests cover the original artifact. The rebuild may have changed. Promote that exact tested version and record its run ID in the deployment.']
  ],
  kql:[
    ['One row represents one incoming request. In a workspace, how would you find the five application roles with the most failed requests in 30 minutes?',
     'Start with AppRequests. Filter TimeGenerated and Success == false, summarize count() by AppRoleName, then rank the counts and take the top five.'],
    ['A report of failed incoming requests starts with AppDependencies. Which workspace table and sampling check would make the event count meaningful?',
     'Use AppRequests for incoming operations. When one sample represents multiple requests, account for ItemCount instead of assuming one request per row.']
  ]
}

// A missed case gets a new version of that case. The third cue contrasts both cases.
export const comparisonCues={
  condition:[
    ['An active Azure job must publish JUnit output after a test pass or failure but skip it on cancellation. Which step condition fits?',
     'Use succeededOrFailed(). It includes failed test steps and excludes a cancelled run. The containing job still has to be running.'],
    ['A deployment step must stop after failed tests in an Azure job. Which default condition already does this?',
     'succeeded() is the usual success check. Keep it when adding conditions to prevent a branch match from admitting a failed test run.'],
    ['A job contains tests, a report and a deployment. What difference decides whether to use succeededOrFailed() or succeeded()?',
     'The report may still be useful after a failure, so use succeededOrFailed() when cancellation should exclude it. Keep succeeded() for a deployment that requires passing tests.']
  ],
  capacity:[
    ['A self-hosted Azure pool has idle agents and available parallel capacity. None advertises the required scanner. What is missing?',
     'An eligible agent. Provide the scanner and verify the corresponding capability on an agent in the authorized pool. Additional parallel capacity cannot satisfy that demand.'],
    ['The correct self-hosted Azure agent is idle. Other pools are using all self-hosted parallel jobs. What is limiting the queue?',
     'Self-hosted parallel capacity. Wait for, release or add an appropriate parallel job. Another idle agent would face the same limit.',1],
    ['An eligible Azure Pipelines agent is available. What independent scheduling constraint could still prevent a new job from starting?',
     'The organization also needs an available parallel job for the relevant pool type. Check both the agent’s capabilities and the matching parallel capacity.',1]
  ],
  rollout:[
    ['An App Service candidate is warmed in staging. The owner wants one full cutover with the previous version ready for reversal. What operation fits?',
     'Swap staging into production. The old production version moves to staging and can be swapped back if it remains compatible.'],
    ['An App Service team wants a small share of new visitors to use staging while production continues serving the rest. Which setting fits?',
     'Use percentage traffic routing to the staging slot. It lets the versions coexist. The percentage does not guarantee an exact request count.'],
    ['Both App Service builds are ready. Which audience requirement distinguishes a slot swap from traffic routing?',
     'Use a swap for a single production cutover. Route a percentage to staging when the team must observe a limited audience before full promotion.']
  ],
  infrastructure:[
    ['A platform team owns a storage account. A Bicep module only needs its endpoint. How should the module refer to it?',
     'Declare the account as existing and read the endpoint from that symbolic resource. Specify the actual name and scope.'],
    ['A new resource group has no storage account. The application owns the account lifecycle. Why would existing be insufficient in Bicep?',
     'An existing declaration references a resource already present. The application needs a deployable declaration with the desired configuration.'],
    ['A Bicep file needs a known account name. What other fact decides between existing and a normal resource declaration?',
     'Who owns provisioning. Reference an externally managed resource with existing. Use a normal declaration for resources this deployment must create or manage.']
  ],
  identity:[
    ['An OIDC login to Azure fails. The assertion names a GitHub environment but the trusted subject names a branch. Which part needs correction?',
     'Check the federated credential against the intended subject, issuer and audience. Azure resource roles come into play after successful sign-in.'],
    ['Azure login succeeds for the expected principal, but an update returns AuthorizationFailed and that principal lacks access at the target. What should you change?',
     'Review Azure RBAC and grant the necessary operation to the principal at the correct scope. Increasing GitHub repository permissions cannot fix Azure authorization.',1],
    ['A GitHub deployment fails. What evidence directs you to Azure role assignments instead of the federated credential?',
     'Successful sign-in as the intended principal followed by denial of the target operation. Check the required action and its scope in Azure RBAC.',1]
  ],
  git:[
    ['An ordinary commit already shipped on a shared release branch. Which Git operation can undo its effect while preserving later history?',
     'On a working branch from the release, use git revert with that commit. Review and test the new inverse change before merging.'],
    ['A release lacks a single reviewed fix on main and cannot take the other main changes. Which Git operation fits?',
     'Create a branch from the release and cherry-pick the isolated fix. Resolve any conflicts and run tests on that target line.',1],
    ['Which question separates git revert from git cherry-pick for an ordinary change on a shared release line?',
     'Does the target already contain a change you want to undo? Revert creates an inverse change. Cherry-pick replays a selected change onto the current line.']
  ],
  metrics:[
    ['An Azure Boards item was created Monday at 09:00, started Thursday and finished Friday at 09:00. How long did the requester wait?',
     'Four elapsed days of lead time. Start at creation and stop at completion, including the time before active work began.'],
    ['A bug was created Monday, first entered In Progress Thursday at 09:00 and completed Friday at 15:00. What is its Azure Boards cycle time?',
     '30 elapsed hours. Measure from Thursday at 09:00, when active work began, through completion on Friday afternoon.'],
    ['In Azure Boards an item waited two days before work began and then took three days to finish. Which two durations belong on the charts?',
     'Lead time is five days from creation to completion. Cycle time is three days from active work to completion.']
  ],
  signal:[
    ['A booking API calls a remote tax service. Which workspace table and field show the API’s recorded duration for that outgoing call?',
     'Use AppDependencies. Filter to the booking API and tax service target, then inspect DurationMs.'],
    ['You need the end-to-end duration recorded by the booking API for incoming customer operations. Which workspace data should you use?',
     'Use AppRequests for the booking API and inspect DurationMs. The request duration can include time spent waiting on several dependencies.',1],
    ['A single call leaves service A and reaches service B. With both services instrumented, where could each record that call in the workspace?',
     'A sees an outgoing dependency in AppDependencies. B sees an incoming request in AppRequests. Choose the table from the perspective being measured.']
  ]
}

export const writingCues={
  pool:[
    ['A private agent must advertise NetworkZone equal to finance and the presence of ReceiptTools. How do you express both under pool.demands?',
     'Use two demand strings, “NetworkZone -equals finance” and “ReceiptTools”. An equality check needs a value. A bare name checks for presence.',1],
    ['One private agent is in NetworkZone finance but lacks ReceiptTools. A second has the tool in another zone. Can a job demanding both start?',
     'No. The same eligible agent must satisfy every demand. Add the tool to a permitted worker or provision another worker with both capabilities.',1]
  ],
  'gh-join':[
    ['A GitHub Actions job waits for build and scan on a private Linux runner. Which job keys describe the predecessors and the runner?',
     'Use needs: [build, scan] for successful predecessors. Set runs-on to the required runner labels, including self-hosted and linux.'],
    ['A GitHub job needs build and scan. Both passed, but no available runner has all four runs-on labels. Can two runners combine labels to satisfy it?',
     'No. A single runner must match all the required labels. The completed dependencies only establish that the job is eligible to wait for a runner.',1]
  ],
  template:[
    ['Inside an Azure steps list, how do you call templates/check.yml and pass a parameter named suite?',
     'Use “- template: templates/check.yml” as a step and put parameters on that same list item. Give suite its value in the parameters mapping.'],
    ['An Azure steps template declares a Boolean gate, number attempts and string suite. Which literal YAML values could you pass to enable it for two receipt runs?',
     'Pass gate as true, attempts as 2 and suite as receipts. Keep Boolean and numeric values in their declared types within the template’s parameters.',1]
  ],
  'gh-call':[
    ['A local GitHub reusable workflow lives at .github/workflows/check.yml. How does another workflow call it at the same commit and provide inputs?',
     'Put uses: ./.github/workflows/check.yml directly on a caller job. Provide the inputs under with on that job.'],
    ['A GitHub workflow calls a reusable workflow from inside steps and passes a numeric input with a text value. What should the author change?',
     'Move the workflow call to a job-level uses entry. Supply its inputs under with and pass a number for the declared numeric input.']
  ],
  groups:[
    ['How can an Azure variables block load RailShared and then define a local text variable called region?',
     'Use a list. Add “- group: RailShared”, then “- name: region” with its value in that same item. Both are entries under variables.'],
    ['A local region variable follows two Azure Library group references. What syntax stops later reassignment of that local variable?',
     'On the named variable entry, set readonly: true alongside name and value. The preceding group references remain separate list items.',1]
  ],
  upstream:[
    ['A release must ignore direct pushes and respond to completion of Tickets-CI. Where do the two Azure trigger settings go?',
     'Use trigger: none at the top level. Under resources.pipelines, name Tickets-CI as the source of a pipeline resource and configure its own completion trigger.',1],
    ['An Azure release follows upstream hotfix branches but must exclude hotfix/demo. Which trigger owns that filter when push CI is disabled?',
     'Set the include and exclude lists on the pipeline resource trigger. Include refs/heads/hotfix/* and exclude refs/heads/hotfix/demo.',2]
  ],
  download:[
    ['A normal Azure job needs audit from the current run and service from a resource aliased bookingBuild. Which download selectors fit?',
     'Use download: current with artifact: audit. Use download: bookingBuild with artifact: service. Each step names the run source before selecting its artifact.'],
    ['A pipeline resource called bookingBuild publishes service and logs. How do you fetch only Linux ZIPs from service using the Azure download step?',
     'Set download to bookingBuild, artifact to service and patterns to linux/**/*.zip. This confines the selection to that artifact from the resource’s run.']
  ],
  environment:[
    ['An Azure deployment job should use the existing protected fares-prod environment. Where do the target and one-time deployment steps go?',
     'Set environment: fares-prod on the deployment job. Put the steps under strategy.runOnce.deploy. The stage must satisfy the environment’s checks.',0],
    ['An Azure deployment job already names the protected environment. The deploy hook needs no automatic downloads. What should its first step be?',
     'Use download: none at the start of the deploy hook’s steps. Keep the environment reference and its owner-managed checks in place.',2]
  ],
  rolling:[
    ['A VM fleet changes size. The team wants a rolling deployment with at most a quarter of the fleet in a batch. Which strategy setting fits?',
     'Under strategy.rolling set maxParallel: 25%. A percentage scales with the fleet, while a fixed count gives the same cap across different sizes.'],
    ['A rolling VM release updates a batch and must check it after traffic is routed. Which lifecycle hooks should hold those scripts?',
     'Put the update in deploy and the check in postRouteTraffic. The batch limit controls concurrency while the probe checks the result.',1]
  ],
  'gh-token':[
    ['A GitHub deployment job must check out source, read a private GitHub package and request an Azure OIDC token. Which job permissions express those operations?',
     'Set contents: read, packages: read and id-token: write. Confirm the package grants access and the Azure identity has the required scope.'],
    ['A GitHub job has id-token: write. Why can it still fail to update an Azure resource after requesting an OIDC token?',
     'That permission allows the token request. Azure must trust the intended identity, and the authenticated principal needs authorization for the target operation.',1]
  ]
}
