export default [
  [
    "p01", "3.4", "Azure variable timing", "timing",
    "Trace the template value and the macro each time the agent reaches a task.", ["cp-expression-time","cp-runtime-structure"],
    "The Azure variable `track` starts as blue. Step 1 sets it to green, step 2 to red. What do `${{ variables.track }}` and `$(track)` print in step 3?",
    "`blue` and `red`. The template captured blue when Azure compiled the plan. The macro reads the most recent value before step 3."
  ],
  [
    "p02", "1.2", "Current and past states", "review/peer/peer-1.2-a",
    "Try the past and present state tests below, then compare them with a rolling date filter in Boards.", [],
    "A bug moved from New to Resolved to Closed. Does it match `State Was Ever Resolved AND State = Active`?",
    "No. It meets the history test but fails the present-state test. A later move back to Active would change the result."
  ],
  [
    "p03", "2.1", "Independent approvals", "guide/2.1/2",
    "Separate who may count toward review from how many votes the branch needs.", ["cp-author-vote"],
    "Mai opens a PR and pushes its latest commit. Both roles are barred from approval. Ravi and Sam vote yes. Is a two-person minimum met?",
    "Yes, for this policy. Neither voter is Mai. Two restrictions on the same person still leave two eligible votes."
  ],
  [
    "p04", "3.2", "GitHub matrix failures", "lab/gh-status",
    "Inspect what a tolerated failure does to a step’s result, then distinguish that from cancelling other matrix jobs.", ["cp-matrix-finish"],
    "The beta suite must now pass like the others. All suites must finish even if one fails. Which matrix failure settings meet the new requirement?",
    "Remove the beta job’s `continue-on-error` exception. Keep `fail-fast: false` so another failure cannot cut the test run short."
  ],
  [
    "p05", "3.4", "Pipeline completion filters", "review/peer/peer-3.4-b",
    "Read the conditions beneath a pipeline resource trigger and predict which upstream event is enough.", [],
    "One main run has tags `Signed`, `Tested` and `Docs`. Another has `Signed` and `Docs`. The completion trigger requires main, `Signed` and `Tested`. Which starts the consumer?",
    "Only the first. Both trigger tags are required. The extra Docs tag does not block a match."
  ],
  [
    "p06", "3.5", "App Service traffic allocation", "compare/rollout",
    "Decide when to route a share of traffic and when to swap the version serving production.", [],
    "A fresh session is routed to staging and keeps its routing cookie for 99 more requests. How many independent initial routing decisions did you observe?",
    "One. All 99 later requests reuse the same assignment. Use many fresh sessions to evaluate an allocation."
  ],
  [
    "p07", "3.6", "Deployment lifecycle inputs", "lab/artifact",
    "Trace the deployment inputs that must reach the agent before a particular hook starts.", ["cp-lifecycle","cp-deployment-job"],
    "A `preDeploy` check now uses a preinstalled tool and only reads the site artifact. Which can you omit, repository checkout or artifact download?",
    "Omit the checkout. Download the site artifact explicitly in `preDeploy` because automatic artifact download belongs to `deploy`."
  ],
  [
    "p08", "4.2", "GitHub secret read times", "review/peer/peer-4.2-b",
    "Compare the scope that wins a name collision with the time at which each GitHub secret is read.", [],
    "A repository secret and a different environment secret both rotate at 09:10. A run queues at 09:15 and its job starts at 09:30. Which versions does it read if the rotations have propagated?",
    "Both new versions. The repository read at queue time and the environment read at job start now both occur after rotation."
  ],
  [
    "p09", "4.3", "Dependabot update destinations", "review/peer/peer-4.3-a",
    "Separate Dependabot’s scheduled version updates from its response to a security advisory.", ["cp-advisory"],
    "The team removes Dependabot’s `target-branch`. With main as the default branch, where do scheduled version updates and security fixes now land?",
    "Both target main. A custom version-update destination was the reason their base branches differed."
  ],
  [
    "p10", "5.2", "Latest event per group", "build/kql",
    "Rebuild the grouping and aggregation steps, then name the extra fields you need from one event.", ["cp-kql-group","cp-kql-order"],
    "A service returns 500 at 10:00 and 200 at 10:05. Which code should summarize `arg_max(TimeGenerated, Code)` by Service return?",
    "200. The winning timestamp selects its entire event, including its code. Maximizing Code independently would return 500 from the earlier event."
  ]
]
