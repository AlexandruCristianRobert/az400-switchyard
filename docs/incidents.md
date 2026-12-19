# Switchyard investigation guide

Each case starts with a short explanation, four exhibits and three decisions. For each decision, pick the exhibit that establishes the constraint and the action that satisfies it. A useful answer names the exact number, line or setting that ruled out the closest alternative.

After the third decision, close the exhibits and explain what happened in your own words. Compare your reasoning with the three recall points. The transfer question changes a constraint so you can test whether your rule still applies.

## Choose a case

The topic numbers organize this course. Microsoft groups the work differently in its [AZ-400 study guide effective July 27, 2026](https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/az-400). Build and release pipelines account for 50–55% of the published exam outline. Start with 3.4, 3.5 and 3.6 if YAML and releases need the most practice.

| Topic | Investigation | Skill to explain afterward |
| --- | --- | --- |
| 3.4 | The missing ski pass | Trace a push through path filters, job dependencies and an output condition. |
| 3.5 | The reassuring green dashboard | Select a rollout and judge its health using the right requests. |
| 3.6 | Postcards from the wrong valley | Distinguish a pending slot preview, a completed swap and a feature rollout. |
| 3.1 | The map with two legends | Choose feed permissions, promote a tested version and apply SemVer. |
| 3.2 | One seat, two tickets | Preserve failed test reports and enforce coverage on changed lines. |
| 3.3 | The printer that works only upstairs | Separate network access, worker capabilities and parallel capacity. |
| 3.7 | A rehearsal aimed at the live box office | Review the target of an infrastructure change and decide how to handle drift. |
| 3.8 | The brochure nobody can reproduce | Distinguish cached inputs, required outputs and retention. |
| 3.9 | The gallery with no mountains | Select the right Bicep scope, pass module outputs and constrain inputs. |
| 4.1 | The silent audio guide | Match identity lifetime, role and permission scope to the actor. |
| 4.2 | The voucher job lost its login | Locate the failed step in a federated login and secret read. |
| 4.3 | The timetable that passed the wrong scan | Match a scan to its input and the moment it can act. |
| 2.1 | The fix stuck in the merge queue | Backport a correction, renew reviews and test the queued commit. |
| 2.2 | The festival poster lost its captions | Recover a file, mark a release and track large artwork. |
| 1.1 | The bug with no trail | Connect a work item, code change, dependency and acceptance test. |
| 1.2 | The week the reviews piled up | Calculate elapsed delivery times and query the review queue. |
| 1.3 | Three announcements for one timetable | Organize release notes and handle webhook redelivery. |
| 5.1 | The empty departures page | Test real page content and control who receives alerts. |
| 5.2 | The three-second seat map | Filter workspace logs, rank routes and follow direct calls in a trace. |

Switchyard, its workloads, incident histories and numerical thresholds are fictional. Use the policy in each exhibit for that case. The primary references in each investigation explain the underlying product behavior. A case score measures these exercises only and cannot predict an exam score.

## Content and verification

- [Incident catalog](../src/incidents/index.mjs) exports 19 investigations. Each uses local exhibit IDs and zero-based answer indexes.
- [Glossary](../src/incidents/glossary.mjs) exports 100 entries independently. Each entry has a topic, searchable aliases, a short definition, a worked example, a distinction and a primary reference.
- [Case tests](../tests/incidents.test.mjs) check every evidence and answer pairing, transfer answers, position balance, YAML structure and selected calculations.
- [Glossary tests](../tests/incidents-glossary.test.mjs) check coverage, unique lookup names, one-line examples, references, syntax and numerical examples.

Run `node --test tests/incidents.test.mjs tests/incidents-glossary.test.mjs` from the Switchyard project root. The tests run locally and do not contact Azure, GitHub or external documentation sites. The short code exhibits illustrate only the lines that matter to the decision. Treat them as excerpts when practicing in a real project.
