export default [
  [
    "cp-promote", "3.1", "Promoting tested packages", "investigate/3.1",
    "Identify the exact package version QA tested and the view production consumers use.", ["cp-feed-map","cp-republish"],
    "The source commit is unchanged but QA tested a specific package version. Why promote that version instead of rebuilding it for production?",
    "Promotion exposes the tested package through the release view. Another build can produce different bytes even from the same commit."
  ],
  [
    "cp-republish", "3.1", "Immutable package versions", "guide/3.1/2",
    "Distinguish a deleted Azure Artifacts package version from an unpublished version number.", ["cp-promote"],
    "A published Azure Artifacts version was removed and its bytes are gone. Which version should the team use for corrected bytes?",
    "Choose an appropriate new version. Every previously published version remains reserved even after removal."
  ],
  [
    "cp-upstream", "3.1", "Saving an upstream package", "brief/3.1-01",
    "Separate the first upstream fetch from subsequent restores of an already saved copy.", ["cp-feed-sources","cp-feed-pipeline","cp-feed-role"],
    "A new public dependency is fetched through an internal Azure Artifacts feed by an authorized build. Why might a later build with only read access succeed?",
    "The feed can save a copy during that first upstream fetch. A Reader can consume the saved version through the same feed."
  ],
  [
    "cp-feed-role", "3.1", "Saving without publishing", "brief/3.1-01",
    "Name the extra operation a first restore needs beyond reading a saved package.", ["cp-feed-pipeline","cp-feed-map","cp-upstream"],
    "The pipeline only needs versions already present in the feed and never saves new upstream versions. What is the lowest sufficient role?",
    "Feed Reader. Collaborator adds the ability to save new upstream copies."
  ],
  [
    "cp-feed-map", "3.1", "Feed access by operation", "investigate/3.1",
    "List which identities need to read, save upstream versions, publish or administer the feed.", ["cp-feed-role","cp-feed-pipeline","cp-promote"],
    "A job must promote a verified version to a view but never administer the feed. Which role should the owner grant?",
    "Feed Publisher can promote packages. Feed Owner would add unnecessary administration rights."
  ],
  [
    "cp-compat", "3.1", "Compatible public additions", "guide/3.1/3",
    "Classify the change to the stable public API before calculating a new version.", ["cp-semver-match","cp-breaking"],
    "Version 4.2.6 gains a public method and fixes a typo without breaking callers. Which normal SemVer version covers both changes?",
    "4.3.0. The compatible API addition calls for a minor increase and resets the patch component."
  ],
  [
    "cp-breaking", "3.1", "Breaking stable contracts", "investigate/3.1",
    "Test the change against a consumer relying on the old documented contract.", ["cp-compat","cp-semver-match"],
    "Version 3.1.7 removes a supported endpoint but adds two new ones. Which normal SemVer release communicates the loss of compatibility?",
    "4.0.0. The breaking change controls the increment even though the release also adds features."
  ],
  [
    "cp-precedence", "3.1", "SemVer prerelease ordering", "guide/3.1/3",
    "Compare the numeric core first and check whether each candidate is still a prerelease.", ["cp-version-race","cp-metadata"],
    "Which is highest under SemVer, 2.0.0-rc.11, 2.0.0-rc.3 or 2.0.0?",
    "2.0.0. Among the prereleases, rc.11 exceeds rc.3 because those parts are numeric. The final outranks both."
  ],
  [
    "cp-metadata", "3.1", "Build metadata and precedence", "guide/3.1/3",
    "Separate trace information after a plus sign from the fields that express release precedence.", ["cp-version-race","cp-precedence"],
    "Do 5.2.1+build.100 and 5.2.1+build.9 have equal precedence under SemVer?",
    "Yes. The metadata can identify a build but cannot increase its rank."
  ],
  [
    "cp-semver-match", "3.1", "Selecting a release increment", "investigate/3.1",
    "Find the most consequential change to the stable API and reset the lower components accordingly.", ["cp-compat","cp-breaking"],
    "Starting at 1.7.3, which normal versions would communicate a compatible correction, a compatible public addition and a breaking removal as independent releases?",
    "1.7.4 for the fix, 1.8.0 for the addition and 2.0.0 for the removal. Each answer starts from the same original version."
  ],
  [
    "cp-feed-sources", "3.1", "Restoring from a retained copy", "guide/3.1/1",
    "Locate the saved version in the feed before relying on the external publisher’s availability.", ["cp-upstream","cp-feed-role","cp-feed-pipeline"],
    "An upstream becomes unavailable. The internal feed saved version 3.1 but never saw 3.2. Assuming no other sources, which exact version can a Reader still restore?",
    "3.1 while its saved copy remains available. The retained version cannot substitute for an exact 3.2 request."
  ],
  [
    "cp-feed-pipeline", "3.1", "First restore permissions", "brief/3.1-01",
    "Identify the build identity and verify which upstream operation its feed role permits.", ["cp-feed-role","cp-feed-map","cp-upstream"],
    "A cross-project build can restore saved public packages as a Reader. What extra permission does it need for a first upstream fetch?",
    "A first fetch needs permission to save from upstream. Feed and Upstream Reader, also called Collaborator, adds that capability."
  ],
  [
    "cp-packages-scope", "3.1", "GitHub package access", "review/peer/peer-3.1-a",
    "Check the registry’s access model and the requesting repository’s Actions access before testing its token.", ["cp-token-narrow","cp-token"],
    "A workflow token grants packages read, but its repo has no Actions access to a private granular package. Can the token grant alone make the download work?",
    "No. The package must also permit that repository’s workflows to access it. Check both the package grant and the job’s token scope."
  ],
  [
    "cp-calver", "3.1", "Calendar version rollover", "brief/3.1-04",
    "Read the team’s stated month format and reset rule before advancing its counter.", [],
    "A team uses `YYYY.0M.MICRO` and starts MICRO at zero every month. What is its second release in March 2027?",
    "2027.03.1. March uses the padded month 03 and its first release used counter zero. This convention alone says nothing about API compatibility."
  ],
  [
    "cp-version-race", "3.1", "SemVer interval boundaries", "guide/3.1/3",
    "Check both ends of a version interval and remove build metadata before ranking candidates.", ["cp-precedence","cp-metadata"],
    "Which of 3.0.0-rc.4.1 and 3.0.0+trial lies strictly above 3.0.0-rc.4 but below 3.0.0?",
    "Only 3.0.0-rc.4.1. Its longer prerelease list wins after the shared prefix. The metadata version ties the final release."
  ],
  [
    "cp-rail-version", "3.1", "Compatible SDK patches", "investigate/3.1",
    "Test whether the public contract changed or the implementation simply started honoring it.", ["cp-compat","cp-breaking","cp-semver-match"],
    "A stable 7.4.9 library corrects a documented calculation without changing public behavior elsewhere. Which normal SemVer release follows?",
    "`7.4.10`. A compatible correction increments the patch component. That component is an integer and can grow beyond one digit."
  ],
  [
    "cp-failed-tests", "3.2", "Failed assertions in a report", "lab/results",
    "Check whether a result file exists, then decide which contents must make the task fail.", ["cp-no-test-file","cp-test-publish-pair","cp-lost-results"],
    "JUnit XML contains failures and the runner returned zero. Why did `failTaskOnMissingResultsFile` alone let this through?",
    "A file was found. Enable `failTaskOnFailedTests` so recorded failures affect the publisher’s result."
  ],
  [
    "cp-no-test-file", "3.2", "Missing result files", "lab/results",
    "Run the case where the publication pattern matches nothing and inspect the resulting status.", ["cp-failed-tests","cp-test-publish-pair","cp-lost-results"],
    "A folder was renamed and the publisher finds zero XML files. What setting should catch future missing evidence after the path is fixed?",
    "Enable `failTaskOnMissingResultsFile`. A check for failed tests only works when there are results to inspect."
  ],
  [
    "cp-publish-condition", "3.2", "Publish after failed tests", "compare/condition",
    "List success, failure and cancellation separately before selecting a publishing condition.", ["cp-failed-tests","cp-report-order","cp-condition-regression"],
    "In a running job, the team now wants to attempt cleanup even on cancellation. Which condition is broader than `succeededOrFailed()`?",
    "`always()` also permits an attempt during cancellation. A skipped parent or terminated agent can still prevent the step from running."
  ],
  [
    "cp-coverage-file", "3.2", "Publishing measured coverage", "guide/3.2/3",
    "Identify which output counts tests and which output measures exercised code.", ["cp-coverage-empty","cp-coverage-gate","cp-coverage-delta"],
    "The build has TRX data and a Cobertura XML file. Which should supply line coverage to `PublishCodeCoverageResults@2`?",
    "Use the Cobertura report as the coverage summary input. The TRX file supplies test outcomes to the test-results publisher."
  ],
  [
    "cp-report-order", "3.2", "Evidence before evaluation", "investigate/3.2",
    "Follow the runner output through publication to the acceptance check that reads it.", ["cp-publish-condition","cp-failed-tests","cp-lost-results"],
    "Tests failed and wrote a valid report. A gate queries the published test run. What must happen before the gate can evaluate those failures?",
    "Publish the report even after the runner fails. Make the gate wait for that publication and preserve the original failure."
  ],
  [
    "cp-test-scope", "3.2", "Matching tests to risk", "guide/3.2/1",
    "Name the boundary under test and the load it must sustain before selecting a suite.", ["cp-traffic","cp-load-threshold"],
    "A fare calculation passes isolated tests but writes the wrong decimal precision into a real database. Which test scope should catch that interaction?",
    "An integration test crossing the persistence boundary can exercise the real serialization and storage behavior."
  ],
  [
    "cp-load-threshold", "3.2", "Strict performance limits", "review/peer/peer-3.2-b",
    "Compare both latency and failures with the exact operator used in each criterion.", ["cp-traffic"],
    "A gate requires p95 below 500 ms and errors at most 1%. A run reports 500 ms and 1%. Which condition does it fail?",
    "Exactly 1% meets the inclusive error limit, but 500 ms fails the strict latency limit."
  ],
  [
    "cp-traffic", "3.2", "Sustained demand", "review/peer/peer-3.2-b",
    "Choose a representative load and examine latency and errors for the endpoint that matters.", ["cp-test-scope","cp-load-threshold"],
    "The expected load is 12,000 requests per minute, evenly distributed. What average request rate should the load test sustain?",
    "200 requests per second. Measure response time and errors under that load. The arrival rate alone does not determine concurrent users."
  ],
  [
    "cp-enforce-check", "3.2", "Approval ownership", "lab/approval",
    "Locate the protected resource that the deployment stage must consume and identify who administers its checks.", ["cp-protected-input","cp-file-boundary"],
    "An environment has an approval check. A new stage uses a different, unprotected environment. Why might the original reviewer never receive a request?",
    "Checks apply to the resources a stage actually uses. Protect the required environment and restrict other paths to the production target."
  ],
  [
    "cp-coverage-empty", "3.2", "Missing coverage evidence", "guide/3.2/3",
    "Trace the coverage file path from measurement to publication and decide how to handle an empty result.", ["cp-coverage-file","cp-coverage-gate"],
    "The coverage report moves into a different folder. What two concerns should `PublishCodeCoverageResults@2` address?",
    "Point `summaryFileLocation` at the new output and enable `failIfCoverageEmpty` so missing evidence fails the task."
  ],
  [
    "cp-lost-results", "3.2", "Upload failure versus test failure", "lab/results",
    "Separate result contents from the question of whether the report reached Azure DevOps.", ["cp-no-test-file","cp-failed-tests","cp-test-publish-pair"],
    "The XML exists and every test passes. The publishing API rejects the upload. Which `PublishTestResults@2` setting covers that separate failure?",
    "Enable `failTaskOnFailureToPublishResults`. The missing-file and failed-test checks concern different evidence."
  ],
  [
    "cp-result-merge", "3.2", "Grouping test reports", "guide/3.2/2",
    "Count the files matched by each publication task before predicting the number of test runs.", [],
    "One `PublishTestResults@2` task matches 101 valid files with `mergeTestResults` false. Will the task still merge them under the documented rule?",
    "Yes. More than 100 files triggers merging. Split the inputs into smaller nonoverlapping task invocations if the run identities must remain separate."
  ],
  [
    "cp-test-publish-pair", "3.2", "Enforcing evidence and outcomes", "lab/results",
    "Test a missing report and a report full of failures as two different cases.", ["cp-failed-tests","cp-no-test-file","cp-lost-results"],
    "A job rejects failed tests and missing files. If the file exists and passes but the upload fails, which additional setting makes that a failed task?",
    "Enable `failTaskOnFailureToPublishResults`. Neither existing check verifies a successful upload."
  ],
  [
    "cp-coverage-gate", "3.2", "Required diff coverage", "investigate/3.2",
    "Identify the exact reported status the target branch should require in addition to the build.", ["cp-coverage-delta","cp-coverage-empty","cp-validation"],
    "A .NET build passes while its independent diff-coverage status fails. Which branch policy enforces that second result?",
    "Make the reported coverage status required on the target branch to enforce that separate condition."
  ],
  [
    "cp-coverage-delta", "3.2", "Diff coverage across files", "guide/3.2/3",
    "Sum changed executable lines and covered changed lines before applying the threshold.", ["cp-coverage-gate","cp-cohort"],
    "File A covers 9 of 10 changed lines and file B covers 51 of 90. How many more changed lines need coverage to reach 80% across both?",
    "Twenty. There are 60 covered lines out of 100 and the gate requires 80. The two file percentages have different weights."
  ],
  [
    "cp-dock-report", "3.2", "Test evidence on a green runner", "lab/results",
    "Set separate policies for absent XML and assertions that failed inside a valid report.", ["cp-failed-tests","cp-no-test-file","cp-test-publish-pair"],
    "The runner exits zero on an assertion failure and its output file exists. Which single setting catches this specific failure, and what catches a future missing file?",
    "`failTaskOnFailedTests` catches the failed assertion. `failTaskOnMissingResultsFile` rejects a run with no matching report."
  ],
  [
    "cp-pool-capacity", "3.3", "Immediate job capacity", "compare/capacity",
    "Count ready jobs, eligible idle agents and available parallel job slots separately.", ["cp-job-slots","cp-job-utilization","cp-parallel-price"],
    "Six jobs are ready, five suitable agents are idle and only two parallel slots are free. How many agent jobs can start now?",
    "Two. The tightest of the three limits controls the initial wave."
  ],
  [
    "cp-private-agent", "3.3", "Private network reachability", "brief/3.3-04",
    "Find the exact agent running the test and verify its network route and DNS access to the private target.", [],
    "A build identity has the correct database grants, but the job’s agent cannot resolve the private hostname. What should the team repair first?",
    "Place the job on an authorized worker with working private DNS and a route to the database. Check authorization after connectivity."
  ],
  [
    "cp-capability", "3.3", "Agent demands", "compare/capacity",
    "Match each job demand against one worker’s advertised capabilities before checking available parallelism.", ["cp-eligible","cp-agent-old","cp-parallel-price"],
    "Five parallel slots are free, but no available worker advertises the required compiler. How many of these compiler jobs can start?",
    "None. Install and register the capability on suitable agents or use an eligible pool. Parallel slots alone cannot supply the tool."
  ],
  [
    "cp-new-machine", "3.3", "Fresh hosted agents", "lab/artifact",
    "Track the exact file produced by the first job and how the next worker obtains it.", ["cp-cache-artifact"],
    "Both Azure jobs use the same hosted image and the second depends on the first. How should the second obtain the ZIP generated in the first job?",
    "Publish the ZIP as an artifact and download it on the next worker. The dependency controls order without transferring the workspace."
  ],
  [
    "cp-eligible", "3.3", "Matching every demand", "investigate/3.3",
    "Filter the worker list by each requirement in turn, then check whether the survivors are idle.", ["cp-capability","cp-parallel-price","cp-agent-old"],
    "The only Linux agent with `ToolX` is busy. An idle Linux worker lacks `ToolX` and an idle Windows worker has it. Can a job requiring both Linux and `ToolX` start now?",
    "No. One idle worker must meet every demand. Capabilities on different machines do not combine."
  ],
  [
    "cp-labels", "3.3", "GitHub runner label matching", "guide/3.3/2",
    "Test the complete runs-on label set against each individual runner.", ["cp-eligible","cp-capability"],
    "A self-hosted job requires linux, x64 and gpu labels. Two runners have linux and x64, while another has only gpu. Which can accept the job?",
    "None. A single authorized runner must carry every required label."
  ],
  [
    "cp-platform", "3.3", "Workflow discovery", "build/workflow",
    "Locate the GitHub workflow file and identify the event that invokes its jobs.", [],
    "A repository contains a reusable local action under `tools/actions`. What must call it for GitHub to run it on pull requests?",
    "Subscribe a workflow under `.github/workflows` to the PR event. Check out the repository before invoking the local action from the job."
  ],
  [
    "cp-runner-maintenance", "3.3", "Self-hosted runner upkeep", "brief/3.3-04",
    "Choose what belongs in the worker image and which files or state should survive between jobs.", ["cp-agent-old"],
    "The runner application updates itself on a persistent host. Who is responsible for OS patches and cleaning up previous job files?",
    "The team must manage the host, tools and workspace hygiene or provision fresh workers."
  ],
  [
    "cp-github-app", "3.3", "Azure Pipelines and GitHub", "brief/3.3-03",
    "Verify which repositories the integration can access, then check the target branch’s required status.", [],
    "A GitHub App installation covers only the web repository. A new worker repository has identical validation YAML. What should the administrator check first?",
    "Confirm the Azure Pipelines GitHub App is authorized for the new repository. Identical files do not extend an installation’s repository access."
  ],
  [
    "cp-job-slots", "3.3", "Parallel job waves", "lab/parallel",
    "Sketch the jobs ready at each moment and apply the concurrency limit before adding durations.", ["cp-pool-capacity","cp-job-utilization","cp-matrix-time"],
    "Seven independent jobs each take four minutes. Three parallel slots and seven eligible agents are available. How soon can all jobs finish without overhead?",
    "Twelve minutes. The first two waves finish three jobs each and the last wave handles one."
  ],
  [
    "cp-parallel-price", "3.3", "Capacity or missing software", "compare/capacity",
    "Find the binding limit before spending money on additional parallel jobs.", ["cp-capability","cp-eligible","cp-pool-capacity"],
    "Three slots are free, two workers meet both demands and a third lacks only a required SDK. What change enables three concurrent jobs without purchasing a slot?",
    "Equip the third worker with the SDK and ensure the agent advertises the capability. The organization already has sufficient slots."
  ],
  [
    "cp-agent-old", "3.3", "Refreshing advertised capabilities", "investigate/3.3",
    "Compare what is installed on the host with what the scheduler can see before assigning work.", ["cp-capability","cp-eligible"],
    "A job demands a newly installed tool, but the scheduler still sees an old capability list. What should the administrator do before trying to run a script in that job?",
    "Restart the agent to refresh its detected capabilities. Verify the demand now matches so the scheduler can actually assign the job."
  ],
  [
    "cp-job-utilization", "3.3", "Shared parallel slots", "compare/capacity",
    "Draw the time at which each occupied slot becomes free across all runs.", ["cp-job-slots","cp-pool-capacity","cp-matrix-time"],
    "Two organizational slots are busy until minutes 6 and 10. Another job arrives at minute 4 and has an idle compatible agent. How long must it wait at minimum?",
    "Two minutes. The first slot becomes available at minute 6, even though a matching agent was already idle."
  ],
  [
    "cp-matrix-finish", "3.3", "Matrix cancellation policy", "lab/gh-status",
    "Separate continuing after a failure from the status the failed test should report.", [],
    "All GitHub matrix rows must complete and any failed row must fail the workflow. Which cancellation policy and error behavior meet both goals?",
    "Set `strategy.fail-fast` to `false` so siblings can finish. Leave `continue-on-error` off for every row so each failure counts."
  ],
  [
    "cp-matrix-time", "3.3", "Matrix concurrency limits", "lab/parallel",
    "Count the jobs and lay them out in waves under the actual concurrency cap.", ["cp-matrix","cp-job-slots","cp-job-utilization"],
    "A GitHub matrix has nine independent combinations. Each takes five minutes. With enough runners and `max-parallel` set to four, how long is the shortest run?",
    "Fifteen minutes without overhead. Four jobs run in each of the first two waves and the final job needs a third wave."
  ]
]
