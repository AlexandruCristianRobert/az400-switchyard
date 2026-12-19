import { azureDevOps, choice, github, learn } from './fields.mjs'

// Keep each explanation beside its option so the two remain paired during editing.
function field(label, correct, ...choices) {
  return {
    label, correct,
    options: choices.map(item => item.label),
    feedback: choices.map(item => item.feedback)
  }
}

export const bridgePipelines = [
  {
    id: '3.1-01',
    title: 'Restore the first public dependency',
    example: 'A GitHub Actions job can read a private npm package from GitHub Packages when the package grants access to the workflow repository and the token has packages read permission. For Azure Artifacts, reading an already saved package needs Feed Reader. Saving a new version from an upstream requires at least Collaborator.',
    task: 'Choose one private package source for the fare calculator and the least access its first automated restore needs.',
    exhibit: `Runner       Azure Pipelines in project Fares
Job identity Fares Build Service (Switchyard)
Internal     fare_rules-4.1-py3-none-any.whl
External     a Python dependency available only on PyPI
Policy       One index URL. Save the first upstream copy.
Feed setup   No access inherited by the job.`,
    fields: [
      field('Which private package source fits?', 1,
        choice('GitHub Packages with npm', 'The npm registry serves npm packages. The calculator installs Python wheels.'),
        choice('Azure Artifacts with a PyPI upstream', 'The feed serves private Python packages and can save the public dependency on the first install.'),
        choice('Azure Artifacts without upstreams', 'The new public dependency would be absent from the single allowed index.')),
      field('Which principal and minimum role?', 0,
        choice('Fares Build Service as Collaborator', 'The job identity can both restore the wheel and save a previously unseen upstream version.'),
        choice('Fares Build Service as Feed Reader', 'Reader can download a version that is already present. The first upstream save needs more access.'),
        choice('Release manager as Collaborator', 'The job authenticates as its build identity. The manager’s personal grants do not follow the job.'))
    ],
    rule: 'Match the registry to the package format and grant the installing identity enough access for the first upstream fetch.',
    source: azureDevOps('Upstream sources and saved packages', 'artifacts/concepts/upstream-sources')
  },
  {
    id: '3.1-04',
    title: 'Reset the monthly release number',
    example: 'Calendar Versioning can combine a date with a team-defined counter. In YYYY.0M.MICRO, 2025.08.2 means August 2025 with counter 2. It is the third build for a team counting from zero. September would start at 2025.09.0.',
    task: 'Assign all three booking site tags using this team’s convention.',
    exhibit: `Format       YYYY.0M.MICRO
Year         Four digits
Month        Two digits
Counter      Starts at 0 each month, increments per release
Release A    2026-12-03
Release B    2026-12-18
Release C    2027-01-02`,
    fields: [
      field('Which tags belong to A and B in order?', 2,
        choice('2026.12.1 and 2026.12.2', 'That sequence starts at one. This team uses zero for the first release.'),
        choice('2026.12.3 and 2026.12.18', 'The last component counts releases. The day of the month does not enter this format.'),
        choice('2026.12.0 and 2026.12.1', 'December stays fixed while the counter advances from zero to one.')),
      field('Which tag belongs to C?', 1,
        choice('2027.01.2', 'The year and month are correct. Carrying the December counter into January breaks the reset rule.'),
        choice('2027.01.0', 'The year advances, January uses 01 and the monthly counter restarts.'),
        choice('2027.1.0', 'The counter reset is right. The 0M token requires two digits for January.'))
    ],
    rule: 'Read the stated calendar format and reset policy before incrementing a release counter.',
    source: { label: 'Calendar Versioning conventions', url: 'https://calver.org/' }
  },
  {
    id: '3.2-01',
    title: 'Find the first healthy sample',
    example: 'A Classic release polls its gates together. If error rate passes at noon and latency first passes at 12:05, rollout can proceed at 12:05 only if error rate still passes. A YAML environment owner can separately require a human review before the consuming stage starts.',
    task: 'Read the Classic gate history for the ticket API. Then decide how to preserve the release manager’s sign-off in a YAML successor.',
    exhibit: `Classic pre-deployment gates · timeout 10:30
Sample     Open blockers = 0    Scan passed
10:05      yes                  no
10:10      no                   yes
10:15      yes                  yes

YAML target    All deployments must consume booking-prod.
Access         Pipeline authors have no bypass rights.
Policy         Pipeline authors cannot remove human review.`,
    fields: [
      field('When do the Classic gates first allow release?', 0,
        choice('10:15', 'Both requirements pass in that sample and it arrives before the timeout.'),
        choice('10:05', 'The blocker query passes, but the scan still blocks this sample.'),
        choice('10:10', 'The scan passes here. The earlier blocker result cannot be carried forward.')),
      field('Where should the YAML successor enforce sign-off?', 2,
        choice('A condition on the deployment job', 'A condition can test a value. The pipeline author can edit it and it does not collect an independent approval.'),
        choice('A manual validation task in the YAML', 'An editable manual task can pause a run, but an author can remove that task in a later change.'),
        choice('An approval on the booking-prod environment', 'The resource owner controls the check outside the YAML and the stage waits for it.'))
    ],
    rule: 'Classic gates must pass in one sampling interval, while a protected resource can require an independent approval before a YAML stage.',
    source: azureDevOps('How Classic release gates are evaluated', 'pipelines/release/approvals/gates')
  },
  {
    id: '3.2-04',
    title: 'Balance uneven test batches',
    example: 'Two agents with two tests apiece can finish far apart. With durations of 9, 8, 2 and 1 minutes, grouping the long tests yields a 17-minute wait. Pairing 9 with 1 and 8 with 2 gives two 10-minute batches. VSTest uses past runtimes to approximate that balance.',
    task: 'Choose the VSTest distribution mode and identify the best estimated split. Ignore setup time. The runner need only approximate this split.',
    exhibit: `Task             VSTest@3
Parallel jobs    2
Ready agents     2 Windows agents with the test platform
Tests            Independent, one assembly
Last run         Print 11 min    Refund 7 min
                 Seat  5 min    Quote  1 min`,
    fields: [
      field('Which distributionBatchType uses the timing history?', 1,
        choice('basedOnTestCases', 'This mode groups by test count. Two tests per agent can still leave one agent idle for most of the run.'),
        choice('basedOnExecutionTime', 'Past runtimes guide the split, so several short tests can balance a slow one.'),
        choice('basedOnAssembly', 'Keeping this single assembly together would leave the second agent without an assembly.')),
      field('Which two batches finish soonest?', 1,
        choice('11 + 7 min and 5 + 1 min', 'The slow batch lasts 18 minutes. The second agent finishes after only 6.'),
        choice('11 + 1 min and 7 + 5 min', 'Each agent runs for 12 minutes, half the 24 minutes of work. No two-agent split can finish earlier.'),
        choice('11 + 5 min and 7 + 1 min', 'The two batches take 16 and 8 minutes. The faster agent waits for the slower one.'))
    ],
    rule: 'When independent tests have unequal durations, balance estimated work per agent using execution history.',
    source: azureDevOps('Distribute VSTest by previous running times', 'pipelines/test/parallel-testing-vstest')
  },
  {
    id: '3.3-01',
    title: 'Choose a release platform',
    example: 'A repository on GitHub can still ship through Azure Pipelines. One team made that choice because its only approved agent pool and its release approvals already lived in Azure DevOps. Check the source, network route and owner of the release decision together.',
    task: 'Choose an existing deployment path for each private application. No repository mirrors, new connections or new private networks are allowed.',
    exhibit: `Seat map     GitHub Enterprise Cloud repository
             Reviewer rule on GitHub environment seat-prod
             Only the repo’s self-hosted runner reaches the site

Fares        Azure Repos repository
             Approval on Azure DevOps environment fare-prod
             Only Azure agent pool PrivatePool reaches the API`,
    fields: [
      field('Which path reaches the seat map and honors its reviewer?', 2,
        choice('Actions, hosted runner, GitHub environment', 'The approval is in the right place. This hosted runner has no route to the private seat map.'),
        choice('Azure Pipelines, PrivatePool, Azure environment', 'The pool reaches the fare API alone and the GitHub reviewer rule would be outside this path.'),
        choice('Actions, self-hosted runner, GitHub environment', 'The registered runner reaches the private target and its deployment job requests the existing GitHub review.')),
      field('Which path fits the fares API?', 0,
        choice('Azure Pipelines, PrivatePool, fare-prod environment', 'The pipeline can use Azure Repos, reach the API from PrivatePool and wait for the environment approval.'),
        choice('Actions, self-hosted runner, fare-prod environment', 'The available Actions runner reaches the seat map alone. The approval is configured in Azure DevOps.'),
        choice('Azure Pipelines, hosted agent, fare-prod environment', 'The source and approval fit, but the available hosted agent cannot reach the API.'))
    ],
    rule: 'Choose a platform that can read the source, reach the target and enforce the required review.',
    source: github('Compare Azure Pipelines and GitHub Actions', 'actions/tutorials/migrate-to-github-actions/manual-migrations/migrate-from-azure-pipelines')
  },
  {
    id: '3.3-03',
    title: 'Restore a missing pull request check',
    example: 'An Azure pipeline connected through the Azure Pipelines GitHub App validates a pull request against its target branch. A change from fix/tax into stable needs stable in its PR filter. The app reports the merged result as a GitHub check, which a branch rule can require.',
    task: 'Restore validation for one new repository. Keep access limited to that repository and require a passing result before merge.',
    exhibit: `Installed app    Azure Pipelines
Allowed repos    receipts
New repository   seat-map
Create pipeline  seat-map missing from repository list
Planned check    SeatCheck

PR 57            feature/layout → main
Current filter   pr: [feature/layout]`,
    fields: [
      field('Which change makes the new repository available?', 0,
        choice('Grant the installed GitHub App access to seat-map', 'An administrator can add this repository to the app’s selected repositories. The pipeline then uses the app identity.'),
        choice('Grant the developer more Azure project permissions', 'Project access cannot extend a GitHub App installation to another repository.'),
        choice('Give the GitHub App access to every repository', 'That would include seat-map, but would also expose unrelated repositories to the app.')),
      field('Which validation and merge rule belong together?', 1,
        choice('Filter PRs on feature/layout and require SeatCheck', 'The filter evaluates the target. Here feature/layout is the source, so the required check could remain pending.'),
        choice('Filter PRs on main and require SeatCheck on main', 'The validation runs on the proposed merge. After it reports, require its GitHub check on the protected target.'),
        choice('Trigger on pushes to main and require SeatCheck', 'A main push runs after merge. The pull request needs its own validation result beforehand.'))
    ],
    rule: 'Authorize the GitHub repository, match the PR target and require the reported pipeline check on that target.',
    source: azureDevOps('GitHub App access, PR validation and status checks', 'pipelines/repos/github')
  },
  {
    id: '3.3-04',
    title: 'Rebuild a private test worker',
    example: 'A hosted agent builds a public web bundle. A scale set worker tests it inside a private network. The image includes the test runtime, while the Azure Pipelines extension installs the agent. Reimaging between jobs also clears changes outside the source directory.',
    task: 'Design the repeatable private half of the baggage allowance tests. Keep the ordinary build on its hosted agent.',
    exhibit: `Build job       Hosted agent produces a package
Private job     Azure VM scale set agent pool
Required tool   SDK 8, pinned in a versioned image
Target          Internal quote service with private DNS
Agent access    Must fetch jobs, extensions and artifacts
Cleanup         No machine-level changes may survive a job`,
    fields: [
      field('What should the scale set image provide?', 1,
        choice('SDK 8 plus a registered Azure Pipelines agent', 'A captured registration can duplicate worker state. The scale set provisions its own agent.'),
        choice('SDK 8 and prerequisites, agent installed by extension', 'Each worker starts with the same tools and receives its own agent registration during provisioning.'),
        choice('An empty image, latest SDK installed at job start', 'An unpinned download can change the runtime between two tests of the same package.')),
      field('Which network and cleanup plan fits?', 2,
        choice('Private DNS, no outbound access, reimage after jobs', 'The worker still needs approved outbound routes to Azure DevOps and its required downloads.'),
        choice('Private route, outbound access, clean the repository', 'A clean checkout leaves changes elsewhere on the machine. The next job needs a fresh machine state.'),
        choice('Private route and DNS, approved outbound, reimage each job', 'The worker can reach the target and control services. Pool teardown after each use restores a clean image.'))
    ],
    rule: 'Put repeatable tools in the image, provide both network paths and reset the machine when jobs require isolation.',
    source: azureDevOps('Custom scale set images and agent pool cleanup', 'pipelines/agents/scale-set-agents')
  },
  {
    id: '3.4-07',
    title: 'Share one protected variable group',
    example: 'Two invoice pipelines can reference one Library group named billing under variables with a group entry. The reference loads shared names. Pipeline permissions on the group control which YAML pipelines may consume its secret values. An unrelated pipeline needs no grant.',
    task: 'Complete the variables list in both partner pipelines. Restrict access to the shared secret while keeping a single source for the settings.',
    exhibit: `Library group   partner-sync
Settings        partnerUrl, partnerToken (secret)
Consumers       Export and Retry
Other pipeline  Preview must have no access to the secret

variables:
  - name: pageSize
    value: 100
  # Add one list item here`,
    fields: [
      field('Which list item imports the Library group?', 2,
        choice('- name: partner-sync', 'A name entry defines an ordinary variable. It does not import the Library group.'),
        choice('- template: partner-sync.yml', 'This would include a file. The settings exist in the Library and no such file is supplied.'),
        choice('- group: partner-sync', 'A group entry can share the variables list with the existing named variable. Both consumers use the same group.')),
      field('Which Pipeline permissions setting protects the secret?', 2,
        choice('Open access for all project pipelines', 'Open access would allow Preview to request the same protected values.'),
        choice('Authorize Export and rely on Retry using its repo', 'Authorization applies per pipeline. A shared repository does not authorize the second pipeline.'),
        choice('Authorize Export and Retry only', 'Add both named pipelines under the group’s Pipeline permissions and leave open access disabled.'))
    ],
    rule: 'Reference a Library group in each YAML consumer and authorize only the pipelines that need its protected values.',
    source: azureDevOps('Use and authorize variable groups', 'pipelines/library/variable-groups')
  },
  {
    id: '3.4-08',
    title: 'Extract a reusable Classic sequence',
    example: 'Classic task groups can wrap repeated tasks and expose user-defined variables as inputs. Two pipelines that upload and verify receipts can share those tasks, with $(BucketName) as an input. A YAML pipeline can reuse the same idea through a parameterized steps template.',
    task: 'Group just the repeated part of two Classic releases. Decide how to share the same logic when a third pipeline uses YAML.',
    exhibit: `Task   Classic release A             Classic release B
1      Generate offer banners         Build partner links
2      Deploy web.zip to $(SiteName)  Deploy web.zip to $(SiteName)
3      Probe $(SiteName)/health       Probe $(SiteName)/health
4      Announce to sales              Notify partners

SiteName varies per release. The package and path are fixed.`,
    fields: [
      field('Which tasks and configurable input belong together?', 0,
        choice('Tasks 2 and 3 with SiteName as an input', 'These tasks repeat in the same order and the site variable is the only changing input.'),
        choice('Tasks 1 through 3 with SiteName as an input', 'The first task differs across releases. Grouping it would couple unrelated preparation work.'),
        choice('Tasks 2 and 3 with web.zip as the only input', 'The file name is fixed. Each release needs to supply a different site name.')),
      field('Which component should the YAML pipeline reuse?', 0,
        choice('A steps template with a SiteName parameter', 'The template supplies the ordered steps and lets each caller provide its target site.'),
        choice('The Classic task group ID as a YAML task', 'Classic task groups belong to Classic definitions. Recreate this sequence in a YAML template.'),
        choice('A variable group containing SiteName', 'A variable group can supply values. It cannot supply the deployment and probe steps.'))
    ],
    rule: 'Group the repeated Classic tasks, expose only varying inputs and use a parameterized template for reusable YAML steps.',
    source: azureDevOps('Classic task groups and extracted parameters', 'pipelines/library/task-groups')
  },
  {
    id: '3.5-06',
    title: 'Patch two supported booking lines',
    example: 'A team fixes a receipt defect on main, then cherry-picks that reviewed fix onto the active release baseline. It retests the release candidate, gives its owner the last decision and retains the previous artifact for recovery. Each other affected supported line needs its own tested port.',
    task: 'Prepare an urgent duplicate-discount fix. Select a production candidate and a rollout plan that also protects customers on the older supported version.',
    exhibit: `Production     5.2.3 at P23, also the tip of release/5.2
Main           Reviewed fix C77 plus an unreleased redesign
Other lines    5.1 affected and supported, 5.0 retired
Release owner  Tess
Policy         Test the release candidate’s discounts first
               Smoke test after rollout, restore P23 on failure`,
    fields: [
      field('Which change should produce the candidate?', 2,
        choice('Build main after merging the reviewed fix', 'The resulting package would include the unrelated redesign. The approved fix is only one part of main.'),
        choice('Rebuild release/5.2 at P23 unchanged', 'This recreates the recovery artifact. P23 still contains the discount defect.'),
        choice('Cherry-pick C77 onto release/5.2 at P23', 'This preserves the deployed baseline and adds the reviewed change for release-specific testing.')),
      field('Which approval, recovery and follow-up plan fits?', 1,
        choice('Tess after main tests, restore P23, port to 5.1', 'A green main build does not verify the port on the production baseline. Test the actual release candidate.'),
        choice('Tess after release tests, restore P23, port to 5.1', 'Tess approves the tested candidate. A failed smoke test restores P23. The 5.1 port needs its own checks.'),
        choice('Tess after release tests, restore P23, patch 5.0 only', 'The supported 5.1 line would keep the defect while work goes to a retired version.'))
    ],
    rule: 'Isolate the fix on the production baseline, test each affected supported line and keep a named owner and recovery artifact.',
    source: learn('Hotfixes from a current release branch', 'devops/operate/how-microsoft-operates-devops')
  },
  {
    id: '3.6-02',
    title: 'Pin the tested worker image',
    example: 'KubernetesManifest@1 reads deployment files from manifests. Its containers input can substitute a matching image using a tag or digest. For a fare API that passed tests at a specific digest, the registry path plus @ and that digest identifies the tested build even after a tag moves.',
    task: 'Complete the two inputs for a preview receipt worker. Update only its Deployment and use exactly the image that passed tests.',
    exhibit: `# Files relative to the job workspace
# preview/worker.yml   Deployment using alpine.azurecr.io/receipts
# preview/service.yml  Service selecting receipt pods
# public/worker.yml    Deployment for public traffic
# $(imageDigest) includes sha256 and the full digest.
# The cluster already has registry pull access.
- task: KubernetesManifest@1
  inputs:
    action: deploy
    kubernetesServiceConnection: preview-cluster
    namespace: receipts
    # Add manifests and containers here.`,
    fields: [
      field('Which file belongs in manifests?', 0,
        choice('preview/worker.yml', 'The preview Deployment holds the pod template whose image needs updating.'),
        choice('preview/service.yml', 'The Service selects pods and exposes ports. It does not own their container image.'),
        choice('public/worker.yml', 'That file describes the public workload configuration. Use the preview definition even on a preview cluster.')),
      field('Which value belongs in containers?', 2,
        choice('alpine.azurecr.io/receipts:latest', 'A mutable tag could have moved after testing. The evidence records a specific digest.'),
        choice('alpine.azurecr.io/receipts:$(imageDigest)', 'A colon introduces a tag. The full digest includes its algorithm and needs the digest separator.'),
        choice('alpine.azurecr.io/receipts@$(imageDigest)', 'The registry and repository match the manifest, and @ binds the exact digest from the tested build.'))
    ],
    rule: 'Choose the manifest for the intended workload and match its registry and repository to a tested image digest.',
    source: learn('KubernetesManifest image substitution', 'azure/devops/pipelines/tasks/reference/kubernetes-manifest-v1?view=azure-pipelines')
  },
  {
    id: '3.6-03',
    title: 'Probe the candidate slot',
    example: 'An App Service deployment can download a named artifact, select its ZIP and publish it to a staging slot. A post-deployment script should check the version on that slot before a swap. A healthy response from production can come from the old build.',
    task: 'Deploy the tested booking site to its existing candidate slot. Pick the package and the condition the verification script must enforce before any swap.',
    exhibit: `# Downloaded in $(Pipeline.Workspace)
# web/book.zip       Tested website 2.8
# web/tools.zip      Maintenance utilities
# Production         Website 2.7
# Each slot exposes its own /health with a version field.
- task: AzureWebApp@1
  inputs:
    azureSubscription: booking-deploy
    appType: webAppLinux
    appName: alpine-booking
    resourceGroupName: booking-apps
    deployToSlotOrASE: true
    # Add slotName and package here.`,
    fields: [
      field('Which slotName and package identify the candidate?', 1,
        choice('production · $(Pipeline.Workspace)/web/book.zip', 'This sends the right package directly to the live slot, before the planned candidate verification.'),
        choice('candidate · $(Pipeline.Workspace)/web/book.zip', 'The path selects the tested site from the download and the named slot keeps it separate from production.'),
        choice('candidate · $(Pipeline.Workspace)/web/*.zip', 'Two ZIP files match this pattern. The task needs one unambiguous website package.')),
      field('What should the script require from GET /health?', 0,
        choice('candidate returns 200 with version 2.8', 'The endpoint and build identity both match the intended deployment. Fail the check if either differs.'),
        choice('production returns 200 with version 2.7', 'That confirms the old site still works. It gives no evidence about the package just deployed.'),
        choice('candidate returns 200 with any version', 'A stale deployment could still answer successfully. Verify the version as well as the response code.'))
    ],
    rule: 'Bind the exact downloaded package to the staging slot and check that slot’s build identity before swapping.',
    source: learn('AzureWebApp package and slot inputs', 'azure/devops/pipelines/tasks/reference/azure-web-app-v1?view=azure-pipelines')
  },
  {
    id: '3.6-04',
    title: 'Stop a release on schema failure',
    example: 'A database project produces a DACPAC containing the intended schema. A Publish action applies it to the selected database. When an old app can tolerate a new column, deploy and verify that additive change first. Hold the dependent app if the database update fails.',
    task: 'Identify the exact database change and choose what happens to the new app after a nonzero deployment result.',
    exhibit: `# v5 serves preview and tolerates a nullable Coach column.
# v6 requires Coach. The current schema lacks it.
- task: SqlAzureDacpacDeployment@1
  inputs:
    azureSubscription: booking-pre
    AuthenticationType: servicePrincipal
    ServerName: alpine-sql.database.windows.net
    DatabaseName: Booking_Preview
    deployType: DacpacTask
    DeploymentAction: Publish
    DacpacFile: $(Pipeline.Workspace)/schema/Booking.dacpac`,
    fields: [
      field('Which artifact and database does this task use?', 0,
        choice('Booking.dacpac → Booking_Preview', 'The DacpacFile input identifies the downloaded schema package. DatabaseName selects the database on alpine-sql.'),
        choice('Booking.dacpac → booking-pre', 'The azureSubscription value names the service connection. The target database is a separate task input.'),
        choice('Booking_Preview → Booking.dacpac', 'This direction describes extracting a schema from a database. The selected action publishes the existing package.')),
      field('What should the release do on a publish error?', 1,
        choice('Continue to v6 and retry the database later', 'The new application depends on Coach. An unsuccessful publish leaves that prerequisite unverified.'),
        choice('Stop v6 and inspect the schema before retrying', 'Keep v6 out of service. Check the actual database state and v5 health before repairing or retrying the change.'),
        choice('Reinstall v5 and mark the schema step successful', 'An application redeployment cannot prove that the database reached the intended schema. Preserve the failure.'))
    ],
    rule: 'Target the intended database with the tested schema package and require a verified migration before deploying dependent code.',
    source: learn('Azure SQL Database deployment task', 'azure/devops/pipelines/tasks/reference/sql-azure-dacpac-deployment-v1?view=azure-pipelines')
  },
  {
    id: '3.7-04',
    title: 'Move a DSC baseline to a machine assignment',
    example: 'As of December 2026, Azure Automation State Configuration is scheduled to retire on 30 September 2027. For an Azure VM, a team can rebuild a Desired State Configuration (DSC) baseline as a tested Azure Machine Configuration package and assign it to the VM through Azure Policy. Publishing the package alone leaves the VM unchanged.',
    task: 'Move a partner office’s receipt server to the new service. Identify the content to prepare and the machine transition to plan after testing.',
    exhibit: `Device             Windows server outside Azure
Current control    Azure Automation State Configuration
Source archive     Receipt.ps1 and its DSC resource module
Automation record  Compiled node configuration
Azure Arc          Server has not been onboarded
Target             Policy-managed configuration and reports`,
    fields: [
      field('How should the team prepare the configuration?', 2,
        choice('Export the compiled MOF from the Automation record', 'Azure Automation can export configuration scripts. Its compiled node configurations cannot be exported that way.'),
        choice('Upload Receipt.ps1 as a policy assignment', 'A policy assignment needs a deployable configuration. A source script alone omits the compiled content and dependencies.'),
        choice('Compile the script with its module and test the package', 'Check module compatibility, compile locally and build the package. Test and publish it where the machine can retrieve it.')),
      field('How should the tested content reach this server?', 0,
        choice('Onboard to Arc, then move to a policy assignment', 'Arc creates the Azure resource. Retire the old node registration, apply the new assignment and verify the reports.'),
        choice('Keep the Automation registration as the policy target', 'The existing Automation record is separate from the machine resource that Azure Policy needs.'),
        choice('Publish the package and wait for the old node to pull it', 'The old pull relationship does not assign a Machine Configuration package to the server.'))
    ],
    rule: 'Migrate and test DSC content separately from onboarding each machine and replacing its old management assignment.',
    source: learn('Plan a migration to Azure Machine Configuration', 'azure/governance/machine-configuration/migrate-from-azure-automation')
  },
  {
    id: '3.7-05',
    title: 'Trace an existing self-service environment',
    example: 'As of December 2026, Azure Deployment Environments is scheduled to retire on 22 February 2027. Inventory existing workflows before migration. A catalog supplies a definition such as a web sandbox. Its project environment type, such as Team A’s Dev, selects the subscription and deployment identity.',
    task: 'Reconstruct an existing QA deployment for the Seats team. Record what the replacement workflow must reproduce before the service retires.',
    exhibit: `Dev center       Alpine
Catalog          booking-blueprints
Definitions      checkout-lab (site + database), site-only
Request          Site and database for Seats QA

Project   Enabled type   Subscription   Deployment identity
Seats     Dev            sub-seat-dev   mi-seat-dev
Seats     QA             sub-seat-qa    mi-seat-qa
Maps      QA             sub-map-qa     mi-map-qa`,
    fields: [
      field('Which catalog definition, project and type fit?', 1,
        choice('site-only · Seats · QA', 'The project and environment type fit. This definition omits the requested database.'),
        choice('checkout-lab · Seats · QA', 'The definition supplies both resources. The Seats project enables the QA environment type for this team.'),
        choice('checkout-lab · Maps · QA', 'The template is shared, but another team’s project has its own identity and subscription.')),
      field('Which subscription and identity performed the deployment?', 2,
        choice('sub-seat-dev · mi-seat-dev', 'That pair belongs to Dev in the correct project. QA has its own settings.'),
        choice('sub-map-qa · mi-map-qa', 'The environment type name alone is ambiguous. This QA row belongs to Maps.'),
        choice('sub-seat-qa · mi-seat-qa', 'The Seats QA row supplies both values. Preserve the target scope and equivalent permissions when replacing this workflow.'))
    ],
    rule: 'Trace the definition, project and enabled environment type to recover the deployment identity and target subscription.',
    source: learn('Azure Deployment Environments retirement and inventory', 'azure/deployment-environments/deployment-environments-retirement-guide')
  },
  {
    id: '3.8-05',
    title: 'Predict feed cleanup',
    example: 'Azure Artifacts retention considers both the version limit and recent downloads. When a package exceeds its limit, an older version fetched yesterday survives a seven-day download window. A version promoted to a view stays exempt from automatic retention even after that window closes.',
    task: 'Review three old versions of the booking dependency. Identify the cleanup candidate and preserve the approved rollback version without scheduling extra downloads.',
    exhibit: `Feed policy         Maximum 3 versions per package
Download window     14 days
Package             booking-sdk, 9 published versions
All rows below are outside the newest 3 versions.

Version   Last downloaded    Promoted view
3.6       42 days ago        @Release
3.5        4 days ago        none
3.4       39 days ago        none

Rollback requirement    Preserve 3.5 after this review.`,
    fields: [
      field('Which listed version is eligible for cleanup now?', 0,
        choice('3.4', 'It is outside the version limit, has no recent download and has no view promotion. Cleanup can move it to the recycle bin.'),
        choice('3.5', 'It was downloaded four days ago, inside the 14-day window. That protection expires with time.'),
        choice('3.6', 'This version is promoted to @Release, so automatic retention excludes it despite its age.')),
      field('Which action preserves 3.5 under this retention policy?', 0,
        choice('Promote 3.5 to @Release', 'An approved view promotion exempts this version from automatic retention without periodic reads.'),
        choice('Pin 3.5 in the application lockfile', 'A lockfile records what the application needs. The feed does not treat the file itself as a retention exemption.'),
        choice('Download 3.5 once during this review', 'A fresh download starts another temporary window. It does not preserve the version indefinitely.'))
    ],
    rule: 'A recent download delays cleanup while a view promotion exempts that version from automatic retention.',
    source: azureDevOps('Package retention and feed views', 'artifacts/how-to/delete-and-recover-packages')
  },
  {
    id: '3.8-06',
    title: 'Switch publishers without a duplicate release',
    example: 'A Classic build export can start a YAML migration. Rebuild the Classic release from its tasks, then verify triggers and resource permissions. One team compared release artifacts with publishing turned off in YAML. It stopped the old publisher before enabling the new one.',
    task: 'Move the partner pass package to YAML. Preserve the rollout controls and guarantee that only one workflow can publish a given version.',
    exhibit: `Classic build      CI on main, package partner-pass
Classic release    New artifact starts the release
Shared steps       Classic task group VerifyAndShip
Classic identity   LegacyPass can publish
YAML connection    PartnerProd, restricted, no publish role yet
Sign-off           Production owner before publishing
YAML draft         Manual validation only
Cutover rule       Hold merges and manual releases`,
    fields: [
      field('Which mapping preserves reuse, access and owner review?', 1,
        choice('Task group ID, copy credentials, manual script pause', 'A Classic group ID cannot supply YAML steps. Keep credentials on a protected service connection and review under owner control.'),
        choice('Steps template, authorize PartnerProd, environment approval', 'Recreate the group in a template, authorize the pipeline for the connection and make the publishing deployment consume the protected environment.'),
        choice('Steps template, reuse the connection name, branch filter', 'Naming the restricted connection does not authorize the new pipeline. A branch filter also cannot collect owner approval.')),
      field('Which cutover sequence leaves one publisher?', 2,
        choice('Enable both triggers until a live publication matches', 'Both paths can publish the same version before the comparison is complete. Compare outputs with side effects disabled.'),
        choice('Disable Classic build CI only and enable YAML immediately', 'An active Classic release or a queued artifact can still publish. Account for the release trigger and work already in progress.'),
        choice('Dry run, disable Classic, drain, transfer publishing to YAML', 'Compare outputs, disable both old triggers and finish pending work. Revoke the Classic identity’s publish role before granting it to the YAML identity. Enable YAML CI on main.'))
    ],
    rule: 'Rebuild release controls explicitly, validate without publishing and switch triggers only after the previous publisher is idle.',
    source: azureDevOps('Migrate Classic definitions to YAML', 'pipelines/release/from-classic-pipelines')
  }
]
