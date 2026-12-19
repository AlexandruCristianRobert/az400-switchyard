export const metrics = {
  id: '1.2',
  title: 'The week the reviews piled up',
  brief: 'The refund team says a ticket takes three days. Support says five. Meanwhile a board column keeps growing even though the number of people writing code has doubled.',
  stakes: 'Reconcile the two clocks, locate where work is accumulating and give the team a query that finds untouched review items every morning.',
  primer: {
    title: 'Choose a start event and an end event',
    text: 'In Azure Boards, lead time runs from creation to completion. Cycle time starts when work first enters progress. Both count elapsed time, including waits inside their interval. A cumulative flow diagram shows how many items occupy each board column over time.',
    example: `Created  Mon 09:00
Started  Tue 09:00
Done     Wed 09:00
Lead 48 hours, cycle 24 hours`,
    why: 'Use a growing band to decide where to look. Use a work item query to find specific items. In Work Item Query Language (WIQL), @Today means midnight at the start of today.',
  },
  evidence: [
    {
      id: 'a',
      label: 'Morning query',
      caption: 'Custom process, team uses one time zone',
      body: `SELECT [System.Id] FROM WorkItems
WHERE [System.TeamProject] = @Project
  AND [System.WorkItemType] = 'Bug'
  AND [System.State] = 'Review'
  AND <date clause>

Find items with no edit since midnight three days ago.
Today 10 June. Cutoff 7 June at 00:00, strictly earlier.`,
    },
    {
      id: 'b',
      label: 'Service log',
      caption: 'Refund service incident, Thursday',
      body: `Refund API outage     11:10
Service recovered     11:34
Requests affected     180
Deployment rollback   none`,
    },
    {
      id: 'c',
      label: 'Column counts',
      caption: 'Vertical thickness of each band in the cumulative flow diagram, in items at day end',
      body: `Column         Mon  Tue  Wed  Thu
Development      5    5    4    5
Review           2    5    9   13
Ready to ship    3    2    3    3
Done            44   48   51   55

No changes to column mappings this week.`,
    },
    {
      id: 'd',
      label: 'Refund bug 204',
      caption: 'Azure Boards history, one time zone and no daylight-saving shift',
      body: `01 Jun 08:00    Created
03 Jun 08:00    Active, first In Progress state
04 Jun 08:00    Review, still In Progress
06 Jun 08:00    Closed, Completed

Use elapsed calendar hours, including review.`,
    },
  ],
  steps: [
    {
      prompt: 'What lead and cycle times should the two teams report for the completed refund bug?',
      choices: [
        { label: 'Lead 72 hours, cycle 120 hours', feedback: 'That reverses the two starts. Creation comes two days before work begins, so lead time must be longer.' },
        { label: 'Lead 120 hours, cycle 24 hours', feedback: 'Only 24 hours elapsed before review. Work was still in progress during review and cycle time runs to completion.' },
        { label: 'Lead 120 hours, cycle 72 hours', feedback: 'Creation to closure spans five days. Active to closure spans three days, including the two days in review.' },
      ],
      correct: 2,
      evidence: 'd',
      clue: 'The item history gives the two different starting events and one completion. Review stays in the In Progress category.',
      hint: 'Use the same finish time twice. Move only the starting point.',
      outcome: 'Support and engineering agree both figures are valid. The 48-hour gap came before active work began.',
    },
    {
      prompt: 'Which change in the flow diagram gives the strongest reason to investigate a queue of unfinished work?',
      choices: [
        { label: 'Review gained 11 items. Adjacent columns ended unchanged.', feedback: 'More work entered review than left it over the period. Investigate age, capacity and blockers before concluding why.' },
        { label: 'Done grew by 11 items over the same four snapshots.', feedback: 'A cumulative completed count usually grows as work finishes. Those 11 items are no longer waiting.' },
        { label: 'Development briefly fell by one item before recovering.', feedback: 'That column ended where it started. Its small fluctuation does not show sustained accumulation.' },
      ],
      correct: 0,
      evidence: 'c',
      clue: 'Review expands from 2 to 13. Development and Ready to ship finish at their starting counts, while Done represents completed work.',
      hint: 'Look for more items in an unfinished column. A growing completed total has a different meaning.',
      outcome: 'The team inspects the review queue before assigning more work to development.',
    },
    {
      prompt: 'Which WIQL clause completes the saved query so the cutoff moves forward each day?',
      choices: [
        { label: '[System.CreatedDate] < @Today - 3', feedback: 'An old bug edited today would match. The team needs the last change, regardless of creation time.' },
        { label: '[System.ChangedDate] < @Today - 3', feedback: 'ChangedDate tests the most recent edit. Strictly less than midnight three days ago excludes anything touched at or after the cutoff.' },
        { label: '[System.ChangedDate] >= @Today - 3', feedback: 'That selects recent edits, including an edit at midnight on 7 June. The desk wants the opposite group.' },
      ],
      correct: 1,
      evidence: 'a',
      clue: 'The unfinished query already restricts project, type and state. Its remaining requirement is a rolling cutoff on the most recent edit.',
      hint: 'Would a month-old bug edited this morning belong in the result?',
      outcome: 'The daily query finds untouched review bugs. A comment or edit can remove an item from this list even if it stays in Review.',
    },
  ],
  recall: {
    prompt: 'Explain the two delivery figures and how you would investigate the growing column without assuming the cause.',
    model: 'Lead time is 120 hours from creation and cycle time is 72 hours from first active work. Review grew by 11, so inspect that queue. Filter bugs in Review by ChangedDate before @Today - 3 to find items with no recent edits.',
    points: ['Choose the two start events and the common finish.', 'Read the growth of unfinished review work.', 'Use a rolling cutoff on the most recent change.'],
  },
  transfer: {
    prompt: 'The same item reopens. What elapsed cycle time does the Azure Boards widget now measure?',
    exhibit: `03 Jun 08:00   first Active
06 Jun 08:00   Closed
08 Jun 08:00   Active again
09 Jun 08:00   final Closed
No clock change during this period.`,
    choices: [
      { label: '24 hours, from the latest activation', feedback: 'Reopening does not reset the original cycle start. This ignores the first period of work.' },
      { label: '96 hours, adding the two active periods', feedback: 'That subtracts the two days spent closed. The widget includes that interval when work is reactivated.' },
      { label: '144 hours, from first start to final close', feedback: 'Six elapsed days cover both active periods and the closed interval. Azure Boards uses the first start and the final completion.' },
    ],
    correct: 2,
  },
  rule: 'Choose event boundaries before calculating a metric, then use a flow diagram and a precise query to investigate waiting work.',
  sources: [
    { label: 'Lead time, cycle time and reactivation', url: 'https://learn.microsoft.com/en-us/azure/devops/report/dashboards/cycle-time-and-lead-time?view=azure-devops' },
    { label: 'Azure Boards cumulative flow diagrams', url: 'https://learn.microsoft.com/en-us/azure/devops/report/dashboards/cumulative-flow?view=azure-devops' },
    { label: 'WIQL syntax', url: 'https://learn.microsoft.com/en-us/azure/devops/boards/queries/wiql-syntax?view=azure-devops' },
    { label: 'Query date macros', url: 'https://learn.microsoft.com/en-us/azure/devops/boards/queries/query-by-date-or-current-iteration?view=azure-devops' },
  ],
}
