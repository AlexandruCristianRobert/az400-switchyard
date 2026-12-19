# Using the last twelve study days well

The [July 2026 Microsoft outline](https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/az-400) assigns 50–55% to building and releasing software through pipelines. That makes a broken delivery pipeline a useful place to start. When you fix one, you can practise source control, access, testing, observability and deployment together. The app maps the outline to 112 individual tasks in 19 topics. The task numbers and time estimates belong to Switchyard.

## Begin with a decision

[Start today](https://alexandrucristianrobert.github.io/az400-switchyard/#/). Set aside 20 minutes for the ten opening questions. Mark uncertainty even when an answer looks plausible. The app uses that distinction when choosing a follow-up. At the end pick one error, point to the evidence that rules out your answer, then try the recommended activity. You can change today's time without changing the rest of the week.

For a concrete example, [open the YAML investigation](https://alexandrucristianrobert.github.io/az400-switchyard/#/investigate/3.4). Work out why the package appeared while a check was still running. In [Wait for both checks](https://alexandrucristianrobert.github.io/az400-switchyard/#/lab/join), edit the file, run the tests and explain why it works even when the slower check fails. For more practice, [design the dependency graph](https://alexandrucristianrobert.github.io/az400-switchyard/#/designer/join), compare the generated Azure and GitHub files and change the number of job slots. Predict the finish time before you run the model.

## Where the time goes

The example uses a December 19 start, a December 31 target and three hours each day. The plan reserves two five-minute breaks on a full three-block day. Estimates include thinking and checking time. Finishing an activity records an outcome, regardless of how quickly it happened.

| Date in December | Question to be able to answer before stopping |
| --- | --- |
| 19 | Which dependency is missing, and can a failed test still publish its report? |
| 20 | Does this run need another agent, a parallel job or a different trigger? |
| 21 | Which signal would stop this release, and how would you recover without rebuilding? |
| 22 | Can you trace the same artifact through environments and explain which resource Bicep changes? |
| 23 | Which identity needs access, where does the permission belong and how should a secret rotate? |
| 24 | Which branch rule prevents a stale approval from reaching production? |
| 25 | Which work item, change and build show where a delay began? |
| 26 | Which query or alert distinguishes user impact from a harmless spike? |
| 27 | Take [rehearsal A](https://alexandrucristianrobert.github.io/az400-switchyard/#/paper/a). Which two missed decisions share a cause? |
| 28 | Can you solve a changed version with the previous solution closed? |
| 29 | Take [rehearsal B](https://alexandrucristianrobert.github.io/az400-switchyard/#/paper/b). Which errors returned, and did you leave time to review? |
| 30 | Can you explain the last few uncertain decisions aloud without notes? Stop after the short review. |
| 31 | Check the actual booking, time zone, ID rules and check-in instructions. |

The schedule uses the browser's local dates. [Edit the plan](https://alexandrucristianrobert.github.io/az400-switchyard/#/route) to change a date, reserve days off or switch the domain order. If you have less time, focus on the assigned tasks, then stop. Optional activities are available when you need an extra example. A day under 80 minutes cannot fit an 80-minute rehearsal. The app reserves the last available study day for lighter work on plans with at least four study days. One or both rehearsals can drop out of a shorter schedule.

[By skill](https://alexandrucristianrobert.github.io/az400-switchyard/#/route/skills/3.4) shows where a topic occurs. Choose a bar to see the activities assigned to that day. A plus sign marks a day with only optional work for that topic. Times use the main plan, including work you completed early. The forecast can change as you answer questions. Mixed sets, papers and breaks have no single topic and do not add minutes to any bar. Use the daily view for the full time commitment.

## After a busy day

Open [Exam objectives → No practice](https://alexandrucristianrobert.github.io/az400-switchyard/#/objectives/open) and choose 5, 10 or 20 minutes in **Quick catch-up**. The two suggestions are alternatives. Try the unseen questions if you want to test your reasoning across tasks. Choose the exercise if you need to make something work. A filter such as *3.4* restricts both suggestions. A pinned task takes priority, followed by topics from earlier days.

The time is an estimate. No new timer starts. A wrong answer counts as an attempt and returns in Review. Aim to explain the rule on a later day, even after the list of untouched tasks is empty. The two rehearsal papers keep their own questions.

## How to practise

| When this happens | Try this next | Why |
| --- | --- | --- |
| You know the term but cannot write the file | Read a labelled example. Rebuild a short fragment. Complete a partial file and write the changed version from a blank editor. | [Worked examples with labelled goals](https://link.springer.com/article/10.1186/s40594-020-00222-7) and the [Parsons problems review](https://juholeinonen.com/assets/pdf/ericson2022parsons.pdf) inform the sequence. A separate writing step checks whether you can generate the syntax. |
| Two mechanisms look interchangeable | Predict both results, change one setting and explain which constraint changed the choice. | [Research on interleaving](https://bera-journals.onlinelibrary.wiley.com/doi/full/10.1002/rev3.3266) highlights the value of discriminating between similar categories. The YAML pairs cover Azure Pipelines and GitHub Actions in both directions. |
| You got it right by guessing | Read why the distractor fails and flag the answer. Close the page before trying the new situation. | [Butler, Karpicke and Roediger](https://pubmed.ncbi.nlm.nih.gov/18605878/) studied feedback after a correct response given with low confidence. The review queue gives these decisions another chance. |
| A command works after showing the solution | Inspect which tests failed first. On a later day, start a fresh attempt and solve it without the hint. | The [IES practice guide](https://ies.ed.gov/ncee/wwc/PracticeGuide/1) supports spacing practice, returning to key information through questions, and alternating examples with independent work. |
| You recognise the tool but cannot justify a rollout | State a threshold before revealing the next observation. Pause or reverse the release, then explain which evidence changed your mind. | [Research on simulation with instructional support](https://journals.sagepub.com/doi/10.3102/0034654320933544) informs the progression from guided decisions to independent tests. |
| The paper felt rushed | Compare the time checkpoints, label why you missed a decision and write a rule you can test. Use a matched exercise before the next paper. | The [Carnegie Mellon Eberly Center](https://www.cmu.edu/teaching/designteach/teach/examwrappers/index.html) describes structured reflection after an assessment. Here the learner supplies the cause. The clock cannot infer why an answer was wrong. |

These sources cover a range of subjects and learner populations. They motivate design choices. They do not establish Switchyard's effectiveness or a pass rate for AZ-400. The exact intervals, timing targets and priority rules are adjustable or testable design decisions in the app.

## What counts as evidence

- **An attempt** shows you encountered the task. Reading a guide alone cannot count as applied practice.
- **Latest correctness** reflects the latest answer to each attempted question. The record distinguishes a correction, a guess, and a confident mistake.
- **Later recall** requires another confident, correct answer when the question is due on a later day. Repeating the same decision immediately cannot earn this credit. Self-rated spoken recall stays separate.
- **A fresh practical attempt** retains the first outcome. Use Review for a missed proposal, an assisted lab or a failed prediction. A completed activity can still be worth revisiting.
- **A paper** keeps its original score when you correct an answer afterward. The 40 questions and 80 minutes are training choices. Microsoft describes actual exam times and resources in the [exam experience guide](https://learn.microsoft.com/en-us/credentials/support/exam-duration-exam-experience). Check your booking for your appointment details.

For practice with documentation, use the [lookup guide](reference.md). For timed work and the question mix, see [assessment design](assessment.md). [Exam objectives](https://alexandrucristianrobert.github.io/az400-switchyard/#/objectives/open) shows which tasks still need a practical attempt. Coverage is one piece of evidence about your preparation. Use the official [practice assessment](https://aka.ms/AZ400-PA) and your own explanations to decide what to revisit.
