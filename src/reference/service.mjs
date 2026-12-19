// Source headings and page-search terms checked December 2026. Each summary
// is a short study aid written for this exercise. No Microsoft page is cached.
export const service=[
  {
    id:'review-votes',topic:'2.1',title:'Keep the outstanding objection',
    scenario:'A pull request in Azure Repos has two approvals and one vote to wait. After a new push, both approvals must expire but the waiting vote must stay. Which minimum reviewer setting fits?',
    options:['Require a fresh approval on the latest iteration','Reset approvals only','Clear all reviewer votes','Exclude the most recent pusher’s vote'],correct:1,
    why:[
      'One new approval can satisfy that condition. It does not require both prior approvals to disappear.',
      'An approval reset clears both positive votes after the branch changes. The request to wait survives.',
      'A full reset also removes the wait. The objection would no longer appear as a vote.',
      'This changes whose approval counts. It leaves other reviewers’ previous approvals in place.'
    ],
    page:'Set and manage branch policies',url:'https://learn.microsoft.com/en-us/azure/devops/repos/git/branch-policies?view=azure-devops',
    query:'Azure Repos reviewer votes',find:'Reset all approval votes',heading:'Set a minimum reviewer policy',
    summary:'On a source branch update you can clear just the approvals and retain objections. A broader reset clears every reviewer vote, including a rejection or a request to wait.',
    trap:'Search for the votes to preserve. A search about the number of reviewers leads to the threshold, which is a separate choice.',
    recall:'If an update must also remove rejections and waiting votes, what changes?',
    rule:'Reset every reviewer vote when a new change arrives. The approvals-only reset would leave both kinds of objections.'
  },
  {
    id:'slot-identity',topic:'3.5',title:'Find the permission gap',
    scenario:'The staging slot reads a vault using its system-assigned identity. A swap promotes that code to production. Which identity does the new production code use after the swap?',
    options:['The identity of the engineer who swapped the slots','A new identity created for this release','The system-assigned identity of staging','The system-assigned identity of production'],correct:3,
    why:[
      'The person starting a swap is not the application’s runtime identity.',
      'The swap moves the build into service. Both slot identities already exist and stay attached.',
      'This would be true only if the identity moved with the build. Slot identities stay in place.',
      'The code now runs in production with production’s identity. Check that identity’s vault access before switching traffic.'
    ],
    page:'Set up staging environments in Azure App Service',url:'https://learn.microsoft.com/en-us/azure/app-service/deploy-staging-slots',
    query:'App Service swap settings',find:'Managed identities',heading:'Which settings are swapped',
    summary:'The build changes slots. Managed identities and custom hostnames stay with their slots. An ordinary app setting follows the build unless configured to stay with the slot.',
    trap:'A list of app settings is only half of the swap rules. Look for the separate list of properties that stay put.',
    recall:'A non-secret API address must always stay with production. How do you protect it during a swap?',
    rule:'Mark the address as a deployment slot setting. Check the effective production value before and after the swap.'
  },
  {
    id:'board-state',topic:'1.1',title:'Wait for independent verification',
    scenario:'Azure Boards has a custom state called Ready for QA. Development is finished, but validation can still fail. Which state category expresses that handoff and keeps the item visible on the backlog by default?',
    options:['Resolved','Completed','Removed','Proposed'],correct:0,
    why:[
      'Resolved describes work awaiting verification. It remains visible on the backlog by default.',
      'Completed closes the work. The backlog would stop showing an item the tester still needs to check.',
      'Removed would hide the work from the board and backlog when it still needs action.',
      'Proposed places the item before active development. Here the implementation is already ready.'
    ],
    page:'About workflow states in backlogs and boards',url:'https://learn.microsoft.com/en-us/azure/devops/boards/work-items/workflow-and-state-categories?view=azure-devops',
    query:'Azure Boards state categories',find:'verified',heading:'Category states',
    summary:'Resolved covers implemented work awaiting validation. Completed is for finished work in the final column. Removed hides an abandoned item from the backlog and board.',
    trap:'Custom labels differ across teams. Search for the meaning of the category, then check how it affects visibility.',
    recall:'A duplicate ticket was abandoned. How do you hide it from the board and backlog without counting finished work?',
    rule:'Use a state in the Removed category. Completed would represent finished work.'
  },
  {
    id:'vault-names',topic:'4.2',title:'Rotate a key and add a name',
    scenario:'A linked Azure Pipelines variable group already maps FareKey. The vault owner rotates FareKey and adds a new secret named RefundKey. Which action makes both changes available to the next run?',
    code:'Variable group · rail-payments\nMapped names   · FareKey\nVault names    · FareKey, RefundKey',
    options:['Map both values again after every rotation','Restart the build agent to discover new names','Add RefundKey to the group’s mapping','Leave the mapping unchanged'],correct:2,
    why:[
      'The mapping selects secret names. An existing name can supply its latest value without manual copying.',
      'An agent restart cannot select an additional vault secret for a variable group.',
      'Select RefundKey in the linked group. The pipeline can fetch the rotated value under the existing FareKey mapping.',
      'The rotation would work, but RefundKey has never been selected for the group.'
    ],
    page:'Link a variable group to secrets in Azure Key Vault',url:'https://learn.microsoft.com/en-us/azure/devops/pipelines/library/link-variable-groups-to-key-vaults?view=azure-devops',
    query:'Pipelines Key Vault variable group',find:'added to or deleted',heading:'Link a variable group to secrets in Azure Key Vault',
    summary:'The group keeps selected names and gets current values at run time. A new or removed name needs a change to the mapping. The integration maps secret objects.',
    trap:'Confirm the pipeline uses a linked group. A task that reads from the vault directly follows its own selection rules.',
    recall:'What if the owner only changes the value behind a name the group already maps?',
    rule:'Keep the existing name selected. A fresh pipeline run reads its current value.'
  },
  {
    id:'availability-probe',topic:'5.1',title:'Check a public endpoint',
    scenario:'A public booking API needs a recurring HTTPS POST from several locations. Include a custom header and warn before the certificate expires. The team wants a built-in single-request test with no monitoring code. What should it configure?',
    options:['A custom availability program using TrackAvailability','An Application Insights standard test','A URL ping test','A server-side request duration alert'],correct:1,
    why:[
      'A custom test can report its own result, but it requires a program to run the check.',
      'A standard test supports a POST with headers and certificate validity and lifetime checks. The public endpoint meets the reachability requirement.',
      'The older ping test does not provide this full set of request and certificate controls.',
      'A duration alert observes existing requests. It does not send the scheduled probe.'
    ],
    page:'Application Insights availability tests',url:'https://learn.microsoft.com/en-us/azure/azure-monitor/app/availability',
    query:'Application Insights availability tests',find:'custom headers',heading:'Types of availability tests',
    summary:'A standard test sends a configurable HTTP request to a reachable endpoint. It can check the certificate lifetime and use a particular verb, body or headers. Custom probes can send their own availability result with TrackAvailability().',
    trap:'Do not spend time on alert thresholds until you have a signal. Start by finding the test that can generate the request.',
    recall:'A new check signs in, books a ticket and then cancels it. Which approach can report a result for the whole sequence?',
    rule:'Run the sequence in your own test code and report its result with TrackAvailability(). A single built-in HTTP request cannot express this conversation.'
  },
  {
    id:'time-bucket',topic:'5.2',title:'Read the incident chart',
    scenario:'A failed request has a timestamp of 10:17:42 UTC. Which timestamp labels its group in this Azure Monitor Logs query?',
    code:'AppRequests\n| where Success == false\n| summarize failures=count() by bin(TimeGenerated, 5m)',
    options:['10:17:42','10:20:00','10:15:00','10:17:00'],correct:2,
    why:[
      'Keeping the exact timestamp would produce a group for the individual instant.',
      'That is the next interval. A five-minute bin uses its lower boundary.',
      'The interval starts at 10:15 and ends just before 10:20. The group label is 10:15:00.',
      'This would discard seconds, but the query groups in five-minute units.'
    ],
    page:'bin() in Kusto Query Language',url:'https://learn.microsoft.com/en-us/kusto/query/bin-function?view=microsoft-fabric',
    query:'Kusto bin datetime',find:'roundTo',heading:'Returns',
    summary:'For a positive interval, bin() maps the value down to its lower boundary. A timestamp already on a boundary stays there. Use summarize to aggregate rows that share this value.',
    trap:'The chart is not responsible for the grouping. Search for the KQL function and its return value.',
    recall:'The interval is now 15 minutes. Where does a 10:30:00 event appear?',
    rule:'In the 10:30 group. The timestamp is already on an interval boundary.'
  }
]
