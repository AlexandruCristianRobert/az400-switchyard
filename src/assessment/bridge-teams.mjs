// Stable objective IDs let the learning map attach each worked example to its practice.
export const bridgeTeams = [
  {
    id: "1.1-02",
    title: "Keep the right issue replies",
    example: "GitHub inbox filters select the reason a notification arrived. If someone assigns you a refund issue, reason:assign finds it. Marking it read clears the unread flag. Unsubscribing stops routine replies until something such as a new @mention draws you back in.",
    task: "Mira needs only direct mentions in her inbox. For issue 42, decide which follow-up would go missing if she unsubscribed before it arrived.",
    exhibit: [
      "Mira belongs to @switchyard/maps.",
      "Issue 40   assigned to Mira",
      "Issue 41   “@switchyard/maps, check the trail.”",
      "Issue 42   “@mira, can you reproduce this?”",
      "Each possible follow-up below is the first reply."
    ].join('\n'),
    fields: [
      {
        label: "Which inbox filter finds direct calls to Mira?",
        options: ["reason:team-mention", "reason:mention", "reason:assign"],
        correct: 1,
        feedback: [
          "That finds calls to a group that includes Mira, such as the maps team on issue 41.",
          "A direct @mira notification has the mention reason, even when Mira also belongs to a team.",
          "That finds updates on assigned work, such as issue 40. An assignment can arrive without a personal mention."
        ]
      },
      {
        label: "Which first reply would an unsubscribe normally silence?",
        options: [
          "“@mira, here is the trace.”",
          "“@switchyard/maps, help us test.”",
          "“Reproduced on the winter map.”"
        ],
        correct: 2,
        feedback: [
          "A fresh personal mention can bring Mira back into the conversation.",
          "Mentioning her team can bring Mira back even when her own handle is absent.",
          "This ordinary reply contains no new mention or review request to restart notifications."
        ]
      }
    ],
    rule: "Filter by the reason you were notified, and stay subscribed when an untagged reply matters.",
    source: {
      label: "GitHub Docs · Triage and filter inbox notifications",
      url: "https://docs.github.com/en/subscriptions-and-notifications/how-tos/viewing-and-triaging-notifications/managing-notifications-from-your-inbox"
    }
  },
  {
    id: "1.2-03",
    title: "Time a reviewer’s queue",
    example: "Azure Repos can filter pull requests by author or by reviewer. A reviewer filter still includes work that already has a response. For a request sent at 09:00 and first answered by a person at 09:40, the review wait is 40 minutes. A passing build at 09:08 does not end that wait.",
    task: "List active pull requests assigned to Lee for review. Then measure how long PR 83 has waited for a human response to the request.",
    exhibit: [
      "az repos pr list --status active ___",
      "Current time   14:15 UTC",
      "PR 83 · active · author sam@example.org",
      "09:45  Ready for review",
      "10:20  Reviewer lee@example.org added",
      "11:10  Build bot posts success",
      "Human reviews   none"
    ].join('\n'),
    fields: [
      {
        label: "Which option completes the command?",
        options: ["--creator lee@example.org", "--creator sam@example.org", "--reviewer lee@example.org"],
        correct: 2,
        feedback: [
          "This lists work Lee authored. Sam wrote PR 83.",
          "This finds Sam’s work for every reviewer and misses requests from other authors to Lee.",
          "Filtering by Lee as reviewer keeps requests regardless of who wrote them."
        ]
      },
      {
        label: "How long has this request been waiting?",
        options: ["3 h 55 min", "4 h 30 min", "50 min"],
        correct: 0,
        feedback: [
          "Lee was asked at 10:20. With no human response yet, measure up to 14:15.",
          "This starts when the change was ready, 35 minutes before Lee was asked.",
          "This stops at the build bot’s reply. The requested human review is still pending."
        ]
      }
    ],
    rule: "Filter by reviewer, then measure from the review request to the first qualifying response or the current time.",
    source: {
      label: "Microsoft Learn · Filter pull requests in Azure Repos",
      url: "https://learn.microsoft.com/en-us/azure/devops/repos/git/view-pull-requests?view=azure-devops"
    }
  },
  {
    id: "1.2-04",
    title: "Scope a test trend",
    example: "Filter TestResultsDaily before grouping by day. In OData, eq means equal, ge includes the start date and lt excludes the end date. Microsoft’s sample adds NotImpacted to passes and removes NotExecuted from the total. For 10 results, 6 passes, 1 not impacted and 2 not executed, that gives 7/8.",
    task: "Report only FareLock in the Tickets CI build for November 2026. Fill the three query values and compute the sample pass rate for the day shown.",
    exhibit: [
      "TestResultsDaily · OData filter before daily grouping",
      "Pipeline/PipelineName eq '___'",
      "and Test/TestName eq '___'",
      "and Workflow eq 'Build'",
      "and Date/Date ge 2026-11-01Z and Date/Date lt ___",
      "",
      "18 Nov · Total 25 · Pass 16 · Fail 2",
      "NotImpacted 2 · NotExecuted 5"
    ].join('\n'),
    fields: [
      {
        label: "Which pipeline, test and upper date fit the filter?",
        options: [
          "Tickets CI / FareLock / 2026-12-01Z",
          "Tickets CI / FareLock / 2026-11-30Z",
          "FareLock / Tickets CI / 2026-12-01Z"
        ],
        correct: 0,
        feedback: [
          "The first excluded date is 1 December, so all of 30 November remains in scope.",
          "The lt comparison excludes its boundary, dropping 30 November entirely.",
          "The dates fit, but the test and pipeline names are in the opposite fields."
        ]
      },
      {
        label: "What rate should the chart show on 18 November?",
        options: ["16 / 20 = 80%", "18 / 20 = 90%", "18 / 25 = 72%"],
        correct: 1,
        feedback: [
          "The denominator excludes the skipped results, but the numerator omits two not-impacted results.",
          "Use 16 passes plus 2 not impacted over 25 results minus 5 not executed.",
          "This keeps all five not-executed results in the denominator, lowering the reported rate."
        ]
      }
    ],
    rule: "Scope the test and reporting window first, then apply the report’s defined numerator and denominator.",
    source: {
      label: "Microsoft Learn · Analytics query for a test pass trend",
      url: "https://learn.microsoft.com/en-us/azure/devops/report/powerbi/sample-test-analytics-pass-rate-trend-test?view=azure-devops"
    }
  },
  {
    id: "1.2-05",
    title: "Count affected repositories",
    example: "GitHub security overview can filter by tool and period. Code scanning finds problems in source. Dependabot reports vulnerable dependencies. Count each affected repository once when measuring reach. Three open code alerts in maps and one in signs affect two repositories.",
    task: "Compare all repositories with open alerts against those with open dependency alerts first raised in November. Use this snapshot of GitHub alerts.",
    exhibit: [
      "30 Nov 2026 · one row per alert",
      "Repository  Tool            Opened  State",
      "guide       Dependabot      Nov 01  Open",
      "guide       Dependabot      Nov 03  Open",
      "planner     Code scanning   Nov 06  Open",
      "tickets     Dependabot      Oct 24  Open",
      "search      Dependabot      Nov 18  Fixed",
      "passes      Dependabot      Nov 16  Open"
    ].join('\n'),
    fields: [
      {
        label: "Within open alerts, which tool and opening dates fit?",
        options: ["Code scanning / 1–30 Nov", "Dependabot / 1–30 Nov", "Dependabot / 1 Oct–30 Nov"],
        correct: 1,
        feedback: [
          "Code scanning selects the planner finding. The dependency alerts here come from Dependabot.",
          "This selects dependency findings first raised during the requested month.",
          "This wider period also retains the old finding in tickets."
        ]
      },
      {
        label: "How many distinct repositories are affected before and after?",
        options: ["4 before, 2 after", "5 before, 3 after", "4 before, 3 after"],
        correct: 0,
        feedback: [
          "The open list starts with guide, planner, tickets and passes. Only guide and passes survive both filters.",
          "Those are counts of open alerts. The two guide rows represent a single affected repository.",
          "Check the tool, month and state together. The search alert was fixed and tickets opened in October."
        ]
      }
    ],
    rule: "Filter open alerts by the requested tool and period, then count distinct repository names to measure reach.",
    source: {
      label: "GitHub Docs · Filter security overview insights",
      url: "https://docs.github.com/en/code-security/how-tos/view-and-interpret-data/analyze-organization-data/viewing-security-insights"
    }
  },
  {
    id: "1.2-06",
    title: "Separate deployments from alerts",
    example: "In Kusto, “summarize … by rollout” gives one row per rollout. Keep the highest repair flag for each rollout, so even eight urgent alerts count as one failure. If one of five production deployments needed an urgent rollback, the change fail rate is 1/5.",
    task: "Report deployment frequency and change fail rate for one week. Complete the Kusto query so repeated signals for one deployment cannot inflate either count.",
    exhibit: [
      "urgent = 1 when immediate repair was needed",
      "env   deploy   signal      urgent",
      "prod  A        healthy       0",
      "prod  B        timeout       1",
      "prod  B        errors        1",
      "prod  B        latency       1",
      "prod  C        healthy       0",
      "prod  D        healthy       0",
      "test  E        timeout       1",
      "",
      "Runs | where env == \"prod\"",
      "| ___",
      "| summarize releases=count(), failed=sum(hit)"
    ].join('\n'),
    fields: [
      {
        label: "Which grouping produces one yes-or-no flag per deployment?",
        options: [
          "summarize hit=sum(urgent) by deploy",
          "summarize hit=max(urgent) by deploy, signal",
          "summarize hit=max(urgent) by deploy"
        ],
        correct: 2,
        feedback: [
          "Summing signals gives B a value of 3, so one deployment would count as three failures.",
          "Keeping signal in the grouping leaves three separate rows for B.",
          "The largest flag is 1 when any signal marks urgent repair. Each deployment contributes one row."
        ]
      },
      {
        label: "Which weekly figures belong on the report?",
        options: [
          "6 deployments, 50% failure rate",
          "4 deployments, 75% failure rate",
          "4 deployments, 25% failure rate"
        ],
        correct: 2,
        feedback: [
          "These are counts of production signal rows. Three of the six rows belong to B.",
          "The denominator is correct, but all three urgent signals came from the same rollout.",
          "A through D went to production. Only B needed immediate intervention."
        ]
      }
    ],
    rule: "Divide the number of production deployments needing immediate intervention by the total number of production deployments.",
    source: {
      label: "DORA · Deployment frequency and change fail rate",
      url: "https://dora.dev/guides/dora-metrics/"
    }
  },
  {
    id: "1.2-07",
    title: "Stop the recovery clock",
    example: "Mean time to recover measures the average interval from detecting a failure to restoring service. If monitoring detects a failure at 08:10, service returns at 08:25 and the ticket closes at 09:00, recovery took 15 minutes. Measure each incident before averaging.",
    task: "Compare recovery by service. All incidents happened on the same day. Choose the timestamps and the calculation that give each incident equal weight within its service.",
    exhibit: [
      "Incident  Service   Detected  Ack    Restored  Closed",
      "21        Maps      09:00     09:05  09:30     09:45",
      "22        Maps      10:00     10:02  10:10     10:30",
      "23        Search    11:20     11:24  11:35     12:00",
      "Ack = a person acknowledged the alert."
    ].join('\n'),
    fields: [
      {
        label: "Which interval belongs in each incident row?",
        options: ["Restored minus Detected", "Restored minus Ack", "Closed minus Detected"],
        correct: 0,
        feedback: [
          "This starts when the failure is detected and stops when the service works again.",
          "Starting at acknowledgement omits the time users waited for someone to respond.",
          "Closing the ticket includes administrative work after the service recovered."
        ]
      },
      {
        label: "Which summary answers the service comparison?",
        options: [
          "Sum by service · Maps 40 min, Search 15 min",
          "Maximum by service · Maps 30 min, Search 15 min",
          "Mean by service · Maps 20 min, Search 15 min"
        ],
        correct: 2,
        feedback: [
          "This reports total recovery minutes. Maps has twice as many incidents as Search.",
          "This selects each service’s slowest incident and discards the faster Maps recovery.",
          "Maps averages 30 and 10 minutes. Search has a single 15-minute recovery."
        ]
      }
    ],
    rule: "Compute one detection-to-restoration duration per incident and average those durations within each comparison group.",
    source: {
      label: "Microsoft Learn · Define reliability and recovery measures",
      url: "https://learn.microsoft.com/en-us/azure/well-architected/reliability/metrics"
    }
  },
  {
    id: "1.3-01",
    title: "Repair a wiki handoff",
    example: "On an Azure DevOps wiki Welcome page, [Help](Help.md) opens a nearby Markdown file. Put Mermaid in a supported block and use graph for a flow diagram. For example, graph TD lays out a booking check above its accept and reject branches. Preview in the wiki because Mermaid support varies.",
    task: "Fix the release Welcome page. The text link should open the rollback runbook. The decision should point to both outcomes from left to right.",
    exhibit: [
      "Git repository root",
      "  Welcome.md",
      "  Operations/Undo.md",
      "",
      "Welcome.md",
      "___",
      "::: mermaid",
      "___",
      "  Check{Tests pass} -->|Yes| Ship",
      "  Check -->|No| Repair",
      ":::"
    ].join('\n'),
    fields: [
      {
        label: "What belongs in the link slot?",
        options: ["[Rollback](Undo.md)", "![Rollback](Operations/Undo.md)", "[Rollback](Operations/Undo.md)"],
        correct: 2,
        feedback: [
          "This looks beside Welcome.md. The file lives inside Operations.",
          "The exclamation mark asks Markdown to embed an image where a text link is needed.",
          "The path follows the folder from the Welcome page to the existing Markdown file."
        ]
      },
      {
        label: "Which Mermaid line gives the supported orientation?",
        options: ["flowchart LR", "graph LR", "graph TD"],
        correct: 1,
        feedback: [
          "Azure DevOps wiki documents a limitation on the flowchart keyword. Use graph in this renderer.",
          "LR lays out the decision and its two paths from left to right using supported graph syntax.",
          "TD would place the decision above its branches instead of to their left."
        ]
      }
    ],
    rule: "Resolve links from the page’s actual location and preview both branches in the destination wiki.",
    source: {
      label: "Microsoft Learn · Azure DevOps Markdown and Mermaid syntax",
      url: "https://learn.microsoft.com/en-us/azure/devops/project/wiki/markdown-guidance?view=azure-devops"
    }
  },
  {
    id: "1.3-03",
    title: "Ship the API document",
    example: "An OpenAPI document describes operations and schemas. One example response covers much less. In a .NET 10 API, Microsoft.Extensions.ApiDescription.Server can generate the document during compilation. A project named Fares with the default v1 document produces obj/Fares.json. Archive that run’s file with its release.",
    task: "The Guide service must ship its complete API description without starting a public endpoint. Complete the Azure Pipelines steps for a clean agent.",
    exhibit: [
      "Project at repository root   Guide.csproj",
      "OpenAPI registration         AddOpenApi(), v1",
      "Build generator              Microsoft.Extensions.ApiDescription.Server",
      "Release input                artifact named contract",
      "",
      "steps:",
      "- script: ___",
      "- publish: ___",
      "  artifact: contract"
    ].join('\n'),
    fields: [
      {
        label: "Which command runs the configured generation step?",
        options: ["dotnet build Guide.csproj", "dotnet restore Guide.csproj", "dotnet run --no-build"],
        correct: 0,
        feedback: [
          "Building this configured project runs the document generator and produces the JSON file.",
          "Restore prepares dependencies. The build target that creates the contract has yet to run.",
          "A clean agent has no compiled service to run, and this command explicitly skips building it."
        ]
      },
      {
        label: "Which file should the publish step select?",
        options: ["obj/Guide.json", "obj/project.assets.json", "samples/guide-response.json"],
        correct: 0,
        feedback: [
          "The default document uses the project name. This run’s contract can travel with the release.",
          "That JSON describes restored project dependencies. It cannot describe the service’s HTTP operations.",
          "A sample payload shows one response shape and omits the other operations and schemas."
        ]
      }
    ],
    rule: "Generate the full OpenAPI description during the build and publish that exact output with its matching release.",
    source: {
      label: "Microsoft Learn · Generate OpenAPI documents at build time",
      url: "https://learn.microsoft.com/en-us/aspnet/core/fundamentals/openapi/aspnetcore-openapi?view=aspnetcore-10.0"
    }
  },
  {
    id: "1.3-04",
    title: "Write notes for two tags",
    example: "A two-dot Git range lists commits reachable from the second revision after excluding those already reachable from the first. For example, spring..summer leaves out work already in spring. Git shortlog groups commit subjects by author, which helps a release editor see who changed what.",
    task: "Write notes for v3.2 grouped by author, with a subject for each included change. The pipeline has the full history and both tags. A later change is already on main.",
    exhibit: [
      "History from oldest to newest",
      "a0  Add maps               tag v3.1",
      "b1  Correct resort names   Jo",
      "c2  Add language picker    Mei   tag v3.2",
      "d3  Refresh cafe hours     Jo    HEAD",
      "",
      "RANGE=___",
      "___ > notes.md"
    ].join('\n'),
    fields: [
      {
        label: "Which range includes b1 and c2 only?",
        options: ["v3.2..v3.1", "v3.1..v3.2", "v3.1..HEAD"],
        correct: 1,
        feedback: [
          "This excludes everything already reachable from v3.2, including all of v3.1 in this history.",
          "The older tag removes a0. The newer tag ends the selection at c2.",
          "This also includes d3, which arrived after the release tag."
        ]
      },
      {
        label: "Which command should write into the notes file?",
        options: ["git shortlog -s \"$RANGE\"", "git shortlog \"$RANGE\"", "git log --oneline \"$RANGE\""],
        correct: 1,
        feedback: [
          "The summary flag reports counts per author but suppresses the subjects the editor needs.",
          "The default shortlog groups the selected subjects under their authors. The shell redirects that text into notes.md.",
          "This gives a compact list of commits without grouping the subjects by author."
        ]
      }
    ],
    rule: "Use the previous and current tags as fixed boundaries, then format the selected commits for the release audience.",
    source: {
      label: "Git documentation · Produce a shortlog for a revision range",
      url: "https://git-scm.com/docs/git-shortlog"
    }
  },
  {
    id: "1.3-06",
    title: "Connect just one more repository",
    example: "Connecting GitHub to Azure Boards involves both systems. With app access approved, a project member in Project Collection Administrators who also administers the repository can set up its connection. For a maps pilot, select only maps in the app’s scope and test a work item link.",
    task: "Add guide to an existing GitHub connection. Choose an operator who already meets the documented prerequisites. Preserve passes and keep payroll outside the integration.",
    exhibit: [
      "All three are Azure DevOps project members.",
      "Operator  Azure DevOps group                GitHub guide role",
      "Nora      Project Collection Administrators  Write",
      "Tao       Readers                            Admin",
      "Iris      Project Collection Administrators  Admin",
      "",
      "GitHub App access   selected repositories: passes",
      "The GitHub organization owner approves app access.",
      "Available repos     passes, guide, payroll"
    ].join('\n'),
    fields: [
      {
        label: "Who meets the connection prerequisites?",
        options: ["Nora", "Tao", "Iris"],
        correct: 2,
        feedback: [
          "Nora can administer Azure DevOps but only has Write on guide. The repository needs an administrator or owner.",
          "Tao administers guide, but membership in Readers does not grant the Azure DevOps setup rights.",
          "Iris has the Azure DevOps administration role and administers guide on GitHub."
        ]
      },
      {
        label: "Which final app access should be approved?",
        options: [
          "Selected repositories · passes and guide",
          "Selected repositories · guide only",
          "All repositories in the organization"
        ],
        correct: 0,
        feedback: [
          "This keeps the existing connection and adds the one required repository. Verify the new link from guide.",
          "Replacing the selection with guide alone would remove the app’s access to passes.",
          "This gives the app access to payroll as well as both intended repositories."
        ]
      }
    ],
    rule: "Confirm setup authority on both platforms and review the app’s final repository selection before testing a work item link.",
    source: {
      label: "Microsoft Learn · Connect an Azure Boards project to GitHub",
      url: "https://learn.microsoft.com/en-us/azure/devops/boards/github/connect-to-github?view=azure-devops"
    }
  },
  {
    id: "1.3-07",
    title: "Quiet a busy Teams channel",
    example: "In a linked Teams channel, the Azure Boards app uses an event and filters. For a design team that wants new features, choose creation and narrow the area and work item type. Selecting the project root brings in every area below it.",
    task: "The ticket team wants notices when an existing bug changes, with no messages about new bugs or unrelated teams. Configure its subscription in the linked channel.",
    exhibit: [
      "@azure boards subscriptions",
      "Project    Switchyard",
      "Leaf areas Switchyard\\Tickets, Switchyard\\Maps",
      "",
      "Wanted     Bug 204 edited in Tickets",
      "Skip       Bug 205 created in Tickets",
      "Skip       Task 209 edited in Tickets",
      "Skip       Bug 212 edited in Maps"
    ].join('\n'),
    fields: [
      {
        label: "Which event belongs in the subscription?",
        options: ["Work item created", "Work item updated", "Work item deleted"],
        correct: 1,
        feedback: [
          "This would select the new bug instead of an edit to the existing one.",
          "Edits to existing items raise update events. Filters then narrow which of those updates reach the channel.",
          "A deletion is a different event. The requested bug is still active after the edit."
        ]
      },
      {
        label: "Which area and work item type narrow it correctly?",
        options: ["Switchyard / Bug", "Switchyard\\Tickets / All types", "Switchyard\\Tickets / Bug"],
        correct: 2,
        feedback: [
          "The project root includes Maps, so the channel would receive bug changes from another team.",
          "This keeps the right area but also sends updates to tasks such as 209.",
          "The leaf area limits messages to Tickets and the type excludes tasks."
        ]
      }
    ],
    rule: "Choose the event first, then constrain the area path and work item type to match the channel’s audience.",
    source: {
      label: "Microsoft Learn · Configure Azure Boards subscriptions in Teams",
      url: "https://learn.microsoft.com/en-us/azure/devops/boards/integrations/boards-teams?view=azure-devops"
    }
  },
  {
    id: "2.2-02",
    title: "Recover a tiny design file",
    example: "The git-fat extension uses filter=fat in .gitattributes to match files. Git holds small references while a separate store holds the contents. A fresh copy of a poster repository may show a tiny TIFF until the extension is activated and the current files are fetched from that store.",
    task: "A new artist has installed git-fat and cloned the artwork repository. The approved store is reachable. Identify which design uses it and choose the next steps for this fresh clone.",
    exhibit: [
      ".gitattributes",
      "*.psd filter=fat -crlf",
      "*.svg text",
      "",
      ".gitfat",
      "[rsync]",
      "remote = media.example.org:/artwork",
      "",
      "Working tree",
      "cover.psd    53 bytes, expected 18 MB",
      "cover.svg    11 KB",
      "readme.md     2 KB"
    ].join('\n'),
    fields: [
      {
        label: "Which file has its content stored separately?",
        options: ["cover.psd", "cover.svg", "readme.md"],
        correct: 0,
        feedback: [
          "The PSD pattern selects the fat filter. A small reference in place of its 18 MB contents fits that rule.",
          "The SVG rule marks text. It does not apply the external content filter.",
          "No pattern in these attributes selects Markdown files for git-fat storage."
        ]
      },
      {
        label: "Which sequence populates the current artwork?",
        options: [
          "git lfs install, then git lfs pull",
          "git fat init, then git fat pull",
          "git fetch, then git pull"
        ],
        correct: 1,
        feedback: [
          "Git LFS uses a different filter and storage protocol. This project uses git-fat.",
          "Initialization activates the local filter. The pull retrieves the referenced objects for the current checkout.",
          "A normal Git transfer retrieves commits and their references. The large bytes live in a separate store."
        ]
      }
    ],
    rule: "Recognize the configured file filter and use its matching content store when a clone contains only references.",
    source: {
      label: "git-fat project · Storage, setup and fetching objects",
      url: "https://github.com/jedbrown/git-fat/blob/master/README.md"
    }
  },
  {
    id: "2.2-03",
    title: "Keep two folders in a large clone",
    example: "Scalar can register an existing repository for background maintenance so Git keeps its data structures efficient. Sparse checkout controls which tracked paths appear locally. A designer who selects art/covers can still see root files in cone mode. The rest of the repository remains in history.",
    task: "A developer needs scheduled maintenance on an existing clone. Keep the planner web app visible, add refunds and leave the other apps outside the working tree.",
    exhibit: [
      "Current directory   repository root",
      "Scalar status       unregistered",
      "Sparse mode         cone",
      "git sparse-checkout list",
      "apps/planner",
      "",
      "Tracked app folders",
      "apps/planner   apps/refunds   apps/partners"
    ].join('\n'),
    fields: [
      {
        label: "Which command registers this clone for background work?",
        options: ["scalar register", "scalar list", "git maintenance run"],
        correct: 0,
        feedback: [
          "Registration starts background maintenance for the existing repository. The folder selection is a separate setting.",
          "Listing registered repositories can verify a registration but cannot add one.",
          "This requests a maintenance run now. It does not register the clone with Scalar for future runs."
        ]
      },
      {
        label: "Which command adjusts the working tree as requested?",
        options: [
          "git sparse-checkout set apps/refunds",
          "git sparse-checkout disable",
          "git sparse-checkout add apps/refunds"
        ],
        correct: 2,
        feedback: [
          "Set replaces the current selection. The planner folder would fall outside the selected app directories.",
          "Disabling sparse checkout restores the full tree, including the unwanted partners app.",
          "Add extends the selected paths while retaining planner and leaving partners out."
        ]
      }
    ],
    rule: "Use background maintenance for repository performance and sparse checkout to control the local file selection.",
    source: {
      label: "Git documentation · Scalar registration and sparse checkout",
      url: "https://git-scm.com/docs/scalar"
    }
  },
  {
    id: "2.2-04",
    title: "Adopt a shared component update",
    example: "A Git submodule is a repository pinned to a commit by its parent. A map viewer stays on its pinned icon commit when new icons appear upstream. To adopt a newer revision, the parent records a changed reference. A package consumer names a version in its manifest and records the installation in a lockfile.",
    task: "The Guide app has tested a newer renderer locally. Choose what its parent repository must record. Then identify the equivalent review change for another app using an exact npm package version.",
    exhibit: [
      "Guide · Git submodule",
      "Path                  lib/renderer",
      "Parent records        41abc28",
      "Checked out locally   77cde49, already published upstream",
      "URL and path          unchanged",
      "",
      "Kiosk · npm package",
      "Exact dependency      renderer 2.0.0",
      "Requested version     renderer 2.1.0",
      "Committed lockfile    package-lock.json"
    ].join('\n'),
    fields: [
      {
        label: "Which parent change lets other checkouts adopt 77cde49?",
        options: [
          "Edit only the URL in .gitmodules",
          "Stage lib/renderer and commit in Guide",
          "Update the renderer checkout locally again"
        ],
        correct: 1,
        feedback: [
          "The repository address is already right. Changing it would leave the parent’s recorded commit unchanged.",
          "Staging the submodule path records its checked-out commit in the parent. Teammates can update to that pinned revision.",
          "The newer source is already present locally. Other clones follow what Guide records in its own commit."
        ]
      },
      {
        label: "Which change should Kiosk reviewers see?",
        options: [
          "Update the manifest and lockfile to 2.1.0",
          "Change only the cached renderer files",
          "Pin 77cde49 in Kiosk’s .gitmodules"
        ],
        correct: 0,
        feedback: [
          "The manifest requests the new exact version. The refreshed lockfile records the installation that goes with it.",
          "A fresh install reads committed dependency data and can still select 2.0.0.",
          "Kiosk consumes a published package, so a Git submodule declaration would introduce another mechanism."
        ]
      }
    ],
    rule: "Commit the parent’s new submodule reference for a source dependency or update the manifest and lockfile for a pinned package.",
    source: {
      label: "Pro Git · Record and consume submodule updates",
      url: "https://git-scm.com/book/en/v2/Git-Tools-Submodules"
    }
  },
  {
    id: "2.2-05",
    title: "Trace a contributor’s access",
    example: "Azure Repos combines group permissions with inherited settings. A personal Not set entry leaves an inherited group Allow in effect. For example, a project-level readers group can grant Read in a new repository. Pushing changes to existing branches also requires Contribute.",
    task: "Jo’s team must push updates to existing unprotected branches in Guide only. Check current access, then choose a single permission change for the team. No one needs to create branches or bypass policy.",
    exhibit: [
      "Jo belongs to Copy editors. No other Git grants or denies.",
      "All repositories · Copy editors",
      "  Read                 Allow",
      "  Contribute           Not set",
      "Guide and Maps · inheritance enabled",
      "  Repository overrides None",
      "Jo · personal settings Not set",
      "Access level           Basic"
    ].join('\n'),
    fields: [
      {
        label: "What effective access does Jo have before the change?",
        options: [
          "No read or push access anywhere",
          "Read and push in both repositories",
          "Read both repositories and push to neither"
        ],
        correct: 2,
        feedback: [
          "Personal Not set leaves inherited permissions in effect. The group already has Read.",
          "Read permits inspecting the repositories. The separate Contribute permission has no grant.",
          "Group Read reaches both repositories through inheritance. No applicable grant allows a push."
        ]
      },
      {
        label: "What should the administrator allow for Copy editors?",
        options: ["Contribute on all repositories", "Contribute on Guide", "Create branch on Guide"],
        correct: 1,
        feedback: [
          "A project-wide grant would also allow pushes to Maps and other inheriting repositories.",
          "This grants the required push right in one repository. Verify Jo’s effective Contribute permission in Guide and Maps.",
          "This permits creating branches. The requested operation is updating branches that already exist."
        ]
      }
    ],
    rule: "Trace effective access through group membership and inheritance, then grant the missing permission at the narrowest suitable scope.",
    source: {
      label: "Microsoft Learn · Set Azure Repos Git permissions",
      url: "https://learn.microsoft.com/en-us/azure/devops/repos/git/set-git-repository-permissions?view=azure-devops"
    }
  },
  {
    id: "2.2-08",
    title: "Respond to an exposed credential",
    example: "An ignore rule helps keep an untracked file out of future commits. Earlier commits can still contain it. When a service password appears in a commit, invalidate it at the issuer first. A history rewrite changes commit IDs and requires coordination. A revoked credential alone may need no rewrite.",
    task: "An active API token was committed to the signs app. A cleanup commit already removed the file from tracking. Policy also requires removing its historical copies from repositories under company control.",
    exhibit: [
      "09:00  Token file committed and pushed",
      "09:05  CI and two developers fetch the commit",
      "09:10  File untracked and added to .gitignore",
      "09:15  Latest tree clean, issuer reports token active",
      "Scope  Origin, managed forks and local clones"
    ].join('\n'),
    fields: [
      {
        label: "Which containment action is still urgent?",
        options: [
          "Revoke the token and replace it securely",
          "Tighten the ignore pattern and rerun the build",
          "Purge the file from repository history first"
        ],
        correct: 0,
        feedback: [
          "Revoke the exposed token at the issuer to stop future use. Keep the replacement outside source control.",
          "That can prevent future additions but leaves the already copied credential valid.",
          "An already copied token could still be used while cleanup runs. Invalidate it before coordinating the purge."
        ]
      },
      {
        label: "What separate work satisfies the historical cleanup requirement?",
        options: [
          "Confirm the latest branch tip has no token file",
          "Coordinate history cleanup and refresh affected copies",
          "Rewrite only the default branch in the central repository"
        ],
        correct: 1,
        feedback: [
          "The latest tree is already clean. Earlier commits and copies still require attention.",
          "Plan for changed commit IDs, clean managed forks and clones, and verify old history cannot be pushed back by collaborators.",
          "The managed forks, other references and existing clones can retain the original commit."
        ]
      }
    ],
    rule: "Invalidate an exposed credential first and handle any required history cleanup as a coordinated operation across copies.",
    source: {
      label: "GitHub Docs · Respond to sensitive data in a repository",
      url: "https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository"
    }
  }
]
