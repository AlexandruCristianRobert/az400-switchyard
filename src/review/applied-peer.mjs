// A proposal has a verdict and a reason. The first cue tests the decision,
// the second tests which requirement or bit of evidence changes it.
export const peerCues={
  'peer-1.1-a':[
    ['A bug is linked to an Azure Repos PR. Does the link alone request a Boards state transition at completion?',
     'No. Select the option to transition linked work items when completing the PR. The link itself provides traceability.'],
    ['A PR completes with --transition-work-items true. The linked bug is Active and its next allowed state is Resolved. Which state should you expect?',
     'Resolved. The flag asks Boards to move the linked item through its own workflow. Completed describes the pull request.']
  ],
  'peer-1.1-b':[
    ['A GitHub project archives closed issues after 14 quiet days. A month-old closed issue received a comment yesterday. Is it ready?',
     'No. The comment updated the issue yesterday. The inactivity window starts from that update.'],
    ['Two issues closed 20 days ago. One received a comment eight days ago. Which qualifies under a closed and untouched for 14 days rule?',
     'Only the issue with no later activity qualifies. A comment updates the item even if it stays closed.']
  ],
  'peer-1.2-a':[
    ['An Azure Boards report asks for a rolling date cutoff 30 days before today. Can a start-of-month macro provide it throughout the month?',
     'No. Use a relative offset from @Today, such as @Today - 30. A calendar boundary moves on the first of each month.'],
    ['It is the second day of a month. A bug was created four days ago. Why can a rolling 30-day Azure Boards query include it while a month-to-date query omits it?',
     'The bug falls inside the rolling window but before this month’s first day. Reopening a saved relative-date query reevaluates its date macros.']
  ],
  'peer-1.2-b':[
    ['A Boards query must include present and future child areas of Payments. Which path operator avoids listing every child?',
     'Use Under with the Payments area path. The hierarchy supplies matching descendants as the area tree changes.'],
    ['Payments gains a new child area, Wallet. Sales remains a sibling. How does an Area Path Under Payments filter treat them?',
     'Wallet falls under Payments and matches. Sales is outside the subtree. The saved filter follows the hierarchy.']
  ],
  'peer-1.3-a':[
    ['An Azure DevOps wiki rejects a Mermaid flowchart declaration. You need a left-to-right decision with two branches. Which declaration would you try?',
     'Use graph LR in the supported Mermaid block. Keep the two edges and preview the diagram in the wiki.'],
    ['A Mermaid diagram works in another renderer but fails after a move to an Azure DevOps wiki. How should you test whether the declaration is the problem?',
     'Try a supported graph declaration in the wiki block with the existing direction and edges. Preview there to check that both branches render.']
  ],
  'peer-1.3-b':[
    ['Two GitHub autolinks in one repository would use TRIP and TRIPS. Can the team rely on the longer prefix winning?',
     'No. Those prefixes overlap. Use two distinct prefixes that cannot match the same start of a reference.'],
    ['A tracker uses identifiers such as K7. Two proposed prefixes, BUS and BUSR, collide. Which two GitHub autolink settings address these issues?',
     'Select the alphanumeric identifier format and give the trackers nonoverlapping prefixes. Identifier format and prefix uniqueness are different requirements.']
  ],
  'peer-2.1-a':[
    ['A GitHub CODEOWNERS rule covers /fares/. Can a later !/fares/demo/ pattern exempt the examples?',
     'No. Negated patterns are unsupported. Place a more specific matching entry for /fares/demo/ later in the file with no owners.'],
    ['A broad CODEOWNERS rule for a team follows its intended ownerless exception. Why do demo files still get that team?',
     'The later matching rule wins. Put the broad ownership rule first and the matching ownerless exception afterward.']
  ],
  'peer-2.1-b':[
    ['An Azure Repos build policy path filter contains only an exclusion for notes. Will that reliably include all other paths?',
     'No. Include the intended paths first. Then subtract the notes paths from that included set.'],
    ['An Azure Repos policy should cover all source except generated files. Which path filter comes first, and why?',
     'Start with the positive source match, then exclude the generated subset. The policy reads filters from left to right.']
  ],
  'peer-2.2-a':[
    ['Main and promo diverged at M. Main now ends at P and promo at Q. What does git diff main...promo compare?',
     'M to Q. The three-dot diff starts at the merge base and ends at the second argument, the promo tip.'],
    ['Branches east and west share merge base C. How does reversing git diff east...west change the comparison?',
     'The base stays C. The end changes from west’s tip to east’s tip because git diff uses the branch on the right.']
  ],
  'peer-2.2-b':[
    ['Origin deleted feature/x. Under the normal branch fetch mapping, what can git fetch --prune origin remove if a local feature/x also exists?',
     'It can remove the stale origin/feature/x tracking ref. The local feature/x branch remains in its own namespace.'],
    ['Before approving pruning for a remote with unusual fetch settings, which configuration tells you what references could be affected?',
     'Inspect the remote’s fetch refspecs. Their destination mappings determine which local references pruning considers.']
  ],
  'peer-3.1-a':[
    ['A private Maven package in GitHub Packages must have an access list independent of its private source repository. Can the Maven registry provide that?',
     'No. GitHub’s Maven registry uses repository-scoped permissions. Choose a distribution arrangement that allows the required separation.'],
    ['A contractor has a download token but no access to the private repository hosting a GitHub Maven package. Why can the download still fail?',
     'The registry’s permissions follow the repository. Token scope cannot supply repository access the contractor lacks.']
  ],
  'peer-3.1-b':[
    ['A project requests NuGet 4.2 of a library and the reviewed lockfile records 4.1. Should CI in locked mode silently adopt 4.2?',
     'No. A project and lockfile mismatch fails the locked restore. Resolve and review the dependency graph change first.'],
    ['A deliberate NuGet package upgrade breaks the locked restore in CI. What change should reviewers expect before it passes again?',
     'Update the project dependency and matching lockfile together. CI can then verify the reviewed graph in locked mode.']
  ],
  'peer-3.2-a':[
    ['A VSTest execution minimum is 50. Of 54 discovered cases, 48 pass and six are skipped. Does the minimum check pass?',
     'No. There are 48 executions. Skipped tests do not count toward the minimum, even when every test that ran passed.'],
    ['A VSTest report has 81 passes, two failures, one abort and six skips. What count is compared to the minimum execution threshold?',
     '84. Add passed, failed and aborted results. The execution count and whether individual assertions passed are separate checks.']
  ],
  'peer-3.2-b':[
    ['A load test fails when Search averages over 500 ms. Overall latency is 310 ms, but Search averages 560 ms. Does the rule fail?',
     'Yes. The threshold is attached to Search. A faster combined average cannot clear its breach.'],
    ['An Azure Load Testing failure rule names Checkout. Browse exceeds the same latency threshold while Checkout stays below it. What does that rule report?',
     'The Checkout rule stays clear because it evaluates only the named request. Browse needs its own criterion if it must also block.']
  ],
  'peer-3.3-a':[
    ['A ManualValidation task allows 90 minutes inside an Azure Pipelines server job capped at 30. Can the reviewer use all 90 minutes?',
     'No. The enclosing job ends first. Set the server job timeout above the required task timeout.'],
    ['A manual task needs a two-hour review. Which timeout should be longer, and why does an agentless server job still need one?',
     'Set the containing server job above 120 minutes. It has its own lifetime even though it occupies no build agent.']
  ],
  'peer-3.3-b':[
    ['A GitHub deployment job awaits required environment review. Is its only eligible runner reserved during that wait?',
     'No. Environment protection is checked before job dispatch. Another eligible job can use that runner.'],
    ['A self-hosted GitHub runner is idle but a production deployment has a pending required review. Which condition must clear before runner assignment?',
     'The production environment’s protection rules must pass. Self-hosting changes the execution location while leaving the approval requirement in force.']
  ],
  'peer-3.4-a':[
    ['Two GitHub workflows in one repository both use the same branch name as their concurrency group. Are they independent on main?',
     'No. Both resolve to the same group key on main. Distinguish the workflows in the key when they must run independently.'],
    ['Two workflows must each serialize runs on the same ref without affecting one another. What belongs in their GitHub concurrency keys?',
     'Combine a distinct workflow identifier and the ref. A branch alone collides, while a unique run ID would separate runs you wanted to serialize.']
  ],
  'peer-3.4-b':[
    ['An Azure pipeline resource trigger lists Pack and Verify. Both have succeeded while Archive runs. All other filters match. Can the consumer start now?',
     'Yes. The named stages have both succeeded. The unrelated Archive stage can continue while the consumer starts.'],
    ['A completion trigger lists Build and Sign. Build has passed and Sign is running. Other filters match. What milestone is still missing?',
     'Sign must also succeed. The filter requires all the listed stages. One successful listed stage is insufficient.']
  ],
  'peer-3.5-a':[
    ['A Container Apps trial routes 15% to latest. A new revision becomes ready. Which revision now receives that trial share?',
     'The newest ready revision. Pin the reviewed revision by name to keep the trial on it through later releases.'],
    ['A Container Apps revision has been created but is still starting. When will traffic routed to latest move from the previous ready revision?',
     'When the new revision is ready. The percentage controls the size of the share. The selector determines which revision gets it.']
  ],
  'peer-3.5-b':[
    ['A Kubernetes Deployment wants nine replicas. Both maxUnavailable and maxSurge are 25%. What are the two budgets in whole replicas?',
     'Two unavailable and three extra. A quarter of nine is 2.25. Kubernetes rounds unavailable down and surge up.'],
    ['A Kubernetes rollout for six replicas sets both limits to 25%. Why would rounding both numbers to two overstate allowed disruption?',
     'The raw value is 1.5. maxUnavailable rounds down to one, while maxSurge rounds up to two.']
  ],
  'peer-3.6-a':[
    ['A .NET app loads ordinary keys from Azure App Configuration. Does a matching key wildcard alone load its feature flags?',
     'No. Opt in to feature flag loading with UseFeatureFlags() alongside the ordinary key selection.'],
    ['An unlabeled feature flag is absent from a .NET app that loads ordinary keys correctly. Which provider setting would you verify first?',
     'Check that UseFeatureFlags() is enabled. Its default selection includes unlabeled flags, so a production label is unnecessary for that default.']
  ],
  'peer-3.6-b':[
    ['A GitHub Actions job names the environment staging but the Azure Web Apps deployment action omits slot-name. Is the staging slot selected?',
     'No. The action defaults to production. Set slot-name explicitly to the intended staging slot.'],
    ['A reviewer approved the GitHub environment preview. Which separate deployment input tells the Azure Web Apps action to use the preview slot?',
     'Set slot-name to preview. GitHub’s environment applies its review rules, and the action’s input selects the App Service destination.']
  ],
  'peer-3.7-a':[
    ['An Azure deployment stack must stop managing a resource but leave it running. What should happen when the updated template drops it?',
     'Choose the detach action for resources leaving the stack, such as detachAll when that is appropriate for every removed resource.'],
    ['A storage account is omitted from a deployment stack update using detachAll. Who manages that account afterward?',
     'The resource remains available outside stack management. Its new owner can manage it separately even though the original stack still exists.']
  ],
  'peer-3.7-b':[
    ['Incremental ARM deployment redeclares a storage account and omits a configured property. Can the owner assume the current value survives?',
     'No. Omitted properties on a redeclared resource can return to defaults. Include the settings you depend on in its definition.'],
    ['A resource group has a VM and storage account. An incremental ARM template redeclares only storage. Why treat the VM and omitted storage settings differently?',
     'The VM lies outside the template and remains in place. The storage account receives a full definition, so omitted properties may reset.']
  ],
  'peer-3.8-a':[
    ['A GitHub Actions artifact was uploaded with seven days of retention. Can raising the repository default today guarantee this existing upload for 30 days?',
     'No. The earlier upload retains its original lifetime. Save a permitted archive before it expires if it must remain available.'],
    ['Two GitHub Actions uploads use the repository default. One predates a retention increase and one follows it. Which gets the longer lifetime?',
     'The later upload uses the new default. The earlier upload keeps the retention period assigned when it was created.']
  ],
  'peer-3.8-b':[
    ['After an Azure Cache@2 miss, package download succeeds but the job fails its tests. Can the next run rely on a new cache entry?',
     'No. A successful download is only local work. The post-job cache save requires successful steps and must itself finish.'],
    ['An Azure pipeline restored packages after a cache miss. What additional log evidence indicates the next run can reuse that new entry?',
     'Look for a successful post-job cache save for the intended key. The restore command alone cannot establish that the cache was stored.']
  ],
  'peer-3.9-a':[
    ['Two Bicep deployments in different subscriptions pass the identical resource group name to uniqueString. Will the suffixes differ automatically?',
     'No. The function is deterministic for the supplied text. Include the resource group ID to distinguish subscription and group scope.'],
    ['A Bicep naming rule now uses uniqueString(resourceGroup().id). What does this improve, and what must still be checked?',
     'The input distinguishes equally named groups across subscriptions. The deterministic suffix still gives no guarantee that a globally unique name is available.']
  ],
  'peer-3.9-b':[
    ['A Bicep object type should reject likely property-name mistakes at compile time. Which decorator promotes BCP089 to an error?',
     'Apply @sealed() to the type. The likely misspelling becomes a compilation error for the author to correct.'],
    ['A sealed Bicep object has an optional region property. A caller supplies regoin. Does sealing silently correct the typo or require every optional field?',
     'Neither. It raises the likely typo diagnostic to an error. Correct the property spelling. Fields declared optional retain that status.']
  ],
  'peer-4.1-a':[
    ['An Azure Boards Stakeholder in a private project can edit bugs in the relevant area. Can they apply an existing tag while updating a bug?',
     'Yes. Stakeholder supports the requested edit and use of existing tags when area permissions permit the operation.'],
    ['A support user has Stakeholder access in a private project. Before promising bug edits and tagging, which two facts should you verify?',
     'Check effective area permissions for editing the work items and confirm the requested tag already exists. Creating a new tag is a different capability.']
  ],
  'peer-4.1-b':[
    ['A GitHub App installation access token was issued at 08:15. A job needs another request at 09:30. Can it rely on that token?',
     'No. The token expires after one hour. Arrange a fresh installation token or use an SDK that handles renewal.'],
    ['A GitHub App makes a successful API call 55 minutes after receiving an installation token. Does this give the token another full hour?',
     'No. The lifetime runs from issuance. Renew the token before later calls that would fall outside its one-hour lifetime.']
  ],
  'peer-4.2-a':[
    ['GitHub workflow A passes a secret to reusable workflow B. B calls C without passing secrets. Does C receive it through that chain?',
     'No. B must pass the required secret to C at the second call boundary. Prefer explicitly forwarding only the secret C needs.'],
    ['The final reusable workflow declares an optional secret. Why can it still be empty when an earlier workflow in the same organization received that value?',
     'The declaration describes what the workflow can accept. Its direct caller must forward the value. Trace each call in the chain.']
  ],
  'peer-4.2-b':[
    ['A GitHub Actions job references the approved production environment. An identically named secret exists at environment, repository and organization level. Which value wins?',
     'The production environment value. For eligible same-name secrets, the most specific scope takes precedence.'],
    ['A GitHub Actions job has no environment. Its eligible repository and organization each define NOTICE_KEY. Which value is used, and why?',
     'The repository value is more specific. An environment value could take precedence only for a job using the relevant environment.']
  ],
  'peer-4.3-a':[
    ['Dependabot version updates are configured for npm with open-pull-requests-limit set to zero. Are separately enabled security update PRs also disabled?',
     'No. The zero limit pauses routine version update PRs for npm. Security updates use a separate limit.'],
    ['A routine Dependabot schedule runs weekly, but the version update PR limit is zero. Why are no new routine PRs opening?',
     'The schedule sets when checks run. The zero limit stops new version update PRs regardless of schedule. Review security updates separately.']
  ],
  'peer-4.3-b':[
    ['A required dependency review check has a High severity threshold and warn-only enabled. Does a new High vulnerability block the PR through this check?',
     'No. Warning-only behavior reports success despite that vulnerability. Disable warn-only and keep the required threshold check for enforcement.'],
    ['Branch protection requires dependency review. Which action setting could still turn a threshold breach into a successful check?',
     'warn-only set to true overrides the failure threshold. Branch protection sees the resulting check status.']
  ],
  'peer-5.1-a':[
    ['A new VM has a healthy Azure Monitor Agent but produces no expected events. Does the agent automatically consume every rule in the subscription?',
     'No. Verify the VM’s association with the intended data collection rule and check the rule’s destination workspace.'],
    ['Several VMs must report the same Windows events to one workspace. What should you verify when adding a replacement VM?',
     'Check the agent and associate the replacement with the collection rule that targets the shared workspace. Confirm the new VM’s events arrive there.']
  ],
  'peer-5.1-b':[
    ['Standard availability retries are enabled. Paris fails twice then succeeds. Oslo fails once then succeeds. Have three attempts triggered a reported failure?',
     'No. The three successive failures must occur at one location. Both locations recovered during their own retry sequences.'],
    ['A standard availability test with retries fails three times in a row at one site and succeeds at another. Which location reports failure?',
     'The location with three consecutive failures. Each location evaluates retries independently, so the successful site cannot cancel that evidence.']
  ],
  'peer-5.2-a':[
    ['A high-cardinality ledger differs by one booking from a KQL dcount result. Is that estimate sufficient to confirm a missing booking?',
     'No. dcount estimates distinct values and can differ from the exact total. Deduplicate the booking IDs and count the resulting rows for reconciliation.'],
    ['All requests are available but repeated requests share booking IDs. How would you count exact distinct non-null IDs instead of relying on a large dcount estimate?',
     'Keep the non-null IDs, select distinct booking IDs and count the unique rows. Complete input alone does not make an approximate algorithm exact.']
  ],
  'peer-5.2-b':[
    ['One row represents one request. A route has 3 failures in 60 requests. Which KQL aggregation preserves its denominator and routes with zero failures?',
     'Group by route and use countif for failures alongside count() for all requests. The rate is 3/60, or 5%. Healthy routes keep a zero numerator.'],
    ['A KQL report filters to failed requests before grouping by route. Why can a healthy route vanish, and how should you repair the query?',
     'The filter drops all of that route’s rows. Keep all requests, group by route and use countif for the failure count alongside count() for total requests.']
  ]
}
