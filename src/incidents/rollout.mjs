export const rollout = {
  id: '3.5',
  title: 'The reassuring green dashboard',
  brief: 'The journey planner has a faster route engine. You’re running its first public trial on Azure Container Apps. The station dashboard looks healthy, but guest travelers report blank itineraries.',
  stakes: 'Limit public exposure, test the candidate against the agreed rule and decide whether to move more traffic.',
  primer: {
    title: 'Measure the group that got the change',
    text: 'A canary gives a new version a small share of real traffic. A ring releases to a defined group, such as staff. A blue-green deployment keeps two environments ready for a switch. Choose a method that can reach the agreed audience.',
    example: `Stable     1 failure  / 900 requests
Candidate  2 failures / 100 requests
Combined   3 failures / 1,000 requests`,
    why: 'The candidate fails 2% of requests, even though the service as a whole fails only 0.3%. A small trial can disappear inside the average.',
  },
  evidence: [
    {
      id: 'a',
      label: 'Pilot agreement',
      caption: 'Travel desk and release lead',
      body: `One public URL, no sign-in
First exposure   about one request in twenty
Keep old code available for immediate recovery
Goal             verify reliability under live load
No staff cohort or experiment on user preference`,
    },
    {
      id: 'b',
      label: 'Live revisions',
      caption: 'Ingress is enabled in multiple revision mode. All three are active.',
      body: `planner--r18    baseline       100%
planner--r19    approved         0%
planner--r20    latest, lab      0%

az containerapp ingress traffic set -n planner -g trips \\
  --revision-weight <name>=<weight> ...`,
    },
    {
      id: 'c',
      label: 'Station dashboard',
      caption: 'All public route requests combined, first ten minutes',
      body: `Requests     20,000
Errors           69
Error rate    0.345%
Status        green
Breakdown     none`,
    },
    {
      id: 'd',
      label: 'Pilot worksheet',
      caption: 'Decision after the first ten minutes, counts by revision',
      body: `Revision      Requests   Errors
planner--r18    19,000       19
planner--r19     1,000       50

Under 500 trial requests   keep sampling
At least 500               use trial error rate
Over 1%                    restore baseline
Otherwise                  advance one step`,
    },
  ],
  steps: [
    {
      prompt: 'Which rollout best matches the agreed unit of exposure and the reason for the trial?',
      choices: [
        { label: 'Give a staff ring access to the new engine first.', feedback: 'That selects people by identity. The public route is anonymous and the agreement calls for a share of real requests.' },
        { label: 'Switch the public URL to green after warming it.', feedback: 'A full switch can be quick to undo, but it exposes every request at once.' },
        { label: 'Send a weighted canary a fraction of public requests.', feedback: 'Weighted routing can start near one in twenty, keep the old revision serving and measure reliability under real load.' },
      ],
      correct: 2,
      evidence: 'a',
      clue: 'The travel desk specifies an anonymous request share and a reliability goal. It does not identify a fixed group of people.',
      hint: 'Is the unit a request, a named user or the whole public endpoint?',
      outcome: 'The team agrees on a 5% traffic canary and a separate health check for the new engine.',
    },
    {
      prompt: 'Which --revision-weight arguments start that trial while keeping the lab build out of public routing?',
      choices: [
        { label: 'planner--r18=95 latest=5', feedback: 'Latest currently points to the lab revision. An alias can follow a deployment that was never approved for this trial.' },
        { label: 'planner--r18=95 planner--r19=5', feedback: 'These active revisions have the intended roles. Their weights total 100 and only the approved candidate receives the trial share.' },
        { label: 'planner--r19=95 planner--r18=5', feedback: 'The weights add up, but this sends almost all traffic to the new engine.' },
      ],
      correct: 1,
      evidence: 'b',
      clue: 'The live revision list distinguishes the approved candidate from a newer lab build and names the baseline.',
      hint: 'Resolve every name before checking which one gets the smaller number.',
      outcome: 'Public requests reach the two intended revisions. The trial has its own counts after ten minutes.',
    },
    {
      prompt: 'Which action does the trial rule require at the first decision point?',
      choices: [
        { label: 'Return traffic to r18 and inspect r19.', feedback: 'The trial has enough requests. Its 50 failures in 1,000 requests give 5%, above the 1% limit.' },
        { label: 'Leave r19 at 5% until it has 500 failures.', feedback: 'The minimum counts requests, including successes. Waiting for 500 failures would expose more travelers after the stop rule fired.' },
        { label: 'Advance r19 because errors are below 1% overall.', feedback: 'Dividing 69 by 20,000 hides the failed trial behind a much larger healthy baseline.' },
      ],
      correct: 0,
      evidence: 'd',
      clue: 'Only the worksheet supplies both the candidate denominator and the minimum sample. The station dashboard pools the two revisions.',
      hint: 'Divide errors by requests from the same revision. Check the sample requirement too.',
      outcome: 'All public traffic returns to r18. The team keeps the r19 logs to reproduce the blank itineraries.',
    },
  ],
  recall: {
    prompt: 'The travel desk asks why you stopped a green release. Explain the audience, route and arithmetic.',
    model: 'The trial was 5% of anonymous requests, so we used weighted routing to r19 while keeping r18 live. The 1,000 trial requests exceeded the minimum. Fifty failed, giving 5% against a 1% cap, even though the combined rate was 0.345%.',
    points: ['Choose requests as the unit of exposure.', 'Pin the candidate and keep the baseline available.', 'Compare 50/1,000 with the trial limit.'],
  },
  transfer: {
    prompt: 'A corrected engine reaches the same decision point on a quiet morning. What happens under the unchanged rule?',
    exhibit: `Trial requests   240
Trial failures     0
Minimum sample   500 requests
Limit              1% trial errors
No separate emergency trigger fired.`,
    choices: [
      { label: 'Increase the share because no requests failed.', feedback: 'A clean early sample still misses the required number of trial requests.' },
      { label: 'Roll back because the minimum was missed.', feedback: 'The rule says to keep sampling below 500. There is no separate rollback signal here.' },
      { label: 'Hold the share and collect 260 more requests.', feedback: 'The candidate needs its own 500 requests. Holding exposure preserves the trial while closing that gap.' },
    ],
    correct: 2,
  },
  rule: 'Route only the intended share to a named candidate and judge its own error rate after the required sample.',
  sources: [
    { label: 'Safe deployment practices', url: 'https://learn.microsoft.com/en-us/azure/well-architected/operational-excellence/safe-deployments' },
    { label: 'Azure Container Apps traffic splitting', url: 'https://learn.microsoft.com/en-us/azure/container-apps/traffic-splitting' },
    { label: 'Ingress traffic CLI arguments', url: 'https://learn.microsoft.com/en-us/cli/azure/containerapp/ingress/traffic?view=azure-cli-latest' },
  ],
}
