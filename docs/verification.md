# Verifying a Switchyard release

All checks below run from the project root. They use fictional progress. Tests that produce downloads, screenshots and browser logs keep these in temporary profiles or the ignored `.tmp/` directory. They never require Azure credentials or access to a learner's browser.

## Reproduce the build

Use Node.js 24 or newer. The first production build fetches a pinned 92 MB speech model and verifies its SHA-256 digest. It stays out of the source tree in Git. The Pages workflow builds only from a clean checkout and publishes `dist`.

```sh
npm ci
npm test
npm run build
node scripts/check-release.mjs
node scripts/first-screen.mjs
node scripts/check-path.mjs
node scripts/curriculum.mjs sample
```

The test runner exercises the scheduler, scoring, YAML engines, date handling, backup validation, audio indexes, accessible labels and content contracts. The release check compares the offline worker and its file manifest, resolves documentation links, and opens the linked study pages under a project subdirectory. A production preview uses the same relative URLs as GitHub Pages.

The browser checks use the installed Chrome channel through Playwright Core by default. Change `CHROME_CHANNEL` to `msedge` to use Microsoft Edge. For engine-specific spot checks, install matching test binaries with `node node_modules/playwright-core/cli.js install firefox webkit` and set `QA_BROWSER` to `firefox` or `webkit`. Keep service worker, speech, accessibility, PDF and long-duration runs on Chrome for consistent APIs.

## Test a learning journey

Run each file with `node scripts/<filename>`. Most checks use a local Vite preview. Set `QA_DIST` to a different build directory or `QA_SITE` to the HTTPS project root ending in `/az400-switchyard/` for the published site. Use trusted builds. Browser contexts are fresh on each run.

| File | Scenario |
| --- | --- |
| `check-path.mjs` | Miss a starting question with high confidence, repair the decision, finish future work early, retry an exercise, export calendar reminders, restore a backup on a phone and let a timed paper expire. |
| `walk-plan.mjs` | Move day by day through December 19–31 using the actual controls. Make deliberate errors, use the suggested reviews, change devices twice, finish both papers and reach the exam-day checklist. |
| `skill-map.mjs`, `plan-handoff.mjs`, `flex.mjs`, `navigation.mjs` | Check topic dates and estimates, work ahead, change the available time, follow links immediately after a reload and return through browser history. |
| `all-questions.mjs` | Grade all 506 items in batches, including planned mistakes. Inspect the feedback, original scores and backup recovery. The test deliberately opens reserved items in a disposable profile. |
| `curriculum.mjs` | Use controls to complete 208 activities, including all 24 editors, 19 investigations and 19 recall decks. Pass `sample` for 16 representative activities, or names such as `lab write designer` to select groups. |
| `diagrams.mjs`, `writing.mjs`, `syntax.mjs` | Change all 176 inputs across 54 worked examples, practise guided and independent writing, and switch between GitHub Actions and Azure Pipelines. |
| `designer.mjs`, `release.mjs`, `reference.mjs` | Edit job graphs in two forms, test release decisions, check source links and try timed reference searches. |
| `rehearsals.mjs`, `check-transfer.mjs`, `check-personal.mjs`, `check-recap.mjs` | Compare first attempts, apply the rule to a new case, retry a missed decision, verify original scores and print A4 recaps. |
| `worksheet.mjs` | Check the worksheet fields and destinations, download it offline from the study plan on a narrow phone, compare it with the original and open all 16 linked app pages offline. |
| `catchup.mjs` | Pick a short activity using time and topic filters, save and resume a question set, try a lab and check that the next set offers fresh questions on desktop and a phone. |
| `find.mjs`, `check-pace.mjs`, `progress.mjs` | Follow search results, pause the timer, recover records, handle two open tabs and simulate storage failures. |
| `schedule.mjs` | Simulate a learner using the production scheduler. The optional JSON argument accepts `days`, `minutes`, `skip`, `overrides`, `errors`, `priority` and `randomSeed`. It substitutes recorded outcomes for UI work. |

Set `QA_MOBILE=1` for the narrow touch version of `curriculum.mjs` and `all-questions.mjs`, or to begin the full walkthrough on a phone. Browser time is controlled in calendar tests so future dates can be checked without modifying the computer clock.

## Accessibility and offline study

