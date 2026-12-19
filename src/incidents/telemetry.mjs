export const telemetry = {
  id: '5.2',
  title: 'The three-second seat map',
  brief: 'The seat map opens instantly for most travelers. Some wait nearly three seconds while the overview still reports a low average. You have a Log Analytics workspace and one affected request to follow.',
  stakes: 'Find the slowest route at the 95th percentile and identify which direct call to inspect first. Separate evidence from guesses about the cause.',
  primer: {
    title: 'Read a Kusto query from top to bottom',
    text: 'Each pipe in Kusto Query Language (KQL) passes rows to the next operator. Use where to filter rows and summarize to calculate statistics for groups. In a distributed trace, OperationId groups related work and ParentId points to the immediate parent span.',
    example: `AppRequests
| where TimeGenerated >= ago(1h)
| summarize Calls = count() by Name`,
    why: 'This returns a count per request name. A p95 duration instead estimates the value at or below which about 95% of observations fall. It can expose slow requests hidden by an average.',
  },
  evidence: [
    {
      id: 'a',
      label: 'Host sample',
      caption: 'Application host during the affected request',
      body: `Mean CPU         34%
Memory in use    62%
Disk free        81%
Network drops     0
Interval         15 minutes`,
    },
    {
      id: 'b',
      label: 'Dashboard contract',
      caption: 'Columns expected after filtering the request rows',
      body: `One row for each Name
Include all request outcomes
Show the 95th percentile of DurationMs
Sort largest P95 first

Sample output
GET /seats    2830
GET /fares     460`,
    },
    {
      id: 'c',
      label: 'Trace extract',
      caption: 'Identifiers abbreviated consistently, durations in milliseconds',
      body: `AppRequests
Name         OperationId  Id   DurationMs
GET /seats   op72         r9   2870

AppDependencies
Target       OperationId  ParentId  DurationMs
seat-store   op72         r9        2410
photo-cache  op72         r9         130
journey-db   op81         r2        5100
map-index    op72         r5        2520`,
    },
    {
      id: 'd',
      label: 'Query ticket',
      caption: 'Workspace schema, one application and no sampling',
      body: `Window     last 30 minutes relative to query time
Measure    incoming requests, all route names
Exclude    dependencies from this first calculation

AppRequests      TimeGenerated, Name, DurationMs
AppDependencies  TimeGenerated, Target, DurationMs`,
    },
  ],
  steps: [
    {
      prompt: 'Which query opening selects the population the ticket asks you to measure?',
      choices: [
        { label: 'AppDependencies\n| where TimeGenerated >= ago(30m)', feedback: 'This counts outgoing calls. One incoming request can issue several dependencies and skew the population.' },
        { label: 'AppRequests\n| where TimeGenerated < ago(30m)', feedback: 'This keeps rows older than the cutoff. The recent slow requests would be excluded.' },
        { label: 'AppRequests\n| where TimeGenerated >= ago(30m)', feedback: 'AppRequests contains the incoming requests. The comparison keeps timestamps from the last 30 minutes.' },
      ],
      correct: 2,
      evidence: 'd',
      clue: 'The ticket states the direction of traffic, the workspace table names and the rolling window. It asks for every route before grouping.',
      hint: 'Decide which table contains a visitor’s request, then put a recent timestamp on the correct side of the cutoff.',
      outcome: 'The query returns recent incoming requests. The remaining task is to compare slow responses across routes.',
    },
    {
      prompt: 'Which continuation produces the requested statistic and row grouping?',
      choices: [
        { label: '| summarize P95 = avg(DurationMs) by Name\n| order by P95 desc', feedback: 'Renaming an average P95 does not compute a percentile. The slow group could still be hidden.' },
        { label: '| summarize P95 = percentile(DurationMs, 95) by Name\n| order by P95 desc', feedback: 'The percentile uses milliseconds for each request name, then descending order places the largest estimate first.' },
        { label: '| summarize P95 = percentile(DurationMs, 95) by Success\n| order by P95 desc', feedback: 'This groups by success or failure across all routes. It cannot produce one row per route name.' },
      ],
      correct: 1,
      evidence: 'b',
      clue: 'The dashboard contract specifies one row per Name, the 95th percentile and descending order. The sample result uses those route names.',
      hint: 'Check the aggregation function first. Then look for the grouping key after by.',
      outcome: 'GET /seats ranks first at 2,830 ms. The team opens a slow request from that route to investigate.',
    },
    {
      prompt: 'Which target is the longest direct dependency of the sampled request and therefore the first lead to inspect?',
      choices: [
        { label: 'journey-db at 5,100 ms', feedback: 'That is the largest number in the extract, but both the operation and parent belong to a different request.' },
        { label: 'seat-store at 2,410 ms', feedback: 'The operation matches op72 and the parent matches r9. It is the longer of the two direct calls, a lead worth testing across more traces.' },
        { label: 'map-index at 2,520 ms', feedback: 'It shares the operation but names r5 as its parent. It is not a direct call from r9.' },
      ],
      correct: 1,
      evidence: 'c',
      clue: 'The trace identifies request r9 in operation op72. Two rows match both identifiers. Compare their durations only after making that selection.',
      hint: 'A shared trace can contain more than one request. Match ParentId to the request Id.',
      outcome: 'The team compares seat-store spans across other slow and fast requests before attributing the delay to that service.',
    },
  ],
  recall: {
    prompt: 'Give a colleague the query logic and explain why the longest line in the trace was misleading.',
    model: 'Filter AppRequests to TimeGenerated >= ago(30m). Compute percentile(DurationMs, 95) by Name and sort descending. In operation op72, the direct children of r9 name it in ParentId. The 5,100 ms call belongs to op81, so seat-store is the strongest direct lead.',
    points: ['Choose the request table and recent window.', 'Group the percentile by route and rank descending.', 'Use operation and parent identity before comparing duration.'],
  },
  transfer: {
    prompt: 'Now you need every dependency anywhere in the same trace, including calls made by other spans. Which filter fits?',
    exhibit: `AppDependencies
// Trace op72 contains parents r9 and r5.
// Preserve all dependency rows for this operation.`,
    choices: [
      { label: "| where OperationId == 'op72'", feedback: 'OperationId follows the complete trace. Removing the parent restriction includes both direct and other related calls.' },
      { label: "| where ParentId == 'r9'", feedback: 'That keeps only dependencies directly attached to the original request and drops the r5 branch.' },
      { label: "| where Id == 'op72'", feedback: 'Id identifies an individual dependency call. The trace identifier belongs in OperationId.' },
    ],
    correct: 0,
  },
  rule: 'Filter the right telemetry population, group by the dimension you need and use trace relationships before interpreting durations.',
  sources: [
    { label: 'AppRequests workspace columns', url: 'https://learn.microsoft.com/en-us/azure/azure-monitor/reference/tables/apprequests' },
    { label: 'AppDependencies workspace columns', url: 'https://learn.microsoft.com/en-us/azure/azure-monitor/reference/tables/appdependencies' },
    { label: 'Kusto summarize', url: 'https://learn.microsoft.com/en-us/kusto/query/summarize-operator?view=azure-data-explorer' },
    { label: 'Kusto percentile estimates', url: 'https://learn.microsoft.com/en-us/kusto/query/percentiles-aggregation-function?view=microsoft-fabric' },
    { label: 'Application Insights telemetry correlation', url: 'https://learn.microsoft.com/en-us/azure/azure-monitor/app/data-model-complete' },
  ],
}
