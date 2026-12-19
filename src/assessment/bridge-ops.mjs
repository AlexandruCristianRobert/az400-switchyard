// Each scenario practices a gap in the baseline inventory. The worked example uses a separate situation.
export const bridgeOps = [
  // Identity, secrets and security scanning
  {
    id: '4.1-01',
    title: 'Move the importer off Azure',
    example: 'Choose a sign-in method supported by the host. A function app can use a system-assigned managed identity that is deleted with the app. An application that proves its identity to Entra with a certificate uses an app registration and its service principal.',
    task: 'Plan access for a vendor integration and an Azure worker fleet. The fleet’s approval must survive each rebuild.',
    exhibit: `Baggage importer   Vendor-hosted client
Login supported    Entra app ID and certificate only
Fare workers       Azure VMs rebuilt nightly
Workers share      One principal approved before VM creation`,
    fields: [
      {
        label: 'Which identity can the importer use?',
        options: [
          'System-assigned managed identity',
          'User-assigned managed identity',
          'Application service principal'
        ],
        correct: 2,
        feedback: [
          'A system-assigned identity requires a supporting host. The vendor client only handles application credentials.',
          'An independent identity still needs a supported way to use it. This client only accepts an app ID and certificate.',
          'The client can authenticate as the application using its configured certificate.'
        ]
      },
      {
        label: 'Which identity fits the fare workers?',
        options: [
          'A separate app registration per VM',
          'A system-assigned identity for each VM',
          'One user-assigned managed identity'
        ],
        correct: 2,
        feedback: [
          'Individual applications would create several principals where the policy calls for one.',
          'Rebuilding the machines would replace the principals that received the approvals.',
          'It can receive its permissions before provisioning and remain attached to successive worker fleets.'
        ]
      }
    ],
    rule: 'Check how the caller signs in, then match the identity lifetime to the resources that must share it.',
    source: {
      label: 'Choose a Microsoft Entra service account',
      url: 'https://learn.microsoft.com/en-us/entra/architecture/secure-service-accounts'
    }
  },
  {
    id: '4.1-03',
    title: 'Review a three-day repository grant',
    example: 'A fine-grained GitHub personal access token belongs to a user and can be limited to selected repositories and an expiry. A developer reading one private manual can request only that repository. For a permanent team integration, consider a GitHub App installation.',
    task: 'A non-owner member has read access to two private repositories. A temporary tool needs to read one file tree during a three-day audit.',
    exhibit: `Resource owner       HillRail
Required repository  HillRail/fares
Permission needed    Contents read
Organization policy  Approval required
Request status       Pending`,
    fields: [
      {
        label: 'Which request gives the narrowest sufficient access?',
        options: [
          'All repositories · Contents read · 30 days',
          'fares only · Contents read · 3 days',
          'fares only · Metadata read · 3 days'
        ],
        correct: 1,
        feedback: [
          'This includes repositories the audit never reads and extends its access well past the three-day window.',
          'This matches the file operation, named repository and full audit window.',
          'Repository metadata does not include the file contents the tool reads.'
        ]
      },
      {
        label: 'Why would a private file read still fail with that request?',
        options: [
          'The user needs to own the organization.',
          'The token also needs Contents write.',
          'The organization has yet to approve the token.'
        ],
        correct: 2,
        feedback: [
          'A permitted non-owner member can request a token for organization resources, subject to the approval policy.',
          'Reading a file tree requires read permission. More permission would leave the pending review unresolved.',
          'A pending fine-grained token is limited to public resources until an administrator approves it.'
        ]
      }
    ],
    rule: 'Bound a personal token by owner, repositories, permissions and expiry, then check whether organization approval is still pending.',
    source: {
      label: 'Manage GitHub personal access tokens',
      url: 'https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens'
    }
  },
  {
    id: '4.1-05',
    title: 'Rotate the timetable display token',
    example: 'Limit an Azure DevOps personal access token (PAT) to the organization, operation and time needed. A personal board viewer might use Work Items read for a week. Regenerating a PAT invalidates its old value immediately.',
    task: 'One operator uses an older display client on two screens. It only supports PATs. Plan a scheduled replacement without interrupting either screen.',
    exhibit: `Organization       HillRail
API operation      List builds and read results
Current expiry     Friday 18:00
Upgrade slots      Thursday 09:00 and 16:00
Allowed overlap    Two valid tokens during the change
Next replacement   In 14 days`,
    fields: [
      {
        label: 'Which scope fits the new 14-day token?',
        options: [
          'HillRail · Code read',
          'HillRail · Build read',
          'HillRail · Build read and execute'
        ],
        correct: 1,
        feedback: [
          'Code access addresses repository content. The display requests build records.',
          'Listing build records and results requires read access to builds in the one organization.',
          'Build execution adds permission to run builds even though the display only reads results.'
        ]
      },
      {
        label: 'Which change sequence preserves both displays?',
        options: [
          'Create a second token, switch both, verify, revoke the first.',
          'Regenerate at 09:00, then update each machine in its slot.',
          'Switch one machine, revoke the first token, then switch the other.'
        ],
        correct: 0,
        feedback: [
          'Both values work during the two change windows. Revocation follows the final successful test.',
          'Regeneration would invalidate the value still used by the second machine until 16:00.',
          'The second display would lose its working credential before its upgrade slot.'
        ]
      }
    ],
    rule: 'For a planned rotation with allowed overlap, validate each consumer on the replacement before revoking the old token.',
    source: {
      label: 'Manage Azure DevOps personal access tokens',
      url: 'https://learn.microsoft.com/en-us/azure/devops/organizations/accounts/use-personal-access-tokens-to-authenticate?view=azure-devops'
    }
  },
  {
    id: '4.1-07',
    title: 'Trace two repository permissions',
    example: 'Project groups in Azure DevOps supply default permissions. A reader who joins a group with no Read assignment keeps the earlier grant. An explicit Deny at the same scope normally overrides an Allow for an ordinary member.',
    task: 'Choose the least privileged standard group for normal code work. Then check access in one restricted repository after adding the developer to that group.',
    exhibit: `Status        Basic access, no administrator privileges
Project       Standard built-in groups
Repository    Station maps
Contributors  Contribute = Allow on Station maps
Audit freeze  Contribute = Deny on Station maps
Membership    Audit freeze remains active`,
    fields: [
      {
        label: 'Which project group fits normal development?',
        options: [
          'Readers',
          'Project Administrators',
          'Contributors'
        ],
        correct: 2,
        feedback: [
          'Reading project data does not grant normal code contribution rights.',
          'This group grants control over project settings beyond routine development.',
          'This group supports ordinary repository contributions without general project administration.'
        ]
      },
      {
        label: 'What is effective for Contribute on Station maps?',
        options: [
          'Allow',
          'Deny',
          'Not set'
        ],
        correct: 1,
        feedback: [
          'Adding the project group does not remove the conflicting restriction on Station maps.',
          'Both group settings apply to the same repository and permission. The explicit denial still applies.',
          'The two entries do not cancel out. A specific denial participates in the effective permission.'
        ]
      }
    ],
    rule: 'Evaluate the requested operation on the exact object using every applicable group membership.',
    source: {
      label: 'Resolve Azure DevOps permission conflicts',
      url: 'https://learn.microsoft.com/en-us/azure/devops/organizations/security/about-permissions?view=azure-devops'
    }
  },
  {
    id: '4.1-09',
    title: 'Give the kiosk team its own backlog',
    example: 'Azure Boards area paths identify which work a team owns. Iterations determine its planning calendar. A platform team can include all child areas under Platform while selecting only the spring sprints that it uses.',
    task: 'The Kiosks team owns Kiosks and every future subarea. Exclude Sales. Choose its board scope and active sprints.',
    exhibit: `Project areas       Rail\\Sales, Rail\\Kiosks
Kiosks children     North, South, more planned
Backlog iteration   Rail\\Winter
Winter sprints      W1, W2, W3
Kiosks schedule     W2 and W3 only`,
    fields: [
      {
        label: 'Which area selection preserves the team boundary?',
        options: [
          'Rail\\Kiosks including subareas',
          'North and South as separate areas',
          'Rail including subareas'
        ],
        correct: 0,
        feedback: [
          'Current and future Kiosks descendants are included. Sales is outside the selected subtree.',
          'This covers today’s regions but misses the parent and any later Kiosks areas.',
          'The project root would also include Sales work on this team’s board.'
        ]
      },
      {
        label: 'How should the team use the existing Winter schedule?',
        options: [
          'Keep Winter and set W2 as the default iteration only.',
          'Set W2 as the backlog iteration and select its children.',
          'Keep Winter as the backlog iteration and select W2 and W3.'
        ],
        correct: 2,
        feedback: [
          'The default affects newly created work. It does not select both active team sprints.',
          'W3 is a sibling of W2. A W2-only boundary excludes that part of the release.',
          'The backlog remains scoped to the release. The sprint list contains only the two periods the team uses.'
        ]
      }
    ],
    rule: 'Set area ownership, the backlog iteration and the selected sprint list as separate team decisions.',
    source: {
      label: 'Plan team areas, backlogs and iterations',
      url: 'https://learn.microsoft.com/en-us/azure/devops/organizations/settings/about-areas-iterations?view=azure-devops'
    }
  },
  {
    id: '4.2-01',
    title: 'Follow a rotated vault key',
    example: 'Rotate the object the application uses. Renewing a website’s TLS certificate leaves a separate payment key unchanged. Rotating that key creates a new version. A compatible client can follow a versionless key URI when it refreshes.',
    task: 'The archive can automatically adopt new key versions. Select a role for its rotation operator and a reference for new operations after refresh.',
    exhibit: `Vault model      Azure RBAC
Archive key      keys/tickets, currently version v7
Old records      Store the version used for each record
Other object     secrets/partner-password
Operator duty    Manage key rotation policy`,
    fields: [
      {
        label: 'Which listed vault role can manage the key rotation policy?',
        options: [
          'Key Vault Crypto Officer',
          'Key Vault Certificates Officer',
          'Key Vault Secrets Officer'
        ],
        correct: 0,
        feedback: [
          'This built-in role grants key management operations including setting rotation policy.',
          'The object being rotated is a key. The certificate lifecycle belongs to a different role.',
          'Changing the partner password would leave the archive key and its rotation policy untouched.'
        ]
      },
      {
        label: 'Which key reference lets the archive adopt a new version?',
        options: [
          '/keys/tickets/v7',
          '/keys/tickets',
          '/secrets/partner-password'
        ],
        correct: 1,
        feedback: [
          'Pinning v7 keeps new calls on that version until somebody edits the reference.',
          'The versionless reference lets this supported client pick up a newer key after refresh. Old records retain their version references.',
          'This reference points to a different object and cannot select a version of the archive key.'
        ]
      }
    ],
    rule: 'Separate rotation authority from application access and check whether each consumer follows or pins its vault object version.',
    source: {
      label: 'Set a Key Vault rotation policy and follow new versions',
      url: 'https://learn.microsoft.com/en-us/azure/key-vault/keys/how-to-configure-key-rotation'
    }
  },
  {
    id: '4.2-03',
    title: 'Separate trust from vault access',
    example: 'A federated service connection gives its issuer and subject to the Azure identity as a trust rule. A test job can exchange a token successfully and still receive a storage error if its identity lacks blob permissions.',
    task: 'Two Azure pipelines use separate service connections and one linked variable group each. Diagnose the first denied operation in each run.',
    exhibit: `East   Token exchange rejected
       Credential still names the previous connection
West   Token exchange accepted
       Vault reachable, secret name mapped
       Secret read forbidden, only Key Vault Reader assigned
       Dedicated vault uses Azure RBAC`,
    fields: [
      {
        label: 'Which change addresses East?',
        options: [
          'Add the secret name to the linked variable group.',
          'Give the identity a vault data role.',
          'Match the credential to the current issuer and subject.'
        ],
        correct: 2,
        feedback: [
          'The variable group selects names to fetch after authentication. It cannot change which token is trusted.',
          'Resource permissions are checked after token exchange. The identity has yet to sign in.',
          'The exchange fails before the job reaches the vault. Compare the generated connection values with the trusted credential.'
        ]
      },
      {
        label: 'What is the least privilege correction for West?',
        options: [
          'Replace Reader with Key Vault Contributor.',
          'Grant the identity Key Vault Secrets Officer.',
          'Grant the identity Key Vault Secrets User.'
        ],
        correct: 2,
        feedback: [
          'Vault management access does not confer access to secret values in the RBAC model.',
          'This would allow secret management as well as reads. The linked group only needs to retrieve secret values.',
          'West has a valid identity and a mapped name. The read-only secrets role lets the job retrieve the value.'
        ]
      }
    ],
    rule: 'Repair failed token exchange at the trust boundary and evaluate successful sign-ins against the target resource permissions.',
    source: {
      label: 'Configure Azure Pipelines federation and resource permissions',
      url: 'https://learn.microsoft.com/en-us/azure/devops/pipelines/release/configure-workload-identity?view=azure-devops'
    }
  },
  {
    id: '4.3-02',
    title: 'Onboard an Azure DevOps organization',
    example: 'An Azure subscription Contributor can create the connector. To discover each organization, its account needs Project Collection Administrator rights, Basic or Basic + Test Plans access, and third-party OAuth enabled. A pilot can verify discovery in Inventory even before any security finding appears.',
    task: 'Include only current rail organizations. New organizations need a later review. The connecting account is a Project Collection Administrator in both today.',
    exhibit: `Azure subscription    Contributor
North Rail            Basic, OAuth on
South Rail            Stakeholder, OAuth on
Connector             New Azure DevOps connector
Future organizations  Out of scope`,
    fields: [
      {
        label: 'Which prerequisite is missing?',
        options: [
          'Basic access for the account in South Rail',
          'A second subscription Contributor assignment',
          'A Basic + Test Plans upgrade for North Rail'
        ],
        correct: 0,
        feedback: [
          'Project Collection Administrator membership and the access level are separate. Stakeholder falls short in South Rail.',
          'The existing subscription assignment allows connector creation. The different access level belongs to Azure DevOps.',
          'Basic already meets this requirement. Test management features do not determine discovery.'
        ]
      },
      {
        label: 'Which scope and check match the review?',
        options: [
          'Existing and future organizations, then verify Inventory.',
          'Existing organizations, then verify repositories in Inventory.',
          'Existing organizations, then require a vulnerability alert.'
        ],
        correct: 1,
        feedback: [
          'Automatic inclusion of a later organization would skip the separate review required by policy.',
          'This includes current eligible organizations. Look for their DevOps resources after discovery has had time to run.',
          'A repository can be connected without an active vulnerability. Findings can also depend on separate scanning setup.'
        ]
      }
    ],
    rule: 'Check connector permissions and organization scope separately, then confirm discovery using DevOps resources.',
    source: {
      label: 'Onboard Azure DevOps to Defender for Cloud',
      url: 'https://learn.microsoft.com/en-us/azure/defender-for-cloud/quickstart-onboard-devops'
    }
  },
  {
    id: '4.3-04',
    title: 'Bring source checks into a PR',
    example: 'An Azure Repos team initializes CodeQL, compiles its route planner and runs analysis. For PR annotations the scanner first needs default and target branch baselines. Only PRs that actually queue a scanning build can then produce comparison results.',
    task: 'Choose a repository setting and PR policy for the station-signs pilot. The validation pipeline already contains a manual CodeQL sequence. Keep other repositories unchanged.',
    exhibit: `Service               Azure DevOps Services
Git repository        station-signs
Standalone products   Secret Protection on, Code Security off
Default and PR target main
Existing main scan    Scheduled after enablement
Current PR policy     Minimum reviewers only`,
    fields: [
      {
        label: 'What should the administrator enable?',
        options: [
          'Secret push protection for station-signs',
          'Code Security for station-signs',
          'Code Security for every project repository'
        ],
        correct: 1,
        feedback: [
          'Secret protection checks credentials. It does not activate CodeQL analysis for compiled source.',
          'The compiled source scan needs Code Security. The pilot allows a single repository change.',
          'This would also change unrelated repositories outside the authorized pilot.'
        ]
      },
      {
        label: 'After a successful main scan, which setup checks each PR?',
        options: [
          'Build validation using the scanning pipeline',
          'A nightly scan of the target branch',
          'CI on main after each completed merge'
        ],
        correct: 0,
        feedback: [
          'The target branch policy queues the pipeline for PR changes. Its scan can supply the comparison evidence for annotations.',
          'A scheduled target scan refreshes its baseline. It leaves the proposed changes unchecked until they enter that branch.',
          'Post-merge CI runs too late to annotate the proposed change during review.'
        ]
      }
    ],
    rule: 'For Azure Repos PR annotations, align repository enablement, baseline scans and a build validation pipeline with scanning tasks.',
    source: {
      label: 'Connect Advanced Security scans to Azure Repos PRs',
      url: 'https://learn.microsoft.com/en-us/azure/devops/repos/security/configure-github-advanced-security-features?view=azure-devops'
    }
  },
  {
    id: '4.3-05',
    title: 'Prove a finding reaches a running workload',
    example: 'Defender can relate a GitHub repository to a built image and a running workload. A source finding in an unused image might deserve a different priority from the same finding in a production pod. Follow the artifact through both steps.',
    task: 'Identify the missing setting for repository discovery. Then choose the result in Cloud Security Explorer that demonstrates a production link for revision f19.',
    exhibit: `Defender CSPM        Enabled
GitHub connector     Connected, agentless scanning off
Repository security  Licensed and enabled
Routine updates      Off
Image from f19       fares, digest ending 9ea1
Production target    AKS
Tags                 Reassigned on each push`,
    fields: [
      {
        label: 'Which change supports the discovery check?',
        options: [
          'Enable agentless scanning on a build VM.',
          'Enable agentless scanning on the GitHub connector.',
          'Turn on dependency updates for the fares package.'
        ],
        correct: 1,
        feedback: [
          'A VM scan examines the machine. The integration checks the GitHub repository through its connector.',
          'The integration walkthrough calls for agentless scanning on the connector to include the repository in its correlation checks.',
          'Automating dependency updates can propose a fix. It does not configure cloud correlation.'
        ]
      },
      {
        label: 'Which result verifies the production link most directly?',
        options: [
          'A running AKS image has the same tag but a different digest.',
          'The 9ea1 artifact links to a running production AKS pod.',
          'The 9ea1 image is scanned but appears only in the registry.'
        ],
        correct: 1,
        feedback: [
          'A tag that moves on each build cannot identify the release. The different digest contradicts a match.',
          'Matching the artifact from this repository to the deployed workload provides the requested runtime evidence.',
          'A published image can remain unused. Confirm that the running workload actually consumes that artifact.'
        ]
      }
    ],
    rule: 'Validate the relationship from repository to artifact to running workload before using deployment context to prioritize a finding.',
    source: {
      label: 'Deploy and validate the Defender integration',
      url: 'https://learn.microsoft.com/en-us/azure/defender-for-cloud/github-advanced-security-deploy'
    }
  },
  {
    id: '4.3-07',
    title: 'Trace a compiled build in its container',
    example: 'For a traced build, keep the compiler and CodeQL in the same job container. A Java job can check out its sources, initialize CodeQL, compile with Maven and analyze. The container needs the tools used by the actions as well as the compiler.',
    task: 'The required C++ image has Git, the compiler and the needed libraries. Repair this job so CodeQL traces compilation in that image.',
    exhibit: `# Approved image registry.example.invalid/rail/build:6
jobs:
  inspect:
    runs-on: ubuntu-latest
    steps:
    - uses: actions/checkout@v6
    - run: make
    - uses: github/codeql-action/init@v4
      with: { languages: c-cpp, build-mode: manual }
    - uses: github/codeql-action/analyze@v4`,
    fields: [
      {
        label: 'Where should the workflow select the approved image?',
        options: [
          'jobs.inspect.services.compiler.image',
          'jobs.inspect.container.image',
          'jobs.inspect.runs-on'
        ],
        correct: 1,
        feedback: [
          'A service container runs alongside the job. The checkout and analysis steps would still run in the job environment.',
          'A job container places the workflow steps in the approved toolchain environment.',
          'The existing value selects the host runner. A container registry image is a separate job setting.'
        ]
      },
      {
        label: 'The source is checked out. Which remaining order captures compilation?',
        options: [
          'CodeQL init → make → CodeQL analyze',
          'make → CodeQL init → CodeQL analyze',
          'CodeQL init → CodeQL analyze → make'
        ],
        correct: 0,
        feedback: [
          'Initialization enables tracing before the compiler runs. Analysis consumes the captured build afterward.',
          'The required compiler invocation would have finished before tracing started.',
          'The analysis would begin before the job produces the build evidence it needs.'
        ]
      }
    ],
    rule: 'For a manually traced container build, initialize before compiling and analyze afterward inside the compiler’s job container.',
    source: {
      label: 'Configure CodeQL analysis inside a container',
      url: 'https://docs.github.com/en/code-security/tutorials/customize-code-scanning/run-in-a-container'
    }
  },

  // Monitoring, alerting and performance
  {
    id: '5.1-01',
    title: 'Turn grouped log results into a work item',
    example: 'A log search alert can count returned rows or aggregate a numeric column. If a query returns a row per platform with counts 2 and 3, it returns two rows but five events. An action group can invoke a Logic App to hand the alert to a team workflow.',
    task: 'Raise a single Azure Boards issue when at least ten fare requests fail across all stations in five minutes. A tested Logic App creates one issue on a fired alert.',
    exhibit: `Unsampled requests · five-minute alert window
AppRequests
| where Success == false
| summarize Failures = count() by AppRoleName

AppRoleName    Failures
StationEast    6
StationWest    5`,
    fields: [
      {
        label: 'Which measurement and threshold detect this breach?',
        options: [
          'Table rows ≥ 10, with no station split',
          'Maximum of Failures ≥ 10, with no station split',
          'Total of Failures ≥ 10, with no station split'
        ],
        correct: 2,
        feedback: [
          'The query has already grouped the requests. A row count would see only two stations.',
          'The maximum would be 6. That measures the busiest station and misses the combined count.',
          'The two rows contribute 6 and 5. The combined total reaches 11, above the shared limit.'
        ]
      },
      {
        label: 'Which connection runs the tested issue workflow?',
        options: [
          'Attach an action group with the Logic App action.',
          'Set a diagnostic log destination for the app.',
          'Add a scheduled notification suppression rule.'
        ],
        correct: 0,
        feedback: [
          'The alert invokes its action group and the existing Logic App handles creation of the Boards item.',
          'A diagnostic setting can send resource logs to a destination. It does not invoke this workflow when the alert fires.',
          'Suppression prevents notification actions for matching alerts. It would leave the issue workflow uncalled.'
        ]
      }
    ],
    rule: 'Match the alert calculation to the query output and connect the fired alert to the workflow through an action group.',
    source: {
      label: 'Connect Azure Monitor alerts to a Logic App',
      url: 'https://learn.microsoft.com/en-us/azure/azure-monitor/alerts/alerts-logic-apps?tabs=send-teams-message'
    }
  },
  {
    id: '5.1-03',
    title: 'Restore a missing guest performance chart',
    example: 'For logs-based VM insights, the Azure Monitor Agent reads the data collection rules associated with a VM. One rule can route guest counters to a production workspace while another sends Windows events to an audit workspace.',
    task: 'The existing VM insights workbook reads standard guest counters from one workspace. Keep its Windows event feed running and restore missing performance measurements.',
    exhibit: `VM            printer-18 · Azure Monitor Agent healthy
Associated    Events-East → RailOps
Available     MSVMI-East  → RailOps
Available     MSVMI-West  → RailLab
Workbook      RailOps only
Events-East   Windows events only`,
    fields: [
      {
        label: 'Which added rule supplies the missing data?',
        options: [
          'MSVMI-East',
          'MSVMI-West',
          'Events-East only'
        ],
        correct: 0,
        feedback: [
          'This rule collects the standard VM insights counters and sends them to the RailOps workspace queried by the workbook.',
          'The performance counters would land in RailLab. The production workbook cannot query that destination.',
          'This existing rule publishes event records. It lacks guest performance counters.'
        ]
      },
      {
        label: 'Which table should receive those standard counters?',
        options: [
          'InsightsMetrics',
          'Event',
          'Heartbeat'
        ],
        correct: 0,
        feedback: [
          'The built-in logs-based VM insights collection writes its normalized guest performance counters here.',
          'The Windows event rule can populate this table while the guest performance chart stays blank.',
          'The agent can report its health without sending the performance counters used by the workbook.'
        ]
      }
    ],
    rule: 'For logs-based VM insights, follow the agent, rule association, destination workspace and performance table.',
    source: {
      label: 'Collect logs-based performance counters with VM insights',
      url: 'https://learn.microsoft.com/en-us/azure/azure-monitor/vm/monitor-virtual-machine-data-collection'
    }
  },
  {
    id: '5.1-04',
    title: 'Locate the importer’s console errors',
    example: 'Container insights sends pod console output to a Log Analytics workspace. Each V2 row includes its namespace and stream. A fares pod’s ordinary output can be selected independently of error messages from a worker in another namespace.',
    task: 'Find only the error stream from the schedules namespace. The cluster collects both streams into its V2 log destination. No namespaces are excluded.',
    exhibit: `Cluster                   West
Azure Monitor workspace   RailMetrics · Prometheus
Log Analytics workspace   RailLogs · container logs
Worker namespace          schedules
Gateway namespace         gateways
Target stream             stderr`,
    fields: [
      {
        label: 'Which destination and table should the operator query?',
        options: [
          'RailMetrics · Prometheus samples',
          'RailLogs · KubePodInventory',
          'RailLogs · ContainerLogV2'
        ],
        correct: 2,
        feedback: [
          'These are time series for metric queries. The requested console messages went to the logs workspace.',
          'Pod inventory describes workloads. Its rows do not contain the worker’s console output.',
          'Console messages use the configured Log Analytics destination and its V2 container log table.'
        ]
      },
      {
        label: 'Which filter isolates the required rows?',
        options: [
          'PodNamespace == "schedules" and LogSource == "stdout"',
          'PodNamespace == "schedules" and LogSource == "stderr"',
          'PodNamespace == "gateways" and LogSource == "stderr"'
        ],
        correct: 1,
        feedback: [
          'This selects the worker’s ordinary output and excludes stderr.',
          'Both predicates match the worker namespace and the required error stream.',
          'This keeps the right stream from the other workload. The worker runs in schedules.'
        ]
      }
    ],
    rule: 'Use the configured logs workspace for ContainerLogV2, then filter the namespace and output stream together.',
    source: {
      label: 'Read the ContainerLogV2 schema and log fields',
      url: 'https://learn.microsoft.com/en-us/azure/azure-monitor/reference/tables/containerlogv2'
    }
  },
  {
    id: '5.1-06',
    title: 'Check the connection to the ticket broker',
    example: 'Topology shows relationships between Azure resources. Health describes reported resource problems. A Connection Monitor test answers a narrower question, such as whether a reporting VM can establish TCP to a database on port 1433.',
    task: 'Locate the booking VM’s network attachments and test its connection to the ticket broker. Both resources show healthy status.',
    exhibit: `Source          booking-02, Azure VM
Destination     broker.internal
Service         TCP listener on 5671
Other listener  HTTPS admin console on 443
Question        Can the VM open the service connection?`,
    fields: [
      {
        label: 'Which view helps trace the VM, interface and subnet relationships?',
        options: [
          'Network Insights health',
          'Network Insights topology',
          'Network Insights metrics'
        ],
        correct: 1,
        feedback: [
          'Health summarizes reported resource status. The brief already says both resources appear healthy.',
          'This view exposes resource relationships needed to identify the relevant interface and subnet.',
          'A traffic time series can reveal a change in volume but does not draw the resource relationships.'
        ]
      },
      {
        label: 'Which Connection Monitor test addresses the service question?',
        options: [
          'booking-02 → broker.internal, TCP 443',
          'booking-02 → broker.internal, ICMP',
          'booking-02 → broker.internal, TCP 5671'
        ],
        correct: 2,
        feedback: [
          'A healthy admin listener would say little about the separate broker port.',
          'A host-level echo test does not establish that the specific TCP listener accepts connections.',
          'The test uses the real client, destination and listener. It measures reachability before application authentication.'
        ]
      }
    ],
    rule: 'Use topology to select the path and match the test source, destination, protocol and port to the affected service.',
    source: {
      label: 'Configure Connection Monitor endpoints and tests',
      url: 'https://learn.microsoft.com/en-us/azure/network-watcher/connection-monitor-create-using-portal'
    }
  },
  {
    id: '5.1-07',
    title: 'Chart open issues by owning desk',
    example: 'A GitHub Projects current chart summarizes items in that project. A Ready filter can narrow the population before you put iteration on the horizontal axis and split each bar by priority. Archived items stay out of Insights.',
    task: 'Create one bar per desk, split by status. Count open issues only. Owner and Priority are single-select fields. Every item has priority P2.',
    exhibit: `Item    Type    State    Owner      Status
16      Issue   Open     Ticketing  Ready
17      PR      Open     Ticketing  Review
18      Issue   Closed   Stations   Done
19      Issue   Open     Stations   Ready
20      Issue   Open     Ticketing  Review`,
    fields: [
      {
        label: 'Which filter keeps exactly the requested items?',
        options: [
          'is:open',
          'is:issue is:open',
          'is:issue'
        ],
        correct: 1,
        feedback: [
          'The open pull request 17 would also contribute to the Ticketing count.',
          'The combined filters retain 16, 19 and 20. Both item type and state matter.',
          'This removes the pull request but keeps closed issue 18 in the Stations count.'
        ]
      },
      {
        label: 'How should the current chart organize item counts?',
        options: [
          'X-axis Status · group by Owner',
          'X-axis Owner · group by Status',
          'X-axis Owner · group by Priority'
        ],
        correct: 1,
        feedback: [
          'The same counts would be arranged by workflow stage. The desk would become a subdivision of each stage.',
          'Ticketing has one bar split between Ready and Review. Stations has one Ready item.',
          'Every item has priority P2. This would hide the difference between Ready and Review.'
        ]
      }
    ],
    rule: 'Filter the project population first, then set the horizontal category and the breakdown within it.',
    source: {
      label: 'Configure current charts in GitHub Projects',
      url: 'https://docs.github.com/en/issues/planning-and-tracking-with-projects/viewing-insights-from-your-project/configuring-charts'
    }
  },
  {
    id: '5.1-08',
    title: 'Explain runner delays and usage',
    example: 'GitHub Actions performance metrics include queue time, run time and failure rate. Usage metrics show raw execution minutes. Waiting four extra minutes for a runner can slow feedback while leaving consumption unchanged. Billing can apply additional multipliers.',
    task: 'Use two reporting periods to explain why feedback slowed down. Finance also asks what the usage view can establish about runner consumption.',
    exhibit: `Organization metrics     Monday   Tuesday
Mean queue per job           1m        7m
Mean run per job             5m        5m
Jobs on Tuesday
Linux   60 runs × 5 minutes
macOS   20 runs × 5 minutes`,
    fields: [
      {
        label: 'Which finding in the performance view explains the delay?',
        options: [
          'Mean queue time increased by six minutes.',
          'Mean execution time increased by six minutes.',
          'Mean execution time reached twelve minutes.'
        ],
        correct: 0,
        feedback: [
          'The wait grew from one minute to seven while the job run time stayed at five.',
          'The duration after a job started stayed at five minutes. The increase happened before execution.',
          'Twelve minutes combines the queue and execution averages. Only five minutes belong to execution.'
        ]
      },
      {
        label: 'What should the Tuesday usage view show for these jobs?',
        options: [
          '960 raw minutes including the queue',
          '400 billed minutes after price adjustments',
          '400 raw minutes across both operating systems'
        ],
        correct: 2,
        feedback: [
          'This multiplies all 80 jobs by the 12-minute wait-plus-run time. Queueing is outside execution minutes.',
          'The raw total alone cannot establish the bill. The usage view omits minute multipliers.',
          'Linux contributed 300 minutes and macOS 100. Billing rules are a separate step.'
        ]
      }
    ],
    rule: 'Use performance metrics to locate delay and raw usage minutes to compare consumption before applying billing rules.',
    source: {
      label: 'Explore organization-level Actions metrics',
      url: 'https://docs.github.com/en/organizations/collaborating-with-groups-in-organizations/viewing-github-actions-metrics-for-your-organization'
    }
  },
  {
    id: '5.1-09',
    title: 'Separate personal mail from the duty channel',
    example: 'Personal GitHub Actions notifications follow account settings for eligible runs. A maintainer can ask for web updates on their runs without notifying the duty team. For shared delivery, a workflow can send its own message under an explicit job or step condition.',
    task: 'An engineer wants email only when their eligible runs fail. Every failed verify job should also notify the team, whoever started it. Never send the team message during cancellation.',
    exhibit: `Repository   Watched by the engineer
Job          verify, normal failure handling
Step 1       Checkout
Step 2       Verify
Step 3       Notify the duty channel
Policy       No team message for success or cancellation`,
    fields: [
      {
        label: 'Which personal notification setting fits?',
        options: [
          'Actions web notifications for all outcomes',
          'Actions email for every completed workflow',
          'Actions email with failed workflows only'
        ],
        correct: 2,
        feedback: [
          'Web updates use a different channel and include successful completions.',
          'This includes successful runs and canceled runs as well as failures.',
          'Failure mail applies to eligible runs the engineer triggers, including pushes. This setting cannot isolate manual dispatches.'
        ]
      },
      {
        label: 'Which condition fits the final step of this job?',
        options: [
          'if: ${{ failure() && !cancelled() }}',
          'if: ${{ always() }}',
          'if: ${{ !cancelled() }}'
        ],
        correct: 0,
        feedback: [
          'A previous step must fail and the run must remain active. This excludes cancellation even after a failure.',
          'This admits successful runs and can also evaluate true during cancellation.',
          'A successful verification also satisfies this condition. The duty channel would receive routine updates.'
        ]
      }
    ],
    rule: 'Personal preferences control the user’s delivery while workflow conditions determine when a team notification step runs.',
    source: {
      label: 'Review GitHub Actions notification eligibility',
      url: 'https://docs.github.com/en/actions/concepts/workflows-and-actions/notifications-for-workflow-runs'
    }
  },
  {
    id: '5.1-10',
    title: 'Scope a build subscription to one desk',
    example: 'An Azure DevOps team subscription selects an event, filters matching records and chooses recipients. For example, a packaging team can receive individual copies of its build updates. Delivery by role instead limits recipients to members associated with the event.',
    task: 'The shared station mailbox needs one email for every completed Signs build in Rail. Configure the subscription at organization scope. A second project also builds Signs.',
    exhibit: `Project          Rail
Build definition Signs
Outcomes         All completed builds
Mailbox          station-desk@example.invalid
Team preference  Individual messages to members
Also present     Museum / Signs`,
    fields: [
      {
        label: 'Which build event and conditions select the right records?',
        options: [
          'Completed · project Rail · definition Signs',
          'Completed · definition Signs · status Failed',
          'Completed · project Rail · requested by Station desk'
        ],
        correct: 0,
        feedback: [
          'A completion event includes all outcomes. Matching both values excludes Museum’s identically named build.',
          'The status condition drops successful completions and the filter leaves the project ambiguous.',
          'The requester identifies an initiator. It neither singles out the Signs definition nor includes runs started by other people.'
        ]
      },
      {
        label: 'Which delivery option matches the mailbox requirement?',
        options: [
          'Custom email address for the shared mailbox',
          'Team preference for Station desk',
          'Members of Station desk by role'
        ],
        correct: 0,
        feedback: [
          'A custom address targets the requested mailbox regardless of who queued the build.',
          'The stated team preference would fan out separate messages to members.',
          'Role-based recipients depend on each event and do not guarantee a copy at the named mailbox.'
        ]
      }
    ],
    rule: 'Filter the event by project and definition, then select the delivery address separately.',
    source: {
      label: 'Configure team notification subscriptions',
      url: 'https://learn.microsoft.com/en-us/azure/devops/organizations/notifications/manage-team-group-global-organization-notifications?view=azure-devops'
    }
  },
  {
    id: '5.2-01',
    title: 'Read four VM charts together',
    example: 'Compare one machine over matching intervals. Steady CPU and rising bytes sent may simply mean larger responses. Check the relevant limit before claiming saturation. Disk space used measures occupied capacity, while disk IOPS counts operations.',
    task: 'An export service slowed down after a batch change. Identify the first limit to investigate and check a second claim in the incident report.',
    exhibit: `VM export-4 · matched ten-minute averages
Metric                   Before   During   Limit
CPU utilization             39%      42%     100%
Available memory            6 GB     6 GB       —
Data disk space used        62%      63%     100%
Data disk operations/s      600     1,980    2,000
Network sent MB/s            18       19      100
Disk bursting disabled`,
    fields: [
      {
        label: 'Which resource limit is closest during the incident?',
        options: [
          'The data disk storage capacity',
          'The outbound network rate',
          'The data disk operation limit'
        ],
        correct: 2,
        feedback: [
          'The volume remains 37% free. Occupied space and operation rate describe different constraints.',
          'Traffic increased slightly, but 19 MB/s is well below the stated 100 MB/s limit.',
          'The disk is averaging 1,980 of 2,000 operations per second, or 99%. Inspect I/O waits before attributing the slowdown to it.'
        ]
      },
      {
        label: 'Which additional observation is accurate?',
        options: [
          'CPU utilization rose by 3% relative to its baseline.',
          'Average outbound traffic is 81 MB/s below the limit.',
          'The VM lost 6 GB of available memory.'
        ],
        correct: 1,
        feedback: [
          'The absolute change is three percentage points. Relative to 39%, the increase is about 7.7%.',
          'Subtracting the measured 19 MB/s from 100 MB/s gives 81 MB/s of average headroom. Short bursts remain possible.',
          'Both intervals show 6 GB available. The average change is zero.'
        ]
      }
    ],
    rule: 'Compare like units over one interval, calculate headroom and treat the closest limit as a lead to verify.',
    source: {
      label: 'Analyze VM performance in Azure Monitor',
      url: 'https://learn.microsoft.com/en-us/azure/azure-monitor/vm/vminsights-performance'
    }
  },
  {
    id: '5.2-02',
    title: 'Count visits and measure a slowdown',
    example: 'Application Insights normally counts browser identifiers as users. One browser can return for a second session and trigger a feature five times across both sessions. That represents one user ID, two sessions and five events. A different browser may have a separate ID.',
    task: 'Compare two equal windows for the seat-map feature. Every current SeatMapOpened event is listed. The request latency figures cover the matching windows.',
    exhibit: `Event   User ID   Session ID
1       U1        S10
2       U1        S10
3       U1        S11
4       U2        S12
5       U3        S13
6       U3        S13
Previous window    3 user IDs, 4 events, API p95 240 ms
Current window     API p95 420 ms`,
    fields: [
      {
        label: 'What counts should the current usage views report?',
        options: [
          '3 users · 4 sessions · 6 events',
          '4 users · 4 sessions · 6 events',
          '3 users · 6 sessions · 6 events'
        ],
        correct: 0,
        feedback: [
          'Three distinct user IDs appear across S10 through S13. Repeated events remain separate occurrences.',
          'U1 appears in two sessions but contributes only one user identifier.',
          'Events 1 and 2 share a session, as do events 5 and 6. Six events do not imply six visits.'
        ]
      },
      {
        label: 'Which comparison is supported?',
        options: [
          'Unique users increased 50% and drove the latency change.',
          'Sessions increased 50% while p95 remained unchanged.',
          'Events increased 50%, user IDs were flat and p95 rose.'
        ],
        correct: 2,
        feedback: [
          'The 50% increase concerns events. The user counts are equal and no causal evidence is supplied.',
          'The earlier session count is missing. Request p95 rose from 240 to 420 ms.',
          'Four events became six with three user IDs in both windows. The latency figure increased by 180 ms.'
        ]
      }
    ],
    rule: 'Count distinct users and sessions separately from events, then compare performance over matching time windows.',
    source: {
      label: 'Analyze user activity in Application Insights',
      url: 'https://learn.microsoft.com/en-us/azure/azure-monitor/app/usage'
    }
  }
]