- **Layout and interaction** · Run `node scripts/accessibility.mjs`. Set `QA_PHASES=pages,flows,keyboard,contrast,controls` to include additional focus and border samples. Use `QA_SIZES=desktop,phone,narrow,larger,zoom200,zoom400,tablet` for the main seven viewports. Results include axe findings, overflow, target sizing, keyboard paths and measured colors. Checks on reduced CSS viewports simulate reflow. They do not establish formal accessibility conformance or replace a human screen reader review.
- **First visit** · Run `node scripts/first-screen.mjs` with Chrome or Edge. It checks which poster and fonts reach the screen, listens for layout shifts, and records load measurements for four browser configurations. The narrow profile uses a 320-pixel viewport, 150 ms latency, 210,000 bytes per second and fourfold CPU throttling. Initial page measurements exclude the separate service worker download. Absolute timings depend on the machine and connection.
- **Offline install** · Run `node scripts/check-offline.mjs`. By default this loads both optional packs, about 145 MB combined. It verifies offline refresh, missing-file repair, tests in the code editor, a saved paper answer, video seeking, audio playback and local speech synthesis. Set `QA_MEDIA=0` for core files only. Speech checks verify audio events and advancing playback. Pronunciation and perceived quality require listening.
- **Interrupted update** · Run `node scripts/upgrade.mjs` with one build or supply three distinct production directories in release order. The test uses an isolated server, two tabs and an unrelated sibling application. It interrupts an installation, checks that the current version survives, then checks the draft, a previously unopened page, a repair retry and the sibling's data. Unchanged core files from the active release can be copied after a fresh size and digest check. The test also damages a cached illustration, verifies its replacement and counts requests on retry.
- **Moving from CloudPrep** · `node scripts/cloudprep.mjs` is an optional compatibility test. Point `CLOUDPREP_DIST` to a built copy of CloudPrep, or use `QA_SITE` for the two published apps. It grades an answer in CloudPrep, fills the remaining test records with synthetic data, downloads the original JSON and tries both import paths. It checks cancel, a conflicting answer, a second import and resuming both open sessions. Switchyard itself has no runtime dependency on the old project.

## Time and coverage

The following scripts use elapsed time by default. Set `QA_ACCELERATED=1` to advance only the test browser's clock. A short run is useful when editing, and a real-time run exercises timer drift, background work, persistence and recovery.

| Script | Duration and checks |
| --- | --- |
| `endurance.mjs` | Three hours across two 40-question papers, flags, expiry, manual submission, review and export. |
| `study-day.mjs` | One three-hour starting day with 16 activities, two five-minute breaks and reloaded work. |
| `guided-paper.mjs` | An 80-minute rehearsal with pacing guidance, a device change and automatic submission. |
| `offline-focus.mjs` | A 45-minute study window and five-minute break on a narrow touch viewport, including reloads while offline. |

During preparation for the December release, the automated checks passed 713 unit and content tests. The initial seven-layout audit recorded 1,295 checks. Both the desktop and narrow touch runs in Chrome completed all 208 activities and checked all 506 questions. A full twelve-day browser exercise reached all 112 mapped tasks by December 28. Its dates, opportunities and counts reflect that specific simulated learner. Actual plans vary with prior results, available minutes, days off and the time left.

Edge, Playwright Firefox and Playwright WebKit also completed the 16-activity sample. An early WebKit trial caught an address change that could leave the study plan displaying the previous tab during startup. After updating the navigation listener, 72 rapid WebKit trials reached the requested skill, changed views and returned through browser history. The Firefox editor checks enter YAML through individual keystrokes to exercise normal typing.

These are software and content checks. They do not measure a learner's retention, the accuracy of a predicted exam score or equivalence to a live Azure service. Mobile results refer to browser emulation. No cloud resources were created.

## When editing content

- Regenerate the compact planning index with `node scripts/plan-index.mjs` and the activity and objective summaries with `node scripts/activities.mjs`. Run the test suite to catch stale links, coverage gaps and index drift.
- Question narration uses checked-in pronunciation data. Changes to spoken prompts require `python scripts/phonemes.py` with Kokoro ONNX, phonemizer and eSpeak available locally. This is an authoring step. A normal build uses the generated tokens and the pinned model.
- Regenerate dependency notices with `node scripts/notices.mjs` after a lockfile change. Use `node scripts/make-icons.mjs` after changing the launcher mark.
- Rebuild before browser checks. Inspect the file manifest and keep personal exports, profiles and generated test data out of the Pages artifact.
