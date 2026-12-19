export const communication = {
  id: '1.3',
  title: 'Three announcements for one timetable',
  brief: 'The travel desk received a preview announcement, then two identical notices for the final timetable. The notes mixed a passenger-facing refund fix with a build-tool upgrade. You own the GitHub release integration.',
  stakes: 'Generate useful release notes, send only the intended release event and avoid duplicate delivery to the desk’s Teams channel.',
  primer: {
    title: 'Separate the message from its delivery',
    text: 'GitHub can generate release notes from merged pull requests and group them by label. A webhook delivers an event to a receiver. The receiver checks the event and action, then decides whether work is needed. A redelivery can carry the original delivery ID.',
    example: `Event     release
Action    published
Payload   release.prerelease = true`,
    why: 'Published can describe a preview too. Check the payload when audiences differ. Keep a record of deliveries so retrying the same event does not repeat completed work.',
  },
  evidence: [
    {
      id: 'a',
      label: 'Channel schedule',
      caption: 'Teams channel membership and hours',
      body: `Channel      Travel desk
Members      17
Access       station coordinators
Reading      first briefing at 06:00
Connector    healthy`,
    },
    {
      id: 'b',
      label: 'Delivery journal',
      caption: 'Receiver validates incoming requests. Delivery IDs are abbreviated.',
      body: `X-GitHub-Delivery  7fa2
09:00:00  started rendering full message
09:00:10  GitHub marked delivery failed
09:00:14  Teams accepted message

09:01:00  operator redelivered 7fa2
09:01:14  Teams accepted same message again`,
    },
    {
      id: 'c',
      label: 'Notes draft',
      caption: 'GitHub generated release notes, .github/release.yml',
      body: `PR 92    refund wording    label passenger
PR 94    build-tool bump   label engineering

changelog:
  categories:
    - title: Travel desk
      labels: ['*']
    - title: Other
      labels: ['*']

Only passenger items belong in Travel desk.`,
    },
    {
      id: 'd',
      label: 'Event samples',
      caption: 'Receiver subscribes to release events for this repository',
      body: `action       release.prerelease    Desk wants
published    true                  no
published    false                 yes
edited       false                 no

No announcement for a draft or an edit.`,
    },
  ],
  steps: [
    {
      prompt: 'What should replace the first category’s labels value to put the refund change first and the tooling change under Other?',
      choices: [
        { label: "labels: ['engineering']", feedback: 'That selects the tool upgrade for the travel desk and leaves the refund wording in the catch-all category.' },
        { label: "labels: ['passenger']", feedback: 'The specific label captures the passenger change first. The later wildcard collects the remaining pull request.' },
        { label: "labels: ['passenger', '*']", feedback: 'A wildcard in the first category still catches the engineering change. Put the catch-all last.' },
      ],
      correct: 1,
      evidence: 'c',
      clue: 'The two pull requests have different labels but both categories use a wildcard. The required first category corresponds to a single existing label.',
      hint: 'Follow the engineering PR through the categories in order.',
      outcome: 'The draft separates the refund change from the build-tool update. A release owner reviews the wording before publication.',
    },
    {
      prompt: 'The receiver already checks that the event is release. Which additional filter matches the desk’s audience?',
      choices: [
        { label: "action == 'published' && !release.prerelease", feedback: 'This selects published stable releases and excludes both previews and later edits.' },
        { label: "action == 'published' || !release.prerelease", feedback: 'Either side would suffice. That admits published previews as well as edits to stable releases.' },
        { label: "action == 'edited' && !release.prerelease", feedback: 'This watches corrections to an existing stable release. It misses the original publication.' },
      ],
      correct: 0,
      evidence: 'd',
      clue: 'Only one sample should reach the desk. Both the publication action and the false preview flag must hold on the same row.',
      hint: 'Try each filter on the first and last rows as well as the desired row.',
      outcome: 'The preview goes to its own review process. The travel desk receives only the final publication event.',
    },
    {
      prompt: 'Which receiver change handles the observed timeout and redelivery without losing the queued work?',
      choices: [
        { label: 'Render before responding and store the request arrival time.', feedback: 'Rendering takes 14 seconds, beyond GitHub’s response window. A redelivery gets a new arrival time, so that key cannot identify it.' },
        { label: 'Return 2xx immediately and then save a job with a new random ID.', feedback: 'A crash before the save would lose acknowledged work. A new random ID would also allow the same delivery to be processed again.' },
        { label: 'Persist a job keyed by delivery ID, respond 2xx, then process it.', feedback: 'A durable queue accepts the work quickly. An atomic unique key on the delivery ID prevents the same redelivery from creating a second job.' },
      ],
      correct: 2,
      evidence: 'b',
      clue: 'The first message reached Teams after GitHub timed out at ten seconds. The retry carried exactly the same delivery ID.',
      hint: 'Find an identifier that survives a redelivery and a safe point at which to acknowledge receipt.',
      outcome: 'The receiver saves one job before acknowledging. Replaying the same delivery finds the existing job and does not enqueue a second announcement.',
    },
  ],
  recall: {
    prompt: 'Explain to the travel desk why a correct notes draft, a correct audience and one notification require different checks.',
    model: 'Put the passenger label before the catch-all category. Accept the published release action only when prerelease is false. Persist the verified delivery once by ID, acknowledge promptly and render asynchronously so a redelivery cannot enqueue a second copy.',
    points: ['Apply specific release-note categories before the fallback.', 'Filter both the event action and the preview flag.', 'Persist once by delivery ID before acknowledging.'],
  },
  transfer: {
    prompt: 'The pilot channel wants both stable and preview publications, with no later edits. Which condition now works for release events?',
    exhibit: `published, preview       include
published, stable        include
edited, either type      exclude`,
    choices: [
      { label: "action == 'published' && release.prerelease", feedback: 'This keeps only preview publications. Stable releases would be missing.' },
      { label: "action == 'published' || release.prerelease", feedback: 'A later edit to a preview still has a true prerelease flag and would slip through.' },
      { label: "action == 'published'", feedback: 'Both types emit the published action. Dropping the audience restriction keeps the publication boundary intact.' },
    ],
    correct: 2,
  },
  rule: 'Organize notes by audience, filter the event payload precisely and acknowledge each verified delivery after recording it once.',
  sources: [
    { label: 'Generated release notes and categories', url: 'https://docs.github.com/en/repositories/releasing-projects-on-github/automatically-generated-release-notes' },
    { label: 'GitHub publication events', url: 'https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#release' },
    { label: 'GitHub webhook delivery practices', url: 'https://docs.github.com/en/webhooks/using-webhooks/best-practices-for-using-webhooks' },
    { label: 'Redeliver failed webhooks', url: 'https://docs.github.com/en/webhooks/testing-and-troubleshooting-webhooks/redelivering-webhooks' },
  ],
}
