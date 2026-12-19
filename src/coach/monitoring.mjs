export default [
  [
    "cp-alert-route", "5.1", "A fired alert with no notification", "investigate/5.1",
    "Trace the fired alert to its action group, receiver and any matching suppression rule.", ["cp-shared-oncall","cp-log-alert","cp-maintenance-overlap"],
    "An alert appears as fired in Azure Monitor, but the duty phone is silent. Which part of the chain should the team check first?",
    "The condition already fired. Check action group attachment, receiver configuration and applicable alert processing rules."
  ],
  [
    "cp-metric-log", "5.1", "Metric versus log alerts", "guide/5.1/2",
    "Decide whether the desired condition is already a numeric time series or needs a query.", ["cp-signal-map","cp-log-alert"],
    "The requirement changes from a CPU threshold to the number of failed requests per route in workspace logs. Which type of alert now fits?",
    "Use a log search alert with the route query and threshold. The original platform metric alone cannot supply that breakdown."
  ],
  [
    "cp-log-alert", "5.1", "Acting on query results", "brief/5.1-01",
    "Match the alert’s evaluated value to the query output and connect the response separately.", ["cp-signal-map","cp-metric-log","cp-alert-route"],
    "A workbook already shows failed requests grouped by route. What makes that query evaluate repeatedly and notify operations when the threshold is met?",
    "Configure a scheduled log search alert with the intended condition and an action group for its response."
  ],
  [
    "cp-signal-map", "5.1", "Selecting an alert signal", "guide/5.1/2",
    "Identify the event source before choosing how Azure Monitor should evaluate it.", ["cp-metric-log","cp-log-alert","cp-subscription-export"],
    "The team needs a notification when an Azure resource group is deleted. What is the right signal source?",
    "The deletion is a control-plane event. Use an Activity Log alert for that event and connect the required response."
  ],
  [
    "cp-shared-oncall", "5.1", "Reusing action groups", "guide/5.1/3",
    "Separate what each alert detects from the common notification path they all use.", ["cp-alert-route","cp-log-alert"],
    "Six rules have different thresholds but must always call the same duty workflow. Where should its destination be maintained?",
    "Use a shared action group referenced by those rules. Changing the common action updates that notification path without editing each threshold."
  ],
  [
    "cp-availability", "5.1", "Synthetic availability checks", "review/peer/peer-5.1-b",
    "Identify the endpoint, locations and retry policy used by the availability test.", [],
    "The booking endpoint receives no real traffic overnight. How can operations still detect an HTTP availability failure?",
    "Run recurring synthetic requests, such as a standard Application Insights availability test, and alert on its results."
  ],
  [
    "cp-diagnostic", "5.1", "Resource log collection", "guide/5.1/1",
    "Trace the resource log category through diagnostic settings to the intended workspace.", ["cp-diagnostic-routing","cp-subscription-export"],
    "A resource’s platform metrics are visible and healthy, but no resource logs appear in the team’s workspace. What should the operator verify?",
    "Check the resource’s diagnostic settings, selected log categories and destination. Native platform metrics do not confirm resource-log routing."
  ],
  [
    "cp-pods", "5.1", "Kubernetes container log collection", "brief/5.1-04",
    "Find the configured Container insights workspace and inspect the stream and namespace filters.", [],
    "Pod stdout is missing from one namespace while stderr arrives. Which settings should you inspect before changing the KQL query?",
    "Verify the Container insights collection settings for stdout and any exclusions affecting that namespace, then confirm the destination workspace."
  ],
  [
    "cp-outgoing", "5.1", "Outgoing dependency calls", "compare/signal",
    "Follow the direction of the call from the perspective of the instrumented service.", ["cp-trace-join","cp-parent"],
    "The fares API receives a customer request and calls an inventory API. In the fares service, which operation is the dependency?",
    "The outbound call to inventory. The customer’s incoming operation is a request from the fares service’s perspective."
  ],
  [
    "cp-instrument", "5.1", "Comparing service health", "brief/5.2-02",
    "Keep the operation, audience and observation windows comparable when measuring a suspected slowdown.", ["cp-p95","cp-ratio-window"],
    "An API’s total failures double after traffic triples. Which comparisons should the team make before declaring a regression?",
    "The failure proportion fell to two-thirds of its previous value. Compare rates and latency for equivalent operations and traffic populations."
  ],
  [
    "cp-maintenance-overlap", "5.1", "Overlapping processing rules", "investigate/5.1",
    "Check every processing rule matching the fired alert and identify any suppression action.", ["cp-maintenance-scope","cp-alert-boundary","cp-alert-route"],
    "One processing rule adds the emergency action group. Another matching rule suppresses notifications. Does the added group still page under that overlap?",
    "No. Suppression takes precedence. Exclude critical alerts from the suppression criteria if they must continue to page."
  ],
  [
    "cp-maintenance-scope", "5.1", "Targeted maintenance silence", "investigate/5.1",
    "Check the exact resources, alert filters and maintenance schedule before suppressing notifications.", ["cp-maintenance-overlap","cp-alert-boundary"],
    "One test service has weekly maintenance. How can the team preserve its alert history while keeping production notifications unaffected?",
    "Use a narrowly scoped, scheduled alert processing rule to suppress the intended notifications. Fired alerts remain available for review."
  ],
  [
    "cp-alert-boundary", "5.1", "Subscription boundaries for alerts", "guide/5.1/3",
    "Separate the scope of a processing rule from the filters it applies inside that scope.", ["cp-maintenance-scope","cp-maintenance-overlap"],
    "A processing rule in subscription A has a matching service-name filter. Can it silence a service with the same name in subscription B?",
    "No. An alert processing rule operates within its own subscription. Configure an appropriately scoped rule in B if needed."
  ],
  [
    "cp-diagnostic-routing", "5.1", "Cross-subscription log routing", "guide/5.1/1",
    "Trace both the source resource and destination workspace before diagnosing routing permissions.", ["cp-diagnostic","cp-subscription-export"],
    "The application and shared workspace are in different subscriptions in the same tenant. Can a diagnostic setting connect them?",
    "Yes. For a supported resource, configure a diagnostic setting with the necessary permissions on both source and destination."
  ],
  [
    "cp-subscription-export", "5.1", "Exporting management activity", "guide/5.1/1",
    "Identify whether the event originates in Azure management, the resource itself or application telemetry.", ["cp-diagnostic","cp-diagnostic-routing","cp-signal-map"],
    "An application dashboard records every request, yet a resource group deletion is absent from its workspace. What should be exported for administrative history?",
    "Route the subscription Activity Log to Log Analytics through diagnostic settings. Application request telemetry covers a different event source."
  ],
  [
    "cp-sky-route", "5.1", "Availability and incident response", "investigate/5.1",
    "Connect a synthetic test to the alert condition and then to a receiver that can respond.", ["cp-availability","cp-alert-route","cp-shared-oncall"],
    "An action group can reach the on-call team during a test notification. What should the service add to detect an unresponsive public upload endpoint?",
    "Add a suitable availability test and an alert rule that evaluates its results and invokes that action group."
  ],
  [
    "cp-kql-time", "5.2", "KQL time boundaries", "build/kql",
    "Name the time window before selecting or ordering any rows.", ["cp-kql-pairs","cp-kql-order","cp-bucket"],
    "A query sorts by `TimeGenerated` descending and takes the newest 20 records. Where should a 30-minute filter go if you must exclude future timestamps too?",
    "Before sorting and taking 20, add `where TimeGenerated between (ago(30m) .. now())`. This limits both ends of the interval."
  ],
  [
    "cp-kql-group", "5.2", "Grouping request counts", "build/kql",
    "Name the dimension that should produce one result row and use it in the aggregation.", ["cp-kql-pairs","cp-kql-order","cp-aggregate-filter"],
    "A query filters to failed requests. What changes if `summarize count()` becomes `summarize count() by Name`?",
    "The result moves from a single total to a separate failed-request count for each operation name."
  ],
  [
    "cp-bucket", "5.2", "Fixed time bins", "build/kql",
    "Identify the timestamp column and choose a bin width that matches the reporting question.", ["cp-five-minute-total","cp-kql-time","cp-kql-group"],
    "Requests arrive at 10:01, 10:04 and 10:05. With five-minute bins aligned to the hour, which counts belong to 10:00 and 10:05?",
    "Two rows belong to the 10:00 bin. The 10:05 row starts the next bin, which contains one row."
  ],
  [
    "cp-kql-pairs", "5.2", "Filtering, selecting and aggregating", "build/kql",
    "Track whether each KQL operator changes rows, columns or the level of aggregation.", ["cp-kql-order","cp-aggregate-filter","cp-kql-group"],
    "A query runs `project Name, TimeGenerated`, then tries `where Success == false`. Why does it fail?",
    "The projection dropped `Success`. Move the filter earlier or retain `Success` in the projection until the filter is complete."
  ],
  [
    "cp-kql-order", "5.2", "Ordering a KQL pipeline", "build/kql",
    "Track when each filter field exists and when the count for ranking first becomes available.", ["cp-aggregate-filter","cp-kql-pairs","cp-kql-group"],
    "A query must rank operations by failed request count. When does its `Failures` column become available for sorting?",
    "Filter the failed rows, then run `summarize Failures = count() by Name`. The next operator can use `top 10 by Failures desc`."
  ],
  [
    "cp-trace-join", "5.2", "Correlating a distributed trace", "investigate/5.2",
    "Group rows by the propagated operation identifier before tracing each direct parent-child link.", ["cp-parent","cp-dependency-join","cp-outgoing"],
    "Two calls share an `OperationId`. Does that prove one directly invoked the other?",
    "No. They may be siblings in a wider trace. Match the child’s `ParentId` to the parent span’s `Id` within that operation."
  ],
  [
    "cp-trace-critical", "5.2", "Parallel dependency latency", "investigate/5.2",
    "Draw the overlapping calls and locate the endpoint that finishes last before the request can return.", ["cp-longest","cp-bottleneck"],
    "A request waits for two calls that start together and finish at 300 and 900 ms. What happens to the join if the 300 ms call becomes instant?",
    "The join still waits 900 ms for the other call. Improving the shorter branch alone saves no time at that join."
  ],
  [
    "cp-weight", "5.2", "Sampled request counts", "build/kql",
    "Build an unsampled request count, then explain how `ItemCount` changes the calculation.", ["cp-sample-rate","cp-five-minute-total"],
    "Three retained rows have `ItemCount` values 2, 5 and 8. Which estimate should replace the raw row count for represented requests?",
    "Use `sum(ItemCount)` to estimate 15 requests. The stored-row count is three, which answers a different question."
  ],
  [
    "cp-p95", "5.2", "Tail latency", "brief/5.2-02",
    "Compare median and upper-percentile durations for the same operation over comparable windows.", ["cp-instrument","cp-load-threshold"],
    "A release cuts median latency in half. Its p95 is unchanged at 800 ms. What improved and what remains uncertain?",
    "Typical latency improved. The measured upper percentile stayed flat. Examine individual slow requests before claiming an improvement for those users."
  ],
  [
    "cp-parent", "5.2", "Direct span relationships", "investigate/5.2",
    "Match the operation first, then compare the direct parent identifier with the specific request span.", ["cp-trace-join","cp-dependency-join","cp-outgoing"],
    "Request R calls A, and A calls B. All share one `OperationId`. Which call has `ParentId` equal to R’s Id?",
    "A is the direct child of R. B belongs to the same trace but its parent is A."
  ],
  [
    "cp-five-minute-total", "5.2", "Weighted time buckets", "guide/5.2/2",
    "Combine the time bin and service dimension, then select an aggregate that respects sampling.", ["cp-weight","cp-sample-rate","cp-bucket"],
    "One role has two sampled rows with `ItemCount` 4 and 6 inside one five-minute bin. A second role has `ItemCount` 8. What totals should a per-role summary return?",
    "Ten for the first role and eight for the second. Group by role and time bin and sum `ItemCount` in each group."
  ],
  [
    "cp-ratio-window", "5.2", "Combining unequal traffic windows", "review/peer/peer-5.2-b",
    "Preserve both the failure count and total requests in each window before computing the overall rate.", ["cp-sample-rate","cp-cohort"],
    "The morning has one failure in ten requests and the evening has nine in 990. What is the combined failure percentage?",
    "1%. Combine ten failures and 1,000 requests before division. Averaging the two percentages would overemphasize morning traffic."
  ],
  [
    "cp-aggregate-filter", "5.2", "Filtering after aggregation", "build/kql",
    "Track when raw rows become groups and when each new column name enters scope.", ["cp-kql-order","cp-kql-group","cp-kql-pairs"],
    "A report needs only operations with over ten failed request rows. Where does the threshold go?",
    "Filter to failed rows first. After `summarize Failures = count() by Name`, use `where Failures > 10` on the grouped counts."
  ],
  [
    "cp-sample-rate", "5.2", "Weighted failure rates", "review/peer/peer-5.2-b",
    "Keep the full denominator in a rate, then scale both numerator and denominator for sampled data.", ["cp-weight","cp-five-minute-total","cp-ratio-window"],
    "One failed row represents three requests and two successful rows represent 27 and 70. What failure rate do the stored weights imply?",
    "3%. The failed weight is three and the total is 100. Counting one failed row out of three would ignore sampling."
  ],
  [
    "cp-dependency-join", "5.2", "Tracing a nested dependency", "investigate/5.2",
    "Identify the exact upstream span and test the direct parent field on each candidate dependency.", ["cp-trace-join","cp-parent","cp-trace-critical"],
    "Inventory and Pricing are sibling calls in one operation. A database dependency has Inventory’s span ID as its parent. Which branch does it belong to?",
    "Inventory. The operation groups related work, while the parent span identifies the immediate caller."
  ],
  [
    "cp-sky-tail", "5.2", "Latency behind a healthy probe", "brief/5.2-02",
    "Inspect the slow-response tail separately from the result of an availability check.", ["cp-p95","cp-instrument","cp-availability"],
    "A synthetic check succeeds and the median barely moves, but p95 triples on uploads. Which signal should guide the next performance investigation?",
    "Inspect slow upload requests and their dependency spans. A successful availability probe cannot exclude poor latency for a subset of real traffic."
  ],
  [
    "cp-sky-span", "5.2", "Finding a slow parallel dependency", "investigate/5.2",
    "Read the actual start and finish of each dependency before choosing the branch that delays the response.", ["cp-trace-critical","cp-parent","cp-longest"],
    "Two calls must both finish. One runs from 0 to 700 ms and another from 600 to 1,000 ms. Which call finishes last despite having a shorter duration?",
    "The second call. Its 400 ms duration ends at 1,000 ms, after the first call finishes at 700 ms."
  ],
  [
    "cp-sky-trace", "5.2", "Trace versus span IDs", "investigate/5.2",
    "Follow an incoming request and an outgoing dependency, then check how their identifiers are related.", ["cp-trace-join","cp-parent","cp-dependency-join"],
    "Which identifiers can spans share across a transaction, and which identify the individual calls?",
    "The trace uses a shared operation identifier. Each span needs its own identifier so parent links can reconstruct the call chain."
  ],
  [
    "cp-sky-query", "5.2", "Time-binned averages", "build/kql",
    "Select the intended duration statistic and group by a fixed interval after filtering the right operation.", ["cp-bucket","cp-kql-pairs","cp-kql-group"],
    "For the same upload rows in `AppRequests`, the team now wants p95 for each ten-minute interval. How should the aggregation change?",
    "Use `summarize percentile(DurationMs, 95) by bin(TimeGenerated, 10m)`. Both the requested statistic and the window changed."
  ],
  [
    "cp-sky-sampling", "5.2", "Weighted incident proportions", "review/peer/peer-5.2-b",
    "Check the denominator on an unsampled query, then replace raw counts with represented request totals.", ["cp-sample-rate","cp-weight","cp-ratio-window"],
    "One of four stored requests failed. It has `ItemCount` 5 and the successful rows together represent 195 requests. Which percentage estimates the failure rate?",
    "2.5%. The failed row represents five of 200 requests. Raw row counts would misleadingly suggest 25%."
  ]
]
