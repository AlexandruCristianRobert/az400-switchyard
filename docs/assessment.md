# How to use the assessments

Start with the ten-item placement check before revising. Answer each item and record how sure you are. Review confident mistakes first. For each one, identify the line that changes the decision and say what would have to change for your original choice to work.

Keep the two 40-item rehearsals separate. Finish A under the timer, practise the weakest decisions and return to B on a later day. Each paper uses a different set of situations. Compare the kinds of errors across papers, especially in YAML and deployments. A raw practice percentage cannot predict a Microsoft scaled exam score.

## Coverage

The [Microsoft AZ-400 study guide effective July 27, 2026](https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/az-400) defines the five domain ranges. These are original practice exercises. The number of questions, response formats, local topic split, timing and cases are study design choices.

| Domain | Microsoft range | Placement | Each rehearsal |
| --- | ---: | ---: | ---: |
| Processes and communication | 10–15% | 1 | 5 |
| Source control | 10–15% | 1 | 5 |
| Build and release pipelines | 50–55% | 5 | 21 |
| Security and compliance | 10–15% | 2 | 5 |
| Instrumentation | 5–10% | 1 | 4 |

The short check deliberately samples two security decisions, distinguishing credential handling from scanning. Each rehearsal gives 11 decisions to YAML and deployments alone. All 19 app topics occur on each paper. The app splits three official skill groups for practice. Pipeline design maps to 3.3 and 3.4, deployment design and implementation to 3.5 and 3.6, and infrastructure as code to 3.7 and 3.9.

| App topic | Placement | Rehearsal A | Rehearsal B |
| --- | --- | --- | --- |
| 1.1 | — | a02, a14 | b01, b21 |
| 1.2 | p02 | a09, a31 | b09, b29 |
| 1.3 | — | a21 | b18 |
| 2.1 | p03 | a10, a28 | b10, b27 |
| 2.2 | — | a03, a19, a33 | b03, b19, b33 |
| 3.1 | — | a11, a24 | b05, b30 |
| 3.2 | p04 | a07, a22 | b04, b39 |
| 3.3 | — | a06, a29 | b08, b31 |
| 3.4 | p01, p05 | a01, a05, a15, a25, a39 | b02, b07, b16, b24, b40 |
| 3.5 | p06 | a08, a32, a35 | b14, b32, b35 |
| 3.6 | p07 | a16, a30, a36 | b13, b28, b36 |
| 3.7 | — | a20 | b22 |
| 3.8 | — | a18, a40 | b20, b34 |
| 3.9 | — | a23 | b11 |
| 4.1 | — | a04, a26 | b06, b38 |
| 4.2 | p08 | a17 | b23 |
| 4.3 | p09 | a12, a34 | b17, b25 |
| 5.1 | — | a27, a37 | b15, b26 |
| 5.2 | p10 | a13, a38 | b12, b37 |

## What changed

The earlier bank contains 321 items, including 148 on pipelines, 179 with exhibits and 33 with an option-level feedback field. The separate Pipeline Recall course supplied another 26 scenarios to check for overlap. This set adds 90 distinct prompts with exhibits, a source and a decision rule for each. All 378 choices have their own explanation.

The new situations include [pipeline-resource tag filters](https://learn.microsoft.com/en-us/azure/devops/pipelines/process/pipeline-triggers?view=azure-devops), [the timing of GitHub secret reads](https://docs.github.com/en/actions/reference/security/secrets), [containerized CodeQL builds](https://docs.github.com/en/code-security/tutorials/customize-code-scanning/run-in-a-container), [App Service session routing](https://learn.microsoft.com/en-us/azure/app-service/deploy-staging-slots) and [time series with missing intervals](https://learn.microsoft.com/en-us/kusto/query/make-series-operator?view=microsoft-fabric). The examples use fictional data. Code excerpts show the relevant scope and may intentionally contain the issue being diagnosed.

Each timed form includes four independent cases of four questions. The shared brief and first exhibit block stay constant, and each question supplies its own additional evidence. No answer from an earlier question is required. Each paper has 32 single-choice and eight select-two items. Both correct selections are required, in either order. The regular practice selector excludes these items by default.

## Review a teammate’s proposal

The 38 follow-up tasks in `src/assessment/peer.mjs` use the rail booking team’s day-to-day decisions. Each app topic has two fresh proposals. Use one after learning the skill, then return to the second after a delay. First agree or disagree with the claim. Choose the supporting reason only after making that judgment. A correct verdict with a weak reason is a useful signal to revisit the rule.

The app can import these independently of the placement and rehearsal items. Each task has a Boolean `agreed` key, a zero-based `correct` rationale index, three choices with feedback and its own technical source. The set balances 19 valid proposals with 19 that need correction, and its 114 rationales each have individual feedback.

## Content checks

Run `node --test tests/assessment*.test.mjs` from the app directory after dependencies are installed. The checks cover topic counts, contiguous case groups, shuffled choices, every answer subset and separation from ordinary practice. Selected calculations are recomputed from the exhibits. The tests parse YAML excerpts and inspect important fields. They do not execute cloud deployments, Git commands or KQL against a live service.

Product references were checked against first-party documentation on December 19, 2026. The 90 assessment items link to 81 distinct technical pages across Microsoft Learn, GitHub Docs, the Git LFS manual and the Git reference. The teammate reviews add 38 references, including 28 additional pages. Link syntax is checked offline. Recheck product behavior and relevant references when revising an item.
