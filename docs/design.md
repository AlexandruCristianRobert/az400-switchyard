# Switchyard

A practical AZ-400 study app for a learner with three hours a day and an exam on December 31. The learner joins the software team for a mountain rail booking service. Each session has a real engineering decision, evidence to inspect and a consequence they can explain. The trains are the setting. The learner should never have to translate DevOps into train terminology.

## Visual direction

The references are alpine travel posters, printed tickets and railway departure boards. A continuous illustration anchors the first screen. One route at a time leads to a short activity. Live technical information is drawn in the interface, keeping every run inspectable and accessible.

| Token | Use | Colour |
| --- | --- | --- |
| Pine | Headings, navigation, dark panels | #123833 |
| Signal | Current line and main action | #00665A |
| Mint | Successful run | #C2EFDA |
| Vermilion | The train, errors and time warnings | #C13D21 |
| Sky | Background of an illustrated view | #C8E6EF |
| Snow | Background behind text | #F6F8F5 |

Bricolage Grotesque gives the short titles their distinct shapes. DM Sans carries the instructions and controls. JetBrains Mono aligns only runnable text, diffs and trace data. Left-align the route with its next step and evidence with its control. Use sentence case. Limit long explanations to 70 characters per line.

## Composition

An initial sidebar and dashboard of equally sized activity tiles put browsing before learning. The revised concept puts Today in one illustrated scene. A slim top navigation keeps other activities close. The map uses the same dates, tasks and progress as Today. The scene changes with the session. Technical workspaces give the space back to the editor or evidence.

```
Switchyard      Today   Study plan   Learn   Labs   Practice   Review     Search   Settings

  Today’s destination        Alpine railway panorama and next station
  Goal and start action

  Today's sequence and stopping points   |   Exam date and progress
  Current stop                           |   What needs a second look
  Later activities                       |   Change today's time
```

```
Back to plan    Investigate a failed release                  Save & exit
                Evidence or YAML       |  Decision or run
                Trace or diff          |  Why it happened
                Next input             |  Next action
```

A phone gets the same decisions in a single column. Decide with a key or tap, preserve draft and scroll context, respect reduced motion and keyboard focus. Feedback appears at the point of action. The next step always has a reason. Keep the date, usual time and today's available time editable.

## Learning commitments

- Keep the first view actionable even without an account or a setup wizard.
- Allow a learner to ask for a worked example, rebuild it, then edit and test a change independently.
- Pair a choice with the log, setting or output that justifies it. Give the consequence of a plausible mistake.
- Reserve fresh material for timed rehearsals. Separate recall, hints and independent work in the record.
- Protect review and mixed application while the deadline approaches. Never report a pass probability.
- Explain the local models and link to product documentation at the point of use.
- Persist in a distinct storage namespace. Never write to the previous application's keys.
