export default [
  [
    "cp-preview", "3.7", "Live deployment preview", "investigate/3.7",
    "Match the template, parameters and actual target scope before trusting the proposed changes.", ["cp-static-check","cp-preview-access","cp-review-inputs"],
    "A Bicep file compiles cleanly on a laptop. Which operation will show the proposed changes to an existing app in production?",
    "Run `what-if` with the production target and intended parameter values. Compilation alone does not compare the template to deployed resources."
  ],
  [
    "cp-preview-access", "3.7", "Read-only what-if permissions", "guide/3.7/2",
    "Separate the ability to inspect proposed changes from the permission needed to apply them.", ["cp-preview","cp-static-check"],
    "A CI reviewer runs Azure CLI 2.76 or later with `--validation-level ProviderNoRbac` and sees a successful preview. Does it prove the deployment identity can write the resources?",
    "No. This level checks resource read access while previewing. Verify deployment permissions separately with the actual deployment identity."
  ],
  [
    "cp-preview-order", "3.7", "Reviewing a reproducible plan", "guide/3.7/3",
    "Trace which revision and effective inputs the reviewer approved before any deployment starts.", ["cp-review-inputs","cp-preview","cp-drift"],
    "A template was approved yesterday. A new parameter value is supplied today. Which review work needs to be repeated?",
    "Preview again with the effective inputs and target that will actually be deployed, then obtain approval for that change."
  ],
  [
    "cp-drift", "3.7", "Unexpected infrastructure changes", "review/peer/peer-3.7-b",
    "Compare the declared property set with live settings and identify omissions that could change behavior.", ["cp-ignored-resources","cp-whatif-noise","cp-review-inputs"],
    "A new preview removes the unexpected network edit but was generated against staging. The release targets production. Which uncertainty remains?",
    "Production may have different settings. Review a new preview against production using the approved revision and effective inputs."
  ],
  [
    "cp-static-check", "3.7", "Bicep source validation", "guide/3.7/2",
    "Distinguish a local authoring error from a proposed change to an already deployed resource.", ["cp-preview"],
    "A Bicep linter reports no findings. The deployment preview still changes network settings. How can both outcomes be valid?",
    "The linter checks configured authoring rules. A preview compares the effective deployment against live resources, which can reveal unrelated changes."
  ],
  [
    "cp-catalog", "3.7", "Self-service environments", "brief/3.7-05",
    "Find the definition, project and environment type behind an existing self-service request.", ["cp-catalog-source","cp-iac-choice"],
    "A curated environment definition appears in an existing project’s catalog. Which controls govern who can provision it and its destination?",
    "The project’s access controls determine who can create environments. Enabled environment types govern the permitted destinations."
  ],
  [
    "cp-catalog-source", "3.7", "Catalog definitions", "investigate/3.7",
    "Follow a developer request back to its reviewed environment definition and authorized project.", ["cp-catalog","cp-iac-choice"],
    "A platform team changes a source-controlled environment definition. What should developers use instead of maintaining separate personal copies of its template?",
    "Use the approved definition exposed through the project’s catalog. Keep the environment type and permissions aligned with the intended destination."
  ],
  [
    "cp-guest-policy", "3.7", "Configuration within the guest", "brief/3.7-04",
    "Distinguish assigning guest settings from defining or previewing the surrounding Azure resources.", ["cp-iac-choice","cp-preview"],
    "A VM resource still matches its Bicep template but a service inside the OS is disabled. Which control should inspect its ongoing state?",
    "Use Azure Machine Configuration to audit the guest setting and configure remediation if authorized. Matching the VM resource alone does not establish guest compliance."
  ],
  [
    "cp-iac-choice", "3.7", "Infrastructure management layers", "investigate/3.7",
    "Match each requirement to resource deployment, self-service provisioning or operating-system configuration.", ["cp-guest-policy","cp-catalog-source","cp-same-source"],
    "A team needs one reviewed VM definition and ongoing checks of an OS setting after deployment. Which controls meet both requirements?",
    "Use the resource template for provisioning and a supported guest configuration assignment to evaluate the setting over time."
  ],
  [
    "cp-same-source", "3.7", "Environment parameter files", "guide/3.7/1",
    "Keep the shared infrastructure declaration in one place and isolate values that vary by environment.", ["cp-using","cp-review-inputs","cp-param-sort"],
    "Staging and production need the same services with different capacities. How can the team keep both layouts consistent while varying capacity?",
    "Supply environment-specific parameters to the same reviewed template and preview each deployment in its proper scope."
  ],
  [
    "cp-whatif-noise", "3.7", "Resolving preview noise", "guide/3.7/3",
    "Compare the actual target ID with the expression that what-if could not resolve.", ["cp-drift","cp-preview-gap"],
    "A what-if preview repeatedly compares a literal endpoint ID with an unresolved reference expression. Which comparison should the reviewer make next?",
    "Resolve the expression and compare the actual values before classifying the difference. Keep unrelated unexpected changes under review."
  ],
  [
    "cp-ignored-resources", "3.7", "Incremental deployments", "review/peer/peer-3.7-b",
    "Separate resources absent from a template from omitted properties of a resource it actually redeploys.", ["cp-drift","cp-preview-gap"],
    "An incremental deployment omits an entire storage account but redeploys a network with one setting absent. What happens to each?",
    "The unmentioned account remains. The network is redeployed and omitted properties can revert to defaults."
  ],
  [
    "cp-preview-gap", "3.7", "What-if coverage limits", "guide/3.7/3",
    "Identify which changes were evaluated and which resources are missing from the preview’s effective coverage.", ["cp-whatif-noise","cp-ignored-resources","cp-preview"],
    "A nested-template expansion limit leaves several planned resources marked Ignore. How should the reviewer restore confidence in the incomplete preview?",
    "Break the preview into manageable scopes or smaller deployments and inspect the parts that were not evaluated."
  ],
  [
    "cp-review-inputs", "3.7", "Approving effective inputs", "investigate/3.7",
    "Follow both the source revision and parameter values to the intended subscription and resource group.", ["cp-preview-order","cp-same-source","cp-preview"],
    "The files have identical hashes, but the job’s target changes from a rehearsal group to production. What evidence must the reviewer refresh?",
    "The what-if result for the actual target scope. A preview compares against the selected environment, so repeat it with the approved files and values."
  ],
  [
    "cp-module-collision", "3.7", "Concurrent module deployment names", "guide/3.9/1",
    "Distinguish a Bicep symbolic identifier from the deployment name Azure records in the target scope.", ["cp-mod-out","cp-module-choice"],
    "Two files deploy a module named `network` at the same time, one to group A and one to group B. Which condition for a nested deployment name collision is absent?",
    "The target scopes differ. The risk arises when concurrent deployments use the same nested deployment name in the same scope."
  ],
  [
    "cp-wind-preview", "3.7", "Unintended access changes", "review/peer/peer-3.7-b",
    "Compare the intended configuration with the omitted properties and defaults used by the proposed deployment.", ["cp-drift","cp-ignored-resources","cp-review-inputs"],
    "A preview shows public access becoming enabled even though the PR description promises only a location label change. What evidence should precede approval?",
    "Identify why the effective configuration changes access, correct unintended settings and inspect a new preview of the intended revision and inputs."
  ],
  [
    "cp-wind-pipeline", "3.7", "Deployment parameter integrity", "guide/3.7/3",
    "Trace the identity of the parameter file alongside the template revision through approval and deployment.", ["cp-review-inputs","cp-preview-order","cp-same-source"],
    "A job reads a mutable variable group after approval and its capacity value differs from the preview. What should be bound to the reviewed commit?",
    "Bind the reviewed effective inputs and target to the revision. Re-run the preview and review any changed values before deployment."
  ],
  [
    "cp-wind-os", "3.7", "Checking post-deployment drift", "brief/3.7-04",
    "Find the guest assignment responsible for maintaining the required machine state after provisioning.", ["cp-guest-policy","cp-iac-choice"],
    "The resource group preview is clean but a security baseline inside an existing VM needs regular evaluation. Where should the team add that check?",
    "Assign a supported Azure Machine Configuration baseline. It can inspect guest state independently of changes to the surrounding resource group."
  ],
  [
    "cp-cache-path", "3.8", "Caching replaceable dependencies", "guide/3.8/2",
    "Identify the package download store and decide how to reconstruct dependencies after a cache miss.", ["cp-cache-inexact","cp-cache-key","cp-cache-artifact"],
    "The npm download cache is empty on a clean worker. Should a correctly designed pipeline still be able to install the locked dependencies?",
    "Yes, with access to the package sources. Keep `npm ci` and use the cache only to avoid repeated downloads."
  ],
  [
    "cp-cache-key", "3.8", "Cache identity", "review/peer/peer-3.8-b",
    "Track the exact key and whether a previous successful job saved an entry under that key.", ["cp-cache-immutable","cp-cache-inexact","cp-cache-scope"],
    "A lockfile’s contents change while its filename stays the same. What should happen to a key that hashes the file?",
    "The key changes. The worker can create a new entry for the new dependency set without modifying the existing cache."
  ],
  [
    "cp-cache-artifact", "3.8", "Required output versus cache", "lab/artifact",
    "Follow the tested build across worker boundaries and decide which files must always be retrievable.", ["cp-new-machine","cp-cache-path","cp-cleanup"],
    "A deployment cannot proceed if the tested ZIP is missing. Where should the build store that ZIP, and what must the project retain?",
    "Publish the exact ZIP as a pipeline artifact and retain the producing run. Cache misses must be survivable."
  ],
  [
    "cp-longest", "3.8", "Pipeline critical path", "lab/parallel",
    "Draw the join time using the slower independent branch and add only the steps outside the overlap.", ["cp-bottleneck","cp-join","cp-job-slots"],
    "Build takes four minutes. Two parallel tests take seven and nine. Release waits for both and takes two. With enough capacity, when does it finish?",
    "Minute 15. Add four for Build, nine for the slower test and two for Release. The seven-minute job overlaps the longer one."
  ],
  [
    "cp-bottleneck", "3.8", "Optimizing elapsed time", "lab/parallel",
    "Find the sequence controlling completion before selecting the task to accelerate.", ["cp-longest","cp-job-slots"],
    "Two checks take 12 and five minutes in parallel. Reducing the five-minute branch to one minute saves how much time at their join?",
    "Zero in this scenario. The join still waits 12 minutes for the other branch. Improve the critical path to reduce elapsed time."
  ],
  [
    "cp-retain-evidence", "3.8", "Keeping release evidence", "investigate/3.8",
    "Identify the specific run and files an auditor will need after normal project retention ends.", ["cp-retention-target","cp-retention-window","cp-cleanup"],
    "A production build has a recognizable name but normal retention ends in 30 days. How can an auditor still access the evidence in a year?",
    "Protect the identified run for the required period or export the evidence to appropriately governed storage."
  ],
  [
    "cp-cleanup", "3.8", "Artifact lifecycle", "guide/3.8/3",
    "Trace which pipeline run owns the release artifact before allowing that run to expire.", ["cp-retain-evidence","cp-retention-window","cp-cache-artifact"],
    "The release dashboard contains a permanent link to a pipeline artifact. What happens to that evidence if its owning run is deleted?",
    "The associated artifact is also removed. Retain the run or store a governed copy before deletion."
  ],
  [
    "cp-flaky", "3.8", "Inconsistent test outcomes", "guide/3.8/4",
    "Compare the failed attempt with a retry on the same revision and preserve evidence from both.", [],
    "A test fails once and passes immediately on unchanged code. What evidence should the team retain and what should it investigate?",
    "Preserve the first failure and investigate timing, shared state and environmental differences. A retry alone cannot prove the underlying cause is gone."
  ],
  [
    "cp-classic", "3.8", "Validating a migration", "brief/3.8-06",
    "Compare the old and new release outputs without having both paths publish to production.", [],
    "Classic and YAML builds produce identical packages. What should happen to the production triggers during the cutover?",
    "Validate the new controls and perform a deliberate trigger handover. Two publishers can duplicate release side effects even with identical artifacts."
  ],
  [
    "cp-failure-trend", "3.8", "Comparing pipeline failure trends", "guide/3.8/1",
    "Match comparable runs across periods and normalize failures by the number of runs.", ["cp-quality-rate"],
    "A service fails 4 of 40 builds in week one and 8 of 160 in week two. How did its failure rate change?",
    "The count doubled but the rate fell from 10% to 5%, an improvement of five percentage points."
  ],
  [
    "cp-cache-inexact", "3.8", "Partial cache hits", "guide/3.8/2",
    "Match the restored entry to its actual key and plan for a clean install under the current lockfile.", ["cp-cache-key","cp-cache-path","cp-cache-immutable"],
    "A restore prefix finds a cache from an older lockfile. How should the install step handle the partial match?",
    "Reuse compatible downloaded data, then reconcile the installation with the current lockfile using `npm ci` for an npm project."
  ],
  [
    "cp-cache-scope", "3.8", "Cache isolation in PRs", "guide/3.8/2",
    "Separate the key used to find a cache from the branch scope permitted to save it.", ["cp-cache-key"],
    "A PR validation run is the only run to cache a new lockfile. Why might the later CI run on main still miss that key?",
    "The PR writes to its intermediate scope. Main can have the same key without access to the entry created under that PR."
  ],
  [
    "cp-cache-immutable", "3.8", "Literal and file key segments", "guide/3.8/2",
    "Identify which key segments are literal values and which should contribute their file contents.", ["cp-cache-key","cp-cache-inexact"],
    "An SDK version stays fixed. Only `packages.lock.json` changes internally. The cache key treats the entire path as a quoted literal. Which segment should change?",
    "Leave the existing lockfile path as a file segment so its contents affect the key. Quote an expanded SDK version when it must remain literal."
  ],
  [
    "cp-retention-target", "3.8", "Eligibility for automatic cleanup", "investigate/3.8",
    "Check age and each protected recent-run count independently before predicting deletion.", ["cp-retention-window","cp-retain-evidence","cp-cleanup"],
    "A project keeps 30 days and the two most recent runs on each protected branch. A 45-day-old run ranks second on its protected branch. Is it still protected?",
    "Yes. It remains within the protected branch’s recent-run count. Every applicable retention condition must permit deletion."
  ],
  [
    "cp-retention-window", "3.8", "Targeted retention leases", "investigate/3.8",
    "Identify which promoted run needs protection and the date from which its evidence period starts.", ["cp-retain-evidence","cp-retention-target","cp-cleanup"],
    "A run is promoted on day 20 and must survive for 90 days after promotion. Through which day should the team protect it?",
    "Protect the identified run through day 110. A lease at promotion can cover the full post-promotion interval."
  ],
  [
    "cp-dock-package", "3.8", "Artifact identity between stages", "lab/artifact",
    "Compare digests at the test and deployment boundaries and keep the original run identity.", ["cp-cache-artifact","cp-image-digest","cp-new-machine"],
    "Test and production both use a file named `site.zip` from the same commit, but their verified digests differ. What evidence should delivery require?",
    "Download the tested run’s named artifact and compare its digest with the recorded test input. A filename or source commit alone cannot identify the bytes."
  ],
  [
    "cp-existing", "3.9", "Referencing a managed resource", "build/bicep",
    "Mark which resources this deployment owns and which must already exist.", ["cp-other-group","cp-lookup-group","cp-implicit"],
    "A referenced storage account is missing from its declared group. What happens when the Bicep deployment evaluates the account’s endpoint?",
    "The lookup can fail. The existing declaration references the account without provisioning it. Verify the name and scope."
  ],
  [
    "cp-other-group", "3.9", "Resource group scope", "build/bicep",
    "Identify the resource’s actual group before deciding where to resolve its symbolic reference.", ["cp-lookup-group","cp-existing"],
    "A shared account lives in rg-data in the application’s subscription. Which Bicep expression identifies the target resource group?",
    "Use `resourceGroup('rg-data')` as the scope and supply the actual resource name. A region can contain resources from many groups."
  ],
  [
    "cp-implicit", "3.9", "Implicit resource dependencies", "guide/3.9/3",
    "Follow a symbolic resource reference to the resource being created earlier in the dependency graph.", ["cp-mod-out","cp-bicep-conditional"],
    "The second of two new resources reads the first resource’s id through a symbolic reference. Can Bicep infer their dependency?",
    "Yes. The reference establishes the dependency. Explicit dependencies are useful when the required ordering would otherwise be invisible."
  ],
  [
    "cp-mod-out", "3.9", "Using a Bicep module output", "investigate/3.9",
    "Trace the module’s symbolic name, its declared output and the property that receives the value.", ["cp-implicit","cp-module-choice"],
    "Module `storage` publishes an output called `endpoint`. A second module needs that value. What expression supplies it and what dependency does it create?",
    "Use `storage.outputs.endpoint`. The consuming module depends on the producing module through the output reference."
  ],
  [
    "cp-module-choice", "3.9", "Reusable Bicep modules", "investigate/3.9",
    "Group a repeated resource topology into a module and define its inputs and outputs.", ["cp-mod-out","cp-same-source","cp-module-collision"],
    "Four sites need the same network with different address ranges. How can one implementation expose the resulting subnet ID to each caller?",
    "Parameterize the shared network module with each range and declare the subnet ID as an output. Read it through the module’s outputs."
  ],
  [
    "cp-param-min", "3.9", "Minimum numeric values", "guide/3.9/1",
    "Identify the input’s type and test values just inside and outside the valid range.", ["cp-param-sort","cp-allowed"],
    "An integer parameter accepts every value from three upward. Why does `@allowed([3])` fail to express that rule?",
    "It allows only the single value 3. Use `@minValue(3)` to accept three and larger valid integers."
  ],
  [
    "cp-param-secure", "3.9", "Sensitive Bicep inputs", "guide/3.9/4",
    "Track the secret beyond its parameter declaration and inspect where it could appear in deployment output.", [],
    "A password parameter uses `@secure()` but a template copies the value into an ordinary output. Which step still exposes the credential?",
    "The ordinary output can reveal it. Avoid emitting credentials and keep sensitive values out of logs even when the input is secure."
  ],
  [
    "cp-allowed", "3.9", "Restricting input choices", "investigate/3.9",
    "Test a correctly sized string with an unsupported value to distinguish length from membership.", ["cp-param-sort","cp-param-min"],
    "Only east and west are permitted. A four-character typo passes the length checks. Which Bicep decorator should reject it?",
    "Use `@allowed` with the supported values. This validates membership in the approved set."
  ],
  [
    "cp-using", "3.9", "Binding parameter files", "guide/3.7/1",
    "Connect the environment’s parameter assignments to the template that defines their names and types.", ["cp-same-source","cp-review-inputs"],
    "A `.bicepparam` file should use the parameter declarations in `app.bicep` beside it. Which statement links the two files?",
    "Use `using './app.bicep'`. The association allows the parameter assignments to be checked against the template."
  ],
  [
    "cp-param-sort", "3.9", "Bicep validation decorators", "review/peer/peer-3.9-b",
    "Separate rules that reject invalid input from descriptions that merely tell the author what is expected.", ["cp-param-min","cp-allowed"],
    "A string must contain at least four characters and a replica count must be at least four. Which minimum applies to each?",
    "Use `@minLength(4)` for the string and `@minValue(4)` for the integer. A description alone cannot enforce either constraint."
  ],
  [
    "cp-bicep-conditional", "3.9", "Conditional child resources", "guide/3.9/3",
    "Distinguish whether a resource exists at all from the order in which resources deploy.", ["cp-skip-null","cp-implicit"],
    "A parent has a deployment condition and the separate child lists it in `dependsOn`. What still tells Bicep to omit the child when the parent is skipped?",
    "Repeat the matching deployment condition on the child. Dependencies express ordering and do not propagate a parent’s condition."
  ],
  [
    "cp-batch-math", "3.9", "Bicep deployment batches", "guide/3.9/3",
    "Draw the dependency between batches and identify the final partial group.", [],
    "A loop creates ten instances in batches of four. Each batch needs three minutes and all members of a batch run concurrently. What is the ideal total duration?",
    "Nine minutes. Run groups of four, four and two sequentially at three minutes per group."
  ],
  [
    "cp-lookup-group", "3.9", "Existing resource lookup", "build/bicep",
    "Combine the referenced resource’s actual name and owning group without redeploying it.", ["cp-existing","cp-other-group"],
    "A Bicep reference uses `existing` with the right account name but defaults to the current group. The account belongs to a different group. What is missing?",
    "Set the reference’s scope to the group that contains the account. The correct name alone cannot fix the wrong deployment scope."
  ],
  [
    "cp-loop-index", "3.9", "Bicep loop indices", "review/peer/peer-3.9-a",
    "Evaluate the values that determine the deployed name and check whether changing the inputs changes that name.", [],
    "The array is `['north', 'west', 'east']`. A Bicep loop binds `(region, i)` and builds names from those values. Which pair is used on the second iteration?",
    "`region` is `west` and `i` is 1. Bicep binds the array item first and its zero-based index second."
  ],
  [
    "cp-skip-null", "3.9", "Accessing skipped resources", "guide/3.9/4",
    "Trace the output on both the enabled and disabled path before reading a resource property.", ["cp-bicep-conditional","cp-mod-out"],
    "A developer suppresses a warning on an output that reads a skipped premium resource. Why can a standard deployment still fail?",
    "Suppressing a warning does not create the missing endpoint. Guard the lookup with a condition and return null on the skipped path."
  ],
  [
    "cp-wind-module", "3.9", "Shared infrastructure topology", "investigate/3.9",
    "Identify the stable resource design and the values each site supplies separately.", ["cp-module-choice","cp-same-source","cp-mod-out"],
    "A fourth site needs a different worker count but the same network and service layout. Where should the count vary?",
    "Supply a validated worker-count parameter to the shared module. Keep the common implementation under one review process."
  ],
  [
    "cp-wind-storage", "3.9", "Existing account in a separate group", "build/bicep",
    "Locate the account’s actual group and use a reference that leaves ownership with its current team.", ["cp-existing","cp-other-group","cp-lookup-group"],
    "A shared account belongs to another group in the same region. How should Bicep look it up while preserving ownership?",
    "Use `existing` with the exact account name and owning resource group scope to reference the shared resource."
  ],
  [
    "cp-wind-validation", "3.9", "Inclusive numeric ranges", "guide/3.9/1",
    "Test both endpoints and one middle value before choosing a pair of numeric decorators.", ["cp-param-min","cp-param-sort","cp-allowed"],
    "A worker count may be any integer from 2 through 8. Will `@allowed([2,8])` accept a proposed value of 5?",
    "No. It lists just two valid values. Use `@minValue(2)` and `@maxValue(8)` for the full inclusive interval."
  ]
]
