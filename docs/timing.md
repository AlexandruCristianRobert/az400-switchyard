# Variable timing lab

Open `#/timing` from Labs. Allow about 12 minutes. The learner traces two prepared Azure Pipelines files, compares one-line edits and then works through three other files without seeing feedback until submission.

## Teaching sequence

1. **One job, about four minutes.** The proof script has two references to `cover`. Azure expands the template while building the plan. A logging command changes the value seen by later tasks. Moving a read across a task boundary changes the first printed line. Replacing the final template with a macro changes the last line.
2. **Two jobs, about five minutes.** The Proof job sends a named output to Print. The learner follows the producer step, the runtime lookup and the consumer task. Switching the publisher to a template and switching the consumer to its own variable produce the same incorrect printout. The trace shows the first place each run diverges.
3. **Independent check and review, about three minutes.** Predict two log lines, identify the correct same-job output macro and map a dependency output into a different job. Choices can be revised before submission. The review shows relevant YAML, the chosen answer, the correct answer and the reason.

## Boundaries

The lesson models ordinary Bash tasks with nonsecret text, simple jobs in one stage and a direct dependency. Each supplied variation has one edited YAML line. Values are authored in `src/timing/content.mjs`. This module does not parse learner input, evaluate scripts, start a pipeline or connect to Azure. Blank markers in the final two questions are placeholders. The lab makes no claims about deployment job output keys, cross-stage mappings, matrix jobs or unbound variables.

The distinction between syntax forms follows [Define variables](https://learn.microsoft.com/en-us/azure/devops/pipelines/process/variables?view=azure-devops). The order of evaluation follows [Pipeline runs](https://learn.microsoft.com/en-us/azure/devops/pipelines/process/runs?view=azure-devops). The output examples apply [Set variables in scripts](https://learn.microsoft.com/en-us/azure/devops/pipelines/process/set-variables-scripts?view=azure-devops) and [Expressions](https://learn.microsoft.com/en-us/azure/devops/pipelines/process/expressions?view=azure-devops).

## Progress and import

`src/timing/model.mjs` contains pure transitions and `validTimingDraft(value)`. Call the validator before accepting a backup. A valid version 1 draft has the fields below.

| Field | Meaning |
| --- | --- |
| `version` | The number 1 |
| `phase` | `trace`, `compare`, `transfer` or `review` |
| `lesson` and `step` | Zero-based indexes of the current file and question |
| `pick` | Pending guided prediction index or null |
| `answers` | Committed guided prediction indexes, in order |
| `variants` | One selection per lesson, with 0 for no edit and 1 or 2 for the last selected edit |
| `transfer` | Independent choices in order, retained while navigating back and forth |

`src/timing/progress.mjs` uses the app’s `setDraft` and `mark` helpers with key `timing`. Completion is recorded on submission of the third independent question. The completion record has topic `3.4`, `count` of 3, current `hits` and a preserved `firstHits`. A score of zero is a valid result. Replay resets the draft and keeps the original evidence. The guided readings stay separate from the independent score and the practice question history.

Run `node --test tests/timing*.test.mjs` from this project directory to check the YAML, expected values, editing paths, completion rules, imports and replay behaviour.
