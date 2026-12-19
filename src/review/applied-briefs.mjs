// Two oral checks per short lesson, in the same order as its two decisions.
// Each includes the facts needed on a printed sheet without the original exhibit.
export const briefCues={
  '1.1-02':[
    ['A GitHub inbox includes assignments, team mentions and personal mentions. Which filter isolates direct calls to you?',
     'Use reason:mention. A notification from an @team mention has its own reason, even when you belong to that team.'],
    ['You need the next ordinary reply to a GitHub issue. Should you mark it read or unsubscribe? Why?',
     'Mark it read and stay subscribed. Unsubscribing can silence a routine reply until another event, such as a new mention, brings you back.']
  ],
  '1.2-03':[
    ['Bea wrote a PR and asked Jo to review it. Which Azure Repos filter puts it in Jo’s review queue, and what still needs checking?',
     'Filter by reviewer Jo. Check for an actual response separately because that filter can include requests Jo already answered.'],
    ['A review is requested at 11:10, the build passes at 11:18 and a person first responds at 11:47. How long was the wait for human review?',
     '37 minutes. Start at the request and stop at the qualifying human response. The build is a separate signal.']
  ],
  '1.2-04':[
    ['An OData test trend must include every instant of March. Which dates should ge and lt use, and what else should you filter before grouping?',
     'Use ge 1 March and lt 1 April in the report’s time zone. Select the intended pipeline and test before grouping daily results.'],
    ['In the Analytics sample, 40 results include 28 passes, 2 not impacted and 5 not executed. Which fraction gives the pass rate?',
     'Use (28 + 2) / (40 − 5) = 30/35, about 85.7%. Not impacted adds to the numerator and not executed leaves the denominator.']
  ],
  '1.2-05':[
    ['A GitHub audit asks which repositories still have vulnerable dependencies first reported in April. Which alerts should you keep?',
     'Filter to open Dependabot alerts first raised in April. Source scanning and alerts opened in other months answer different questions.'],
    ['After filtering open dependency alerts, Routes appears four times and Fares twice. How many repositories and findings should the review report?',
     'Two affected repositories and six findings. Count distinct repositories for reach, then count the separate findings for workload.']
  ],
  '1.2-06':[
    ['A production rollout logs urgent-repair flags 0, 1, 1. How should those rows contribute to change fail rate?',
     'Group by deployment and keep the maximum flag. That rollout contributes one failed change and one deployment to the denominator.'],
    ['Two of eight production deployments need immediate intervention. Together they trigger nine alerts. What is the change fail rate?',
     '2/8 = 25%. Count affected production deployments once each, regardless of how many signals the incident generates.']
  ],
  '1.2-07':[
    ['Detection is at 09:08, service returns at 09:33 and the incident closes at 09:50. What is detection-to-restoration time?',
     '25 minutes. Start at detection and stop at service restoration. Administrative closure comes later.'],
    ['Fares recovers in 10 and 50 minutes. Tickets recovers in 24 minutes once. Which service has the lower mean recovery time?',
     'Tickets averages 24 minutes. Fares averages (10 + 50) / 2 = 30 minutes. Average incident durations within each service.']
  ],
  '1.3-01':[
    ['An Azure DevOps wiki has Welcome.md and Ops/Restore.md in its repository. How would you link the word Recover in Welcome.md to that file?',
     'Write [Recover](Ops/Restore.md) on the Welcome page. Check the relative path from the page that contains the link.'],
    ['A Mermaid decision in an Azure DevOps wiki must run left to right. Which declaration would you try and how would you verify it?',
     'Use graph LR in the wiki’s Mermaid block. Preview both paths in the destination wiki because renderer support can vary.']
  ],
  '1.3-03':[
    ['A configured .NET API needs its OpenAPI document archived for each release. What should the build run and why is one example response insufficient?',
     'Build the configured project with dotnet build. Its generator describes operations and schemas. One response illustrates only a particular result.'],
    ['Seats.csproj generates the default v1 OpenAPI document in obj. Which file belongs with this release?',
     'Publish obj/Seats.json produced by that build. The generated filename follows the project name, and the archive should match the binary.']
  ],
  '1.3-04':[
    ['Two tags mark the previous release, r8, and this one, r9. Which Git revision range excludes work already in r8?',
     'Use r8..r9. It selects commits reachable from r9 after excluding commits already reachable from r8.'],
    ['You need a file of commit subjects grouped by author for r8 through r9, excluding r8. Which command would you use?',
     'Run git shortlog r8..r9 > notes.md. The two tags bound the selection, shortlog groups it by author and redirection saves it.']
  ],
  '1.3-06':[
    ['A project collection administrator can read a GitHub repository. Which additional authority should you check before connecting it to Azure Boards?',
     'Check administration rights on the GitHub repository and approval for the app. Azure DevOps administration alone cannot grant repository access.'],
    ['The Azure Boards app already connects Fares. Only Seats should be added. Which repository selection and verification fit?',
     'Keep Fares selected and add Seats. Verify the app’s final scope and test a work item link from Seats.']
  ],
  '1.3-07':[
    ['A Teams channel wants changes to existing Azure Boards bugs. Which event should the team subscribe to?',
     'Select Work item updated. A creation event would capture only new work items. Then filter updates by the intended area and type.'],
    ['The Teams channel receives updates about tasks as well as bugs from every desk. How can the subscription isolate only Booking bugs?',
     'Select the Booking area and Bug work item type together. A root area is too broad, and an area alone still includes tasks.']
  ],
  '2.2-02':[
    ['A cloned PSD file is tiny and .gitattributes sets filter=fat for *.psd. What does the clone contain, and where are the image bytes?',
     'Git stores a small reference for this git-fat file. Its contents live in the separate store selected by the repository configuration.'],
    ['A fresh git-fat clone has its content store configured and reachable. What two steps populate the artwork for this checkout?',
     'Run git fat init to activate the local filter, then git fat pull to fetch the referenced contents for the current checkout.']
  ],
  '2.2-03':[
    ['A large existing clone needs background maintenance and the developer wants to keep the current folder selection. Which Scalar command fits?',
     'Run scalar register in the clone. Registration enables maintenance. Sparse checkout controls which tracked paths appear locally.'],
    ['A cone-mode sparse checkout already includes apps/map. How would you also bring in apps/signs while keeping the map?',
     'Use git sparse-checkout add apps/signs. It extends the existing path selection. Scalar registration handles a separate maintenance concern.']
  ],
  '2.2-04':[
    ['An icon submodule has a published update checked out locally, but teammates still receive the old commit. Which change belongs in the parent repository?',
     'Stage the submodule path and commit the updated reference in the parent. Teammates can then update to the newly pinned commit.'],
    ['A library ships as a submodule in one app and an exactly pinned package with a lockfile in another. Where should reviewers see each upgrade?',
     'The first parent records a new submodule commit. The package consumer updates its exact version in the manifest and refreshes the matching lockfile.']
  ],
  '2.2-05':[
    ['An ordinary Azure Repos user has personal Read set to Not set, inherits Read Allow and has no Contribute grant or denials. Can they clone and push?',
     'They can clone using inherited Read. Pushing changes to an existing branch also needs Contribute. Personal Not set leaves the group grant in effect.'],
    ['Readers can clone both repositories. A small editor group must push only to Timetables. Which Azure Repos permission and scope fit?',
     'Allow Contribute for that group on Timetables. Verify effective access there and on the other repository, including inherited permissions.']
  ],
  '2.2-08':[
    ['A live token appeared in Git history. The latest commit removes the file. Which containment step is still urgent?',
     'Revoke the exposed token at its issuer. Replace it securely if needed. Removing a file leaves old copies of the credential usable until it is invalidated.'],
    ['A token was revoked. Policy separately requires removing sensitive history. Why must maintainers coordinate with clone and fork owners?',
     'Old copies can retain and reintroduce the history. Plan the changed commit IDs, refresh affected copies and verify cleanup across the managed repositories.']
  ],
  '3.1-01':[
    ['An Azure Artifacts feed needs private Python wheels and automatic saving of public dependencies on first use. Which upstream should it have?',
     'Configure a PyPI upstream in the feed. A suitably authorized first install can then save a public package version alongside the private packages.'],
    ['A pipeline restores saved packages as Feed Reader but needs a new version from an Azure Artifacts upstream. What is the smallest role change?',
     'Give the installing build identity Feed and Upstream Reader (Collaborator) on that feed. Saving a new upstream version needs more than Reader.']
  ],
  '3.1-04':[
    ['A team uses YYYY.MM.N in UTC. The counter starts at zero each month. What are the first two tags published in February 2027?',
     '2027.02.0 and 2027.02.1. Keep the two-digit month fixed and increment the team’s release counter.'],
    ['A team uses UTC publication time and YYYY.MM.N with a zero-based monthly counter. The last tag was 2026.12.8. What is the first January tag?',
     '2027.01.0. Advance the year, pad January to 01 and restart the counter according to this team’s convention.']
  ],
  '3.2-01':[
    ['A Classic error gate passes at 10:00 and fails at 10:05. The latency gate fails at 10:00 and passes at 10:05. Both pass at 10:10. When can they first release?',
     'At 10:10, assuming the timeout has not expired. Both Classic gates must pass in the same sampling interval.'],
    ['Classic release gates sample health signals together. In a YAML migration, who should control a human sign-off before the production stage?',
     'The resource owner sets an approval check on the production environment. The stage must consume that environment and wait for approval.']
  ],
  '3.2-04':[
    ['Four tests have very different runtimes. Which VSTest distributionBatchType uses earlier durations, and what is it trying to balance?',
     'Choose basedOnExecutionTime. It uses past runtimes to spread estimated work across agents. Equal test counts can leave one agent busy long after another finishes.'],
    ['Four independent tests take 12, 9, 5 and 2 minutes. Two agents each run one test at a time. Which split gives the earliest finish?',
     'Pair 12 with 2 and 9 with 5. Both agents finish in 14 minutes. With 28 total minutes of work, two agents cannot finish earlier.']
  ],
  '3.3-01':[
    ['A GitHub project must keep its existing environment review. Only its registered self-hosted runner can reach the private target. Which release path fits?',
     'Use GitHub Actions, target the protected environment and select the authorized self-hosted runner. Verify it has the required network path.'],
    ['The repository is on GitHub, but the only approved private agents and owner sign-off live in Azure DevOps. How could the release keep those controls?',
     'Connect the repository to Azure Pipelines. Use the approved private pool and deploy through the Azure DevOps environment with the required review.']
  ],
  '3.3-03':[
    ['The Azure Pipelines GitHub App was installed for selected repositories. A new repository is missing from pipeline setup. What should the administrator inspect?',
     'Check the installation’s repository selection and grant access to the new repository. A branch filter only helps once the app can reach the source.'],
    ['A GitHub PR goes from feature/pay to stable. The Azure pipeline must run and block a failing merge. Which branch gets the PR filter and required check?',
     'Filter PRs targeting stable. Require the reported Azure Pipelines check on stable so the merge depends on its result.']
  ],
  '3.3-04':[
    ['Scale set workers need the same test SDK and a fresh Azure Pipelines agent registration. What belongs in the image and what happens during provisioning?',
     'Bake the SDK and prerequisites into the image. Let the extension install and register the agent for the new worker.'],
    ['Scale set jobs reach a private API and leave changes outside the checkout. What must the pool provide for connectivity and isolation?',
     'Provide private routing and DNS for the API, approved outbound access to Azure DevOps, and reimaging after each job to clear machine changes.']
  ],
  '3.4-07':[
    ['A YAML variables list already has a named entry. How should it import an Azure Pipelines Library group called receipts?',
     'Add a list item “- group: receipts” under variables alongside the existing entry. Keep shared values in the Library group.'],
    ['A protected Library group serves only Build and Repair. Both YAML files reference it. How should the owner allow their use of its secrets?',
     'Authorize Build and Repair under the group’s pipeline permissions and keep open access disabled. The YAML reference alone does not grant access.']
  ],
  '3.4-08':[
    ['Two Classic pipelines upload and verify files the same way. Only the target bucket changes. What would you group and expose?',
     'Group the ordered upload and verify tasks. Expose the bucket variable as the caller’s input while keeping the shared sequence inside the task group.'],
    ['A Classic task group wraps upload and verification with a BucketName input. How should its YAML replacement preserve that reuse?',
     'Use a steps template with a BucketName parameter. Keep the two steps in the template and pass the destination from each consuming pipeline.']
  ],
  '3.5-06':[
    ['Main has an approved fix plus unreleased features. Production runs the 7.1 release branch. How can you build a candidate with just the fix?',
     'Start from the deployed 7.1 baseline and cherry-pick the reviewed fix onto that line. Test the resulting release candidate independently.'],
    ['A hotfix passes on 7.1. The supported 7.0 line has the same defect. What release evidence and follow-up are still needed?',
     'Keep the earlier 7.1 artifact for recovery and obtain owner approval for the tested candidate. Port and test the fix separately for 7.0.']
  ],
  '3.6-02':[
    ['A folder contains a Service and a Deployment manifest. Which file must KubernetesManifest process to replace the application container image?',
     'Select the Deployment manifest containing the relevant pod template. That is where the workload’s container image reference lives.'],
    ['A tested Kubernetes image tag moved overnight. Which value for the containers input identifies the tested image even now?',
     'Use the matching registry and repository followed by @ and the tested digest. A mutable tag could now resolve to another image.']
  ],
  '3.6-03':[
    ['A web artifact contains two ZIPs and the AzureWebApp task must deploy API version 8 only to a preview slot. Which inputs should you verify?',
     'Enable slot deployment, set slotName to the intended preview slot and point package to the exact downloaded API ZIP from the tested build.'],
    ['Production returns HTTP 200 for version 7. The preview slot should contain version 8. What response would justify continuing toward a swap?',
     'Query the preview slot itself and require HTTP 200 plus the expected version 8. Production health only tells you about the current live build.']
  ],
  '3.6-04':[
    ['A release downloads Web.zip and Orders.dacpac. Which Azure SQL task inputs tell you what schema is published and where?',
     'Check DacpacFile for Orders.dacpac and verify the SQL server and DatabaseName. The website ZIP contains a different part of the release.'],
    ['An app needs a new column. The old version can keep serving. The DACPAC publish reports failure. What should happen before any app promotion?',
     'Stop the dependent release. Inspect the database state, verify the existing app still works and confirm a successful migration before moving the new version into service.']
  ],
  '3.7-04':[
    ['A team has an existing Azure Automation DSC script. What must it do before assigning the content through Azure Machine Configuration?',
     'Check its module compatibility, compile the configuration, build and test the package, then publish it somewhere the target can reach.'],
    ['A Machine Configuration package is published. An on-premises server still uses the old DSC service and has no Azure resource. How can the team move it?',
     'Onboard the server to Azure Arc, retire the old registration in the migration plan, apply the new assignment through policy and verify compliance reports.']
  ],
  '3.7-05':[
    ['Two Azure Deployment Environments projects use the same catalog definition. Which additional settings must a migration inventory record?',
     'Record the project and its enabled environment type for each deployment. A shared definition can be deployed through different project configurations.'],
    ['An Azure Deployment Environments catalog entry specifies a web app. Where should you look for the actual target subscription and deployment identity?',
     'Inspect the project’s environment type used for that deployment. Preserve the target scope and equivalent permissions when replacing the workflow.']
  ],
  '3.8-05':[
    ['An unpromoted package version exceeds the Azure Artifacts version limit. It was downloaded yesterday and the download window is seven days. Is it eligible today?',
     'No. The recent download protects it through the window. An older version outside both limits with no view promotion can become eligible.'],
    ['A team needs one approved package version to survive automatic feed cleanup for months without scheduled downloads. Which Azure Artifacts action fits?',
     'Promote that version to a feed view such as @Release. View promotion exempts it from automatic retention cleanup.']
  ],
  '3.8-06':[
    ['A Classic release shares a task group and has an owner sign-off. Which controls need explicit equivalents when you migrate it to YAML?',
     'Rebuild repeated steps in a template, authorize the pipeline’s resource access and make the deployment consume an environment protected by the owner’s approval.'],
    ['Classic still publishes releases. YAML output now matches in a dry run. How should the team switch without publishing the same release twice?',
     'Disable the old triggers, drain pending work and remove Classic publishing rights. Give the YAML identity the required rights and enable its trigger after the handoff.']
  ],
  '4.1-01':[
    ['A non-Azure importer supports Microsoft Entra application authentication with a certificate and cannot use managed identity. Which identity fits?',
     'Use an app registration and its service principal. The importer proves its application identity with the configured certificate.'],
    ['Azure workers are replaced each week. They must share one identity whose permissions can be approved before any worker exists. Which type fits?',
     'Create a user-assigned managed identity. Give it the scoped permissions and attach it to the supported workers as each fleet is provisioned.']
  ],
  '4.1-03':[
    ['An approved two-day audit needs only file reads from a single private GitHub repository. How should a fine-grained personal access token be limited?',
     'Choose the correct resource owner, only that repository, read access to Contents and an expiry covering the two-day window.'],
    ['A GitHub fine-grained token requests the correct repository and Contents read. Its organization review is pending. Why can a private read still fail?',
     'Until the organization approves the request, the token is limited to public resources. Have the administrator review the request before using it for private content.']
  ],
  '4.1-05':[
    ['An existing Azure DevOps display needs seven days of read-only build history from one organization. How should its temporary PAT be scoped?',
     'Limit the token to that organization, grant Build read access and set the seven-day expiry. The display has no reason to modify builds.'],
    ['A planned Azure DevOps PAT rotation has two consumers and permits overlap. Why could regenerating first interrupt service?',
     'Regeneration invalidates the old value immediately. Create a replacement separately, switch and verify both consumers, then revoke the old token.']
  ],
  '4.1-07':[
    ['A new Azure DevOps developer needs ordinary repository contributions but no project administration. Which built-in project group is a useful starting point?',
     'Contributors. Then check effective permissions on the specific repository, including any inherited permissions and other memberships.'],
    ['An ordinary member belongs to two groups. For Contribute on the same Azure repo, one group has explicit Allow and the other explicit Deny. What applies?',
     'Deny. Compare the same operation on the same resource across all applicable groups. For this ordinary member, the explicit denial wins.']
  ],
  '4.1-09':[
    ['In Azure Boards a team owns Payments and all its future child areas, but no sibling teams. What should the administrator select?',
     'Set the team area to Payments and include its subareas. Selecting the parent would also bring in work owned by the sibling teams.'],
    ['A backlog spans Winter, but the team works only in the first two Winter sprints. How should the backlog iteration and sprint list differ?',
     'Keep Winter as the backlog iteration. Select only those two sprints in the team’s iteration list. The team’s area ownership is a separate choice.']
  ],
  '4.2-01':[
    ['An operator must manage an Azure Key Vault key rotation policy under Azure RBAC. Which built-in key management role fits?',
     'Key Vault Crypto Officer. Rotation creates another key version. A consuming application needs only its own required cryptographic operations.'],
    ['A supported client must encrypt new records with the latest vault key after refresh and decrypt old data. What should be versioned?',
     'Use a versionless key URI for new operations. Retain the exact version reference with older records so decryption can use the original key material.']
  ],
  '4.2-03':[
    ['After an Azure Pipelines service connection change, federated token exchange fails before the job reaches Key Vault. What should you compare first?',
     'Compare the connection’s current issuer and subject with its federated credential in Azure. Fix the trust mismatch before investigating vault permissions.'],
    ['Workload identity sign-in succeeds. A vault using Azure RBAC denies the job permission to read secret values. Which built-in role fits read-only access?',
     'Assign Key Vault Secrets User to the authenticated identity at the required scope. Successful federation establishes identity but leaves resource authorization separate.']
  ],
  '4.3-02':[
    ['A Defender for Cloud connector account has Project Collection Administrator rights in Azure DevOps but Stakeholder access in one organization. What is missing?',
     'Grant the required Basic or Basic + Test Plans access there. Verify the prerequisites for each organization independently.'],
    ['A connector should cover current eligible Azure DevOps organizations. No alerts have appeared yet. Where can you check whether discovery worked?',
     'Choose the existing-organizations scope. After discovery runs, look for the repositories in Inventory. Resource discovery can succeed before a finding exists.']
  ],
  '4.3-04':[
    ['Only one Azure Repos repository has approval for an Advanced Security pilot with CodeQL. Which product and scope should its administrator select?',
     'Enable GitHub Code Security for Azure DevOps on that repository. Limit the pilot to its approved scope.'],
    ['An Azure Repos scan succeeded on the default and target branches, but new PRs never run a scan. What should the owner check on the target?',
     'Configure build validation with the pipeline containing the scanning tasks. PR comparison requires the PR scan as well as a baseline.']
  ],
  '4.3-05':[
    ['During a Defender for Cloud pilot, a connected GitHub repository is missing from source-to-workload analysis. Which connector setting should you verify?',
     'Check that agentless scanning is enabled on the GitHub connector, then verify the repository is discovered before tracing its built image.'],
    ['A source finding maps to an image in a registry. What further evidence ties it to a running production workload?',
     'Trace that repository to the exact built artifact and confirm a running production pod uses the matching image. Registry presence alone leaves runtime exposure unproven.']
  ],
  '4.3-07':[
    ['A GitHub Actions CodeQL build needs the compiler and analysis steps in one approved container. Where should the workflow specify its image?',
     'Use jobs.<job_id>.container.image on the analysis job. Place initialization, compilation and analysis in that job container.'],
    ['Source is already checked out. In a manually traced CodeQL build inside a container, where do initialization and analysis go relative to compilation?',
     'Initialize CodeQL first, compile in the same container and run analysis afterward. A compile that finished before tracing started cannot be captured retroactively.']
  ],
  '5.1-01':[
    ['A log alert query returns two station rows with 7 and 6 failures. A shared threshold is 10 failures. What measurement detects this breach?',
     'Use the total of the numeric failure column across both stations. It yields 13 failures. Counting result rows would give only two.'],
    ['An Azure Monitor alert already fires and a Logic App already creates the right work item. How should they be connected?',
     'Attach an action group to the alert and include the Logic App action. The workflow can then process the fired alert and create the item.']
  ],
  '5.1-03':[
    ['A VM sends events to Audit. A logs-based VM insights chart reads guest counters from Operations. What should you check beyond agent health?',
     'Verify the VM’s association with a data collection rule for the guest performance counters and its destination workspace. An events rule may send unrelated data elsewhere.'],
    ['A logs-based VM insights rule collects standard guest performance counters. Which table should you check, and in which workspace?',
     'Check InsightsMetrics in the Log Analytics workspace selected by that rule. Confirm the performance chart queries the same destination.']
  ],
  '5.1-04':[
    ['Container insights is configured for V2 console logs. Where should you start looking for an application’s pod output?',
     'Open the configured Log Analytics workspace and query ContainerLogV2. Then isolate the right pod or namespace and output stream.'],
    ['In ContainerLogV2, how would you isolate error-stream messages from just the refunds namespace?',
     'Use PodNamespace == "refunds" and LogSource == "stderr" together. A stream-only filter would also include errors from other namespaces.']
  ],
  '5.1-06':[
    ['A client VM cannot reach its broker. How do you identify the interface and subnet involved before testing the specific service path?',
     'Use the network topology view to trace resource relationships. Then select the affected source and the broker endpoint for a Connection Monitor test.'],
    ['The client kiosk-3 uses TCP 5671 on broker.internal. Which Connection Monitor test checks that path, and what would success leave unverified?',
     'Test from kiosk-3 to broker.internal on TCP 5671. Successful transport reachability leaves the broker’s application authentication to be checked separately.']
  ],
  '5.1-07':[
    ['A current GitHub Projects chart should show only open issues. What filter removes pull requests and closed issues before grouping?',
     'Use is:issue is:open. The first filter selects the item type and the second limits its state.'],
    ['A GitHub Projects bar chart needs a single bar per owning desk, with segments for workflow states. Which category and grouping fit?',
     'Put the owner field on the horizontal axis and group by Status. Count items within each desk’s status segments.']
  ],
  '5.1-08':[
    ['An Actions job still runs for four minutes. Its queue time rose from two to nine minutes. What explains the change in feedback time?',
     'The queue added seven minutes. Check runner availability and the queue-time performance metric before investigating the unchanged execution duration.'],
    ['GitHub Actions ran ten Linux jobs of six minutes and five macOS jobs of four minutes. What is the raw usage before billing rules?',
     '80 execution minutes. Linux contributes 60 and macOS 20. The usage total excludes queue waiting and precedes any billing calculations.']
  ],
  '5.1-09':[
    ['A developer wants personal mail only when eligible GitHub Actions runs fail. Does that subscription also set the duty channel’s behavior?',
     'Choose Actions email with failed workflows only for the account. The shared channel needs its own workflow notification step and condition.'],
    ['A GitHub Actions step should notify the team after a failure only if the workflow is still active when the condition is checked. Which condition fits?',
     'Use failure() && !cancelled() in the step’s if condition. The first part requires a failure and the second excludes cancellation.']
  ],
  '5.1-10':[
    ['Two Azure DevOps projects each have a build called Map. A subscription needs every completion of Map in Rail. Which filters fit?',
     'Choose the build completion event, project Rail and build definition Map. Keep all outcomes so successes and failures both qualify.'],
    ['An Azure DevOps team wants filtered build notices sent only to one shared mailbox regardless of who queued the build. What delivery setting fits?',
     'Choose a custom email address for that mailbox. Keep the event and build filters separate from the choice of recipients.']
  ],
  '5.2-01':[
    ['Over one interval CPU averages 75% and a data disk uses 2,970 of 3,000 IOPS. Which is closer to its limit, and what would you verify next?',
     'The disk is at 99% of its operation limit. Investigate I/O waits and timing before attributing the slowdown to that disk.'],
    ['Outbound traffic averages 35 MB/s against a 120 MB/s limit. What headroom remains, and what can this average hide?',
     'Average headroom is 85 MB/s. A short burst might still reach the limit. Inspect the same interval at a finer time resolution.']
  ],
  '5.2-02':[
    ['One browser identifier appears in three sessions with two tracked events per session. What are the user, session and event counts?',
     'One distinct user ID, three sessions and six events. The identifier count alone cannot establish the number of people behind those events.'],
    ['In equal windows, events rise from 8 to 12, user IDs remain at 4 and p95 rises from 200 to 320 ms. What changed?',
     'Events rose 50%, distinct IDs stayed flat and p95 rose 120 ms. The figures indicate more activity and slower tail responses. They do not establish the cause.']
  ]
}
