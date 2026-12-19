export const monitoring = {
  id: '5.1',
  title: 'The empty departures page',
  brief: 'The public departures page returns HTTP 200 for a maintenance notice. Nobody at the travel desk heard about it. At night, unrelated maintenance sends alerts to the same people.',
  stakes: 'Detect a missing board even when nobody is browsing, reach the right team and quiet one planned outage without losing the alert history.',
  primer: {
    title: 'Follow a signal to its receiver',
    text: 'An availability test sends a synthetic request on a schedule. An alert rule decides when to fire. An action group holds notification recipients and automated actions. An alert processing rule can change those actions for selected alerts.',
    example: `Probe       request the public page
Condition   repeated failures across locations
Response    notify the desk and start a workflow`,
    why: 'Look for the first missing link. A bad test can miss an outage. A correct alert can fire with nobody attached to receive it.',
  },
  evidence: [
    {
      id: 'a',
      label: 'Response samples',
      caption: 'Public HTTPS endpoint, raw body served without JavaScript',
      body: `Normal         200  <main>Departures ready</main>
Maintenance    200  <main>Back soon</main>
Current probe  HTTP status 200 only
Requirement    check from several locations
               even when no visitor opens the site`,
    },
    {
      id: 'b',
      label: 'Maintenance plan',
      caption: 'Approved recurring window, same Azure subscription',
      body: `Sunday 01:00–01:20 UTC
BoardUnavailable     keep fired alerts for audit
                     suppress every action in this window
CheckoutUnavailable  continue notifying as usual
Both alerts use the same action group.`,
    },
    {
      id: 'c',
      label: 'Alert history',
      caption: 'Azure Monitor drill against the board, Tuesday 11:00 UTC',
      body: `Rule              BoardUnavailable
Condition         met
Fired alert       visible in portal
Action groups     none
Processing rules  no matches
Required          email the desk and call the ticket webhook`,
    },
    {
      id: 'd',
      label: 'Resource metrics',
      caption: 'Departures web app during the outage',
      body: `CPU          22%
Memory       48%
HTTP 5xx      0
Instances     3 running`,
    },
  ],
  steps: [
    {
      prompt: 'Which Application Insights test can distinguish the two responses without waiting for a traveler?',
      choices: [
        { label: 'Standard test with status 200 and content “Departures ready”', feedback: 'The Standard test can check a case-sensitive string in the raw response. Only the working page contains this marker.' },
        { label: 'Standard test with status 200 and a shorter timeout', feedback: 'A quick maintenance page can still return 200. Neither the status nor its speed proves that the board is present.' },
        { label: 'Browser page-view tracking with an alert on exceptions', feedback: 'This relies on visitor activity and an exception. An empty page can load successfully while nobody is browsing.' },
      ],
      correct: 0,
      evidence: 'a',
      clue: 'Both samples return 200. The known-good body contains a stable English string in the response itself, and the requirement calls for scheduled external requests.',
      hint: 'Compare the bodies of the two successful HTTP responses.',
      outcome: 'A maintenance response fails the probe. The multi-location alert can detect the missing board.',
    },
    {
      prompt: 'The drill produced a fired alert. Where should you configure the missing email and webhook?',
      choices: [
        { label: 'Add a diagnostic setting to export the web app logs.', feedback: 'Diagnostic settings move logs and metrics to destinations. They do not attach notification receivers to a fired alert.' },
        { label: 'Attach an action group with an email and webhook action.', feedback: 'The rule already fires. An action group supplies both the human recipient and the integration the desk requested.' },
        { label: 'Lower the number of failed locations required to fire.', feedback: 'This changes sensitivity. The drill already met the condition and still had no delivery actions.' },
      ],
      correct: 1,
      evidence: 'c',
      clue: 'The drill shows a fired alert with no matching processing rule and no action groups. The condition worked, but no receivers were configured.',
      hint: 'Start at the fired alert and follow the path toward the ticket system.',
      outcome: 'A repeat drill emails the travel desk and creates a ticket through the webhook.',
    },
    {
      prompt: 'How should the team apply the Sunday exception while preserving the audit trail and checkout notifications?',
      choices: [
        { label: 'Disable the board alert rule on the Sunday schedule.', feedback: 'No alert would fire in the window. That removes the history the auditors requested.' },
        { label: 'Disable the shared action group during maintenance.', feedback: 'That also removes the response path for checkout, which needs to remain active.' },
        { label: 'Schedule suppression filtered to the board alert rule ID.', feedback: 'An alert processing rule can remove all actions from matching fired alerts during that window. Other alerts still use the group.' },
      ],
      correct: 2,
      evidence: 'b',
      clue: 'The plan names one alert, a UTC schedule and an audit requirement. The shared action group rules out muting the whole receiver.',
      hint: 'Preserve detection and change only what happens after this specific alert fires.',
      outcome: 'The board’s alerts stay searchable during maintenance. A checkout failure can still open a ticket.',
    },
  ],
  recall: {
    prompt: 'Explain to the travel desk how you can record a real outage, notify the right people and keep one maintenance window quiet.',
    model: 'Probe the raw response for Departures ready as well as status 200. Attach email and webhook actions through an action group. Suppress the board rule’s actions with a scheduled processing rule while leaving its fired alerts visible.',
    points: ['Choose a synthetic content check.', 'Separate the alert condition from its receivers.', 'Restrict suppression to one alert rule and window.'],
  },
  transfer: {
    prompt: 'Only the maintenance requirement changes. Which configuration now fits?',
    exhibit: `Sunday 01:00–01:20 UTC
Keep normal email and ticket behavior.
Also notify a backup desk for BoardUnavailable only.
The backup desk already has its own action group.`,
    choices: [
      { label: 'Apply the backup action group with a scheduled processing rule.', feedback: 'An add-action-groups rule augments the normal response for matching fired alerts. Remove the old suppression because it takes precedence.' },
      { label: 'Keep suppression and add the backup group in another rule.', feedback: 'Suppression removes all action groups from the matching alert, even groups added by another processing rule.' },
      { label: 'Replace the shared action group with the backup group.', feedback: 'Replacing the original response would drop ordinary notifications and could affect checkout as well.' },
    ],
    correct: 0,
  },
  rule: 'Test the actual user-visible condition, attach receivers through an action group and scope any scheduled exception to the affected alerts.',
  sources: [
    { label: 'Standard availability tests', url: 'https://learn.microsoft.com/en-us/azure/azure-monitor/app/availability' },
    { label: 'Action groups and webhooks', url: 'https://learn.microsoft.com/en-us/azure/azure-monitor/alerts/action-groups' },
    { label: 'Alert processing filters and schedules', url: 'https://learn.microsoft.com/en-us/azure/azure-monitor/alerts/alerts-processing-rules' },
    { label: 'Diagnostic settings and log destinations', url: 'https://learn.microsoft.com/en-us/azure/azure-monitor/data-collection/diagnostic-settings' },
  ],
}
