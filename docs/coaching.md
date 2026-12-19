# Coaching after an answer

Use the feedback as a second attempt at the underlying decision. Explain the changed scenario before revealing its worked answer. Follow the activity link for hands-on practice, then try a different standalone question. The changed scenario in the explanation is a self-check. Opening it does not change a score, mark a lesson complete or count as a successful retry.

On the Review page, **Change the scenario** builds a set of up to five previously unanswered questions. A confident mistake has priority over other misses, followed by uncertain correct answers and corrected items awaiting delayed recall. Each situation has a separate answer history. Even a perfect run leaves the original items on their own review schedule. The section disappears when there are no unused alternatives or another set is open.

## How a recommendation is selected

If you answered any questions incorrectly on a retry during review, the report recommends the first of those questions in the original set. Otherwise, the report uses the risk totals to choose a topic and selects a question within that topic in the following order.

1. Confident mistake
2. Other mistake
3. Correct answer marked as a guess or uncertain
4. Incomplete answer
5. Otherwise correct answer flagged for review

Ties preserve the original question order. An omitted confidence rating carries no guess penalty. If no row requires attention, the selector returns `null`.

The selected question ID determines the exact activity. For example, an Azure Pipelines variable timing error opens `#/timing`, where the learner traces how task boundaries affect [template and macro evaluation](https://learn.microsoft.com/en-us/azure/devops/pipelines/process/variables?view=azure-devops). In the same objective, an error about consuming a published output in a stage condition opens `#/lab/signal` to practise [stage and job dependencies](https://learn.microsoft.com/en-us/azure/devops/pipelines/process/expressions?view=azure-devops). A pending App Service swap opens `#/slot` to explore [the preview and completion steps](https://learn.microsoft.com/en-us/azure/app-service/deploy-staging-slots).

Some specialized decisions have no dedicated simulator. In those cases the changed scenario addresses that exact rule, and the activity teaches a related prerequisite or next step. For example, after a question involving [GitHub matrix failures](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/run-job-variations), the exercise examines how a tolerated step failure affects the reported result. The original question’s source remains useful for the matrix-specific settings.

## Data and API

The 10 placement items, two 40-item rehearsals, 321 library questions and 95 matched follow-ups each have an individual entry. The 506 entries cover 168 activity destinations. Their changed scenarios include 463 open-ended exercises and 43 yes-or-no checks.

```js
import { coachRow, coaching, related } from './src/coach/index.mjs'

const row = coachRow(result, target.id)
const tip = coaching(row?.id)
const practice = related(row?.id, {
  exclude: result.rows.map(item => item.id),
  records: state.records,
  limit: 3
})
```

- `coachRow(result, topicId)` returns the original scored row or `null`. Omit the topic to consider all rows.
- `coaching(id)` returns a read-only card or `null`. Use `concept` and `advice` for context, `url` and `action` for navigation, and `check.prompt` and `check.answer` for the self-check. The `key` follows the app’s completion record format. A guide step links to its exact position and shares the guide’s completion key.
- `related(id, options)` returns a fresh list of question IDs. It applies exclusions, then prioritizes unseen items, older attempts and fewer tries. Ties retain the author's order. With no options the limit is three.

The 995 manually selected links give all 506 entries at least one alternative. The 95 additions consist of [34 pairs linked to placement and rehearsal decisions](rehearsal-extensions.md) and [27 alternatives linked to the library](topic-extensions.md). Each pair can be used without opening its original exam paper. There is no topic-wide fallback. Placement, rehearsal and case questions never appear as related practice. A follow-up set excludes its source question.

## Editing and verification

Author the row in its assessment or practice module under `src/coach`. Use the tuple order below. Supply the route without the leading `#/`. Single backticks mark short code examples in the question, answer or advice.

```js
[id, topic, concept, route, advice, candidateIds, prompt, answer]
```

Change one meaningful constraint, such as the branch, a time boundary or the scope reading an output. Give enough context to reason independently and explain why the result follows. Prefer a destination that lets the learner manipulate the same decision. If no good match exists, add a dedicated alternative in `src/extensions`. Each addition refers back to its source ID, inherits the associated activity link and supplies its own coaching and transfer prompt.

Run `node --test tests/coach.test.mjs` after edits. The tests exercise every ID against the actual question and activity catalogs, simulate individual errors, check valid completion keys, verify exclusions and create every related set through the real session initializer. Subject-matter relevance still needs editorial review.
