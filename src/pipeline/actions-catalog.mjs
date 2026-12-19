import { exercise, scenario } from './examples.mjs'
import { checkout, commands, contexts, expressions, syntax } from './actions-fixtures.mjs'
import { login } from './actions-access.mjs'

const action = (meta, ...rest) => exercise({ platform: 'GitHub Actions', ...meta }, ...rest)
const checkoutStep = `      - uses: ${checkout}`

const needs = action({
  id: 'gh-needs', topic: '3.4', minutes: 6, level: 'Foundation',
  title: 'Join the workflow checks',
  brief: 'The seat-selection team moved to GitHub Actions. Packaging sometimes beats the seat tests. A branch named docs intentionally skips the seat tests.',
  lesson: 'Jobs can run in parallel. The needs key lists direct prerequisites. GitHub applies a success check by default, including to a plain if expression that contains no status function.',
  objective: 'Start both checks together when eligible. Keep the docs exemption. Run package only after both checks succeed. A skipped check must block packaging. Keep package errors visible.',
  hints: [
    'Look at package on a slow seat check, then on the docs branch.',
    'Use a list of job ids under needs. The YAML order of jobs does not enforce a wait.',
    'A basic dependency already checks success. Adding always() can override it.'
  ],
  rule: 'Name both prerequisites under needs. GitHub normally skips the dependent job after a failed or skipped prerequisite.',
  sources: [syntax, expressions, contexts]
},
`on: push
permissions:
  contents: read
jobs:
  fares:
    runs-on: ubuntu-latest
    steps:
${checkoutStep}
      - run: node tools/fares.mjs
  seats:
    if: github.ref != 'refs/heads/docs'
    runs-on: ubuntu-latest
    steps:
${checkoutStep}
      - run: node tools/seats.mjs
  package:
    needs: [fares, seats]
    runs-on: ubuntu-latest
    steps:
${checkoutStep}
      - run: node tools/package.mjs
`,
[['[fares, seats]', 'fares']],
[
  scenario('Seats finishes last'),
  scenario('Fares finishes last', { durations: { fares: 5, seats: 1 } }),
  scenario('Docs branch', { branch: 'docs' }),
  scenario('Docs fix branch', { branch: 'docs-fix' }),
  scenario('Tag named docs', { tag: 'docs' }),
  scenario('Fare check fails', { fail: 'fares' }),
  scenario('Seat check fails', { fail: 'seats' }),
  scenario('Check canceled', { cancel: 'seats' }),
  scenario('Package fails', { fail: 'package' })
],
{ timed: true, durations: { fares: 2, seats: 4, package: 1 } })

const code = 'src/booking/checkout.mjs'
const guide = 'src/booking/docs/fares.md'
const readme = 'src/booking/README.md'
const docsImage = 'src/booking/docs/seat-map.svg'
const pull = { type: 'pull_request', branch: 'feature/passes', base: 'main' }
const filters = action({
  id: 'gh-filters', topic: '3.3', minutes: 9, level: 'Applied',
  title: 'Filter pushes and PR targets',
  brief: 'A shared GitHub repository runs expensive checks for unrelated changes. Nested release branches get missed while documentation-only pull requests still queue builds.',
  lesson: 'For pull_request, branches filters the target branch. A single * stays within a path component. A double ** can cross slashes. GitHub applies patterns in order to each changed file.',
  objective: 'Queue booking changes only on pushes to main or a branch under releases/, and on PRs into main. Exclude src/booking/docs/ on both events. Mixed changes still count.',
  hints: [
    'Read the source and target of each PR. Use main for the target branch pattern.',
    'A branch such as releases/winter/week-2 needs a pattern that crosses multiple slashes.',
    'Under paths, include the booking tree first. Then use a quoted negative pattern beginning with ! for its docs tree.'
  ],
  rule: 'For each event, both branch and path must match. A later negative pattern removes an earlier match for that file.',
  sources: [syntax, { label: 'Workflow events', url: 'https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows' }]
},
`on:
  push:
    branches: [main, 'releases/**']
    paths: ['src/booking/**', '!src/booking/docs/**']
  pull_request:
    branches: [main]
    paths: ['src/booking/**', '!src/booking/docs/**']
permissions:
  contents: read
jobs:
  booking:
    runs-on: ubuntu-latest
    steps:
${checkoutStep}
      - run: node tools/check.mjs
`,
[
  ["'releases/**'", "'releases/*'"],
  ["['src/booking/**', '!src/booking/docs/**']", "['!src/booking/docs/**', 'src/booking/**']"],
  ['branches: [main]\n    paths:', "branches: ['feature/**']\n    paths:"],
  ["['src/booking/**', '!src/booking/docs/**']", "['src/booking/**']"]
],
[
  scenario('Nested release', { branch: 'releases/winter/week-2', files: [code] }),
  scenario('Main push', { files: [code] }),
  scenario('Mainline push', { branch: 'mainline', files: [code] }),
  scenario('Release push', { branch: 'releases/spring', files: [guide, 'src/booking/domain/seat.css'] }),
  scenario('Similar release prefix', { branch: 'releases-old/winter', files: [code] }),
  scenario('Feature push', { branch: 'feature/passes', files: [code] }),
  scenario('Docs push', { files: ['src/booking/docs/en/fares.md'] }),
  scenario('Booking readme push', { files: [readme] }),
  scenario('Docs image push', { files: [docsImage] }),
  scenario('Sibling project', { files: ['src/maps/map.mjs'] }),
  scenario('Sibling folder', { files: ['src/booking-old/fare.mjs'] }),
  scenario('PR into main', { ...pull, files: [code] }),
  scenario('Mainline PR', { ...pull, base: 'mainline', files: [code] }),
  scenario('PR out of main', { ...pull, branch: 'main', base: 'feature/pricing', files: [code] }),
  scenario('PR into release', { ...pull, base: 'releases/winter', files: [code] }),
  scenario('Docs PR', { ...pull, files: [guide, 'src/booking/docs/es/tarifas.md'] }),
  scenario('Booking readme PR', { ...pull, files: [readme] }),
  scenario('Docs image PR', { ...pull, files: [docsImage] }),
  scenario('Sibling PR', { ...pull, files: ['src/maps/map.mjs'] }),
  scenario('Mixed PR', { ...pull, files: [guide, 'src/booking/domain/seat.mjs'] }),
  scenario('Manual run', { type: 'workflow_dispatch' }),
  scenario('Tag push', { tag: 'main', files: [code] })
],
{ filters: true })

const status = action({
  id: 'gh-status', topic: '3.2', minutes: 8, level: 'Applied',
  title: 'Report a failed test step',
  brief: 'The seat-test step deliberately continues on error so the report can upload. A broken suite still leaves the job green. A canceled run tries to upload an incomplete file.',
  lesson: 'A step id exposes outcome before continue-on-error and conclusion after it. A tolerated failure has outcome failure and conclusion success. A later step can fail the job deliberately.',
  objective: 'Keep tests advisory. Publish only after a completed test run. Use the final exit step to fail a broken suite. Skip reporting after cancellation or a failed checkout.',
  hints: [
    'Compare the two values on the tests step in the failing suite.',
    'Only success and failure indicate completed tests here. Check for skipped tests when checkout fails.',
    "Compare steps.tests.outcome with 'failure' in the final if. A leading ! belongs inside the expression wrapper."
  ],
  rule: 'Use outcome to recover the raw test result. Use conclusion to understand what later steps see after continue-on-error.',
  sources: [contexts, expressions, syntax]
},
`on: push
permissions:
  contents: read
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
${checkoutStep}
      - id: tests
        run: node tools/test.mjs
        continue-on-error: true
      - name: Publish report
        if: \${{ !cancelled() && steps.tests.outcome != 'skipped' }}
        run: node tools/report.mjs
      - name: Fail broken suite
        if: steps.tests.outcome == 'failure'
        run: exit 1
`,
[
  ["${{ !cancelled() && steps.tests.outcome != 'skipped' }}", 'always()'],
  ["steps.tests.outcome == 'failure'", "steps.tests.conclusion == 'failure'"]
],
[
  scenario('Tests fail', { fail: 'node tools/test.mjs' }),
  scenario('Tests pass'),
  scenario('Tests canceled', { cancel: 'node tools/test.mjs' }),
  scenario('Checkout fails', { checkoutFails: true }),
  scenario('Publisher fails', { fail: 'node tools/report.mjs' })
])

const env = action({
  id: 'gh-env', topic: '3.4', minutes: 8, level: 'Applied',
  title: 'Share a value within a job',
  brief: 'Preview must use the current short branch or tag name. A later audit runs on a separate runner and should see the normal public target.',
  lesson: 'Workflow env supplies defaults. Job values override them and step values win for that step. Writing to GITHUB_ENV sets a variable for later steps in the same job.',
  objective: 'Write TRACK from GITHUB_REF_NAME to the environment file. Let the preview command see TARGET set to preview. The audit must see public with TRACK unset.',
  hints: [
    'Inspect what the preview command read. A narrower env can override a correct job setting.',
    'Compare GITHUB_ENV with GITHUB_OUTPUT. The consumer here reads a process environment variable.',
    'Leave public at workflow scope. Keep preview at job scope and remove any conflicting step value.'
  ],
  rule: 'The most local env setting wins. GITHUB_ENV updates only later steps in the same job. Pass a job output to a dependent runner.',
  sources: [commands, syntax, contexts]
},
`on: push
permissions:
  contents: read
env:
  TARGET: public
jobs:
  preview:
    runs-on: ubuntu-latest
    env:
      TARGET: preview
    steps:
${checkoutStep}
      - run: echo "TRACK=$GITHUB_REF_NAME" >> "$GITHUB_ENV"
      - run: node tools/preview.mjs
  audit:
    needs: preview
    runs-on: ubuntu-latest
    steps:
${checkoutStep}
      - run: node tools/audit.mjs
`,
[
  ['$GITHUB_ENV', '$GITHUB_OUTPUT'],
  ['run: node tools/preview.mjs', 'run: node tools/preview.mjs\n        env:\n          TARGET: public']
],
[
  scenario('Feature preview', { branch: 'feature/passes' }),
  scenario('Main preview'),
  scenario('Tag preview', { tag: 'winter-2' }),
  scenario('Build canceled', { cancel: 'node tools/preview.mjs' })
], { env: ['TARGET', 'TRACK'] })

const output = action({
  id: 'gh-output', topic: '3.4', minutes: 10, level: 'Applied',
  title: 'Pass an output through needs',
  brief: 'The classifier writes DECISION into the job environment. Another runner needs that decision. A final integrity check can still fail after the classifier votes yes.',
  lesson: 'An output file belongs to one step. A job exposes chosen step outputs through outputs. A dependent job reads that mapping through needs. A plain GitHub if keeps the implicit success check.',
  objective: 'Expose the vote as a job output. Run share only for yes after a successful inspect job. Keep a later failure or cancellation from publishing.',
  hints: [
    'Write ready to GITHUB_OUTPUT from the step with id vote. DECISION is already available in its shell.',
    'Under inspect, add outputs alongside steps. Map eligible to ${{ steps.vote.outputs.ready }}.',
    'Read needs.inspect.outputs.eligible in share. An unconditional status function can bypass the success requirement.'
  ],
  rule: 'Connect the producing step, the job output and the direct dependency. A value emitted before an integrity failure is insufficient on its own.',
  sources: [
    { label: 'Passing job outputs', url: 'https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/pass-job-outputs' },
    contexts, commands, expressions
  ]
},
`on: push
permissions:
  contents: read
jobs:
  inspect:
    runs-on: ubuntu-latest
    outputs:
      eligible: \${{ steps.vote.outputs.ready }}
    steps:
${checkoutStep}
      - run: node tools/classify.mjs
      - id: vote
        run: echo "ready=$DECISION" >> "$GITHUB_OUTPUT"
      - run: node tools/verify.mjs
  share:
    needs: inspect
    if: needs.inspect.outputs.eligible == 'yes'
    runs-on: ubuntu-latest
    steps:
${checkoutStep}
      - run: node tools/share.mjs
`,
[
  ['    outputs:\n      eligible: ${{ steps.vote.outputs.ready }}\n', ''],
  ['$GITHUB_OUTPUT', '$GITHUB_ENV'],
  ['if: needs.inspect', 'if: always() && needs.inspect']
],
[
  scenario('Eligible bundle', { decision: 'yes' }),
  scenario('Withheld bundle', { decision: 'no' }),
  scenario('Pending review', { decision: 'pending' }),
  scenario('Integrity failure', { decision: 'yes', fail: 'node tools/verify.mjs' }),
  scenario('Canceled inspection', { decision: 'yes', cancel: 'node tools/verify.mjs' }),
  scenario('Classifier fails', { decision: 'yes', fail: 'node tools/classify.mjs' })
])

const configuration = {
  label: 'Deployment environments',
  url: 'https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments'
}
const production = {
  environments: ['booking-prod', 'booking-preview'],
  protectedEnvironment: 'booking-prod'
}
const review = action({
  id: 'gh-review', topic: '3.4', minutes: 9, level: 'Advanced',
  title: 'Gate the deployment job',
  brief: 'In this repository only booking-prod has a required reviewer. The deployment has been running on a tag named main and a release summary has been waiting unnecessarily.',
  lesson: 'GitHub evaluates a job’s eligibility before its environment review. The protection rule applies to jobs that reference that environment. Independent jobs can still run. A rejected review fails the workflow.',
  objective: 'After verification, run notes independently. Request booking-prod review for ship only on a push to the main branch. Block failed checks, tags, PRs and manual runs. Keep each job’s failures visible.',
  hints: [
    'Compare the full ref for a main tag with the main branch. Both short names are main.',
    'Check github.event_name and github.ref. Keep the implicit success test by removing always().',
    'Give notes and ship the same prerequisite. Only ship should reference the protected environment.'
  ],
  rule: 'Put review on the deployment job. Independent work should share the verification prerequisite without waiting for production approval.',
  sources: [
    configuration,
    { label: 'Reviewing deployments', url: 'https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/review-deployments' },
    contexts, expressions
  ]
},
`on: [push, pull_request, workflow_dispatch]
permissions:
  contents: read
jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
${checkoutStep}
      - run: node tools/check.mjs
  notes:
    needs: verify
    runs-on: ubuntu-latest
    steps:
${checkoutStep}
      - run: node tools/notes.mjs
  ship:
    needs: verify
    if: github.event_name == 'push' && github.ref == 'refs/heads/main'
    environment: booking-prod
    runs-on: ubuntu-latest
    steps:
${checkoutStep}
      - run: node tools/ship.mjs
`,
[
  ['notes:\n    needs: verify', 'notes:\n    needs: ship'],
  ["github.event_name == 'push' && github.ref == 'refs/heads/main'", "always() && github.ref_name == 'main'"],
  ['environment: booking-prod', 'environment: booking-preview']
],
[
  scenario('Review rejected', { approval: 'rejected' }),
  scenario('Approved main push'),
  scenario('Deployment fails', { fail: 'ship', wait: 6 }),
  scenario('Notes fail', { fail: 'notes', wait: 2 }),
  scenario('Mainline branch', { branch: 'mainline' }),
  scenario('Nested main', { branch: 'feature/main' }),
  scenario('PR into main', pull),
  scenario('Main tag', { tag: 'main' }),
  scenario('Feature push', { branch: 'feature/passes' }),
  scenario('Manual run', { type: 'workflow_dispatch' }),
  scenario('Verification fails', { fail: 'verify' }),
  scenario('Canceled verification', { cancel: 'verify' })
].map(item => ({ approval: 'approved', ...item })), { ...production, timed: true })

const token = action({
  id: 'gh-token', topic: '4.1', minutes: 8, level: 'Advanced',
  title: 'Limit each workflow token',
  brief: 'A private repository scans its booking page, then records success on issue 42. Every job currently has permission to change source code. The simulator never contacts GitHub.',
  lesson: 'A job permissions map replaces the workflow defaults for that job. Omitted configurable scopes become none. The checkout needs repository contents read access. The comment step needs the built-in token with issues write access.',
  objective: 'Give scan only contents read. Give comment only issues write. Comment after success and keep GH_TOKEN bound only on the CLI step. Use the placeholder, never a real token.',
  hints: [
    'A successful job can still have excessive access. Inspect the permissions in each job trace.',
    'Set contents to read at workflow scope. Override permissions on comment, which does not check out the repository.',
    'Keep only issues write in the comment job’s map. The step can bind github.token or secrets.GITHUB_TOKEN.'
  ],
  rule: 'Grant only what each job needs. A successful operation proves access was sufficient. Check effective permissions separately to spot excess access.',
  sources: [
    syntax,
    { label: 'GitHub token permissions', url: 'https://docs.github.com/en/actions/tutorials/authenticate-with-github_token' },
    { label: 'Using the GitHub CLI', url: 'https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-github-cli' },
    { label: 'Issue comment permissions', url: 'https://docs.github.com/en/rest/issues/comments#create-an-issue-comment' }
  ]
},
`on: [push, workflow_dispatch]
permissions:
  contents: read
jobs:
  scan:
    runs-on: ubuntu-latest
    steps:
${checkoutStep}
      - run: node tools/scan.mjs
  comment:
    needs: scan
    permissions:
      issues: write
    runs-on: ubuntu-latest
    steps:
      - name: Record scan result
        env:
          GH_TOKEN: \${{ github.token }}
        run: >-
          gh issue comment 42 --repo "$GITHUB_REPOSITORY"
          --body "Booking scan passed"
`,
[
  ['contents: read', 'contents: write\n  issues: write'],
  ['    permissions:\n      issues: write\n', '']
],
[
  scenario('Scan clean'),
  scenario('Scan fails', { fail: 'scan' }),
  scenario('Scan canceled', { cancel: 'scan' }),
  scenario('Manual scan', { type: 'workflow_dispatch' }),
  scenario('Service unavailable', { fail: 'comment' })
], { access: true, env: ['GH_TOKEN'] })

const oidc = action({
  id: 'gh-oidc', topic: '4.2', minutes: 12, level: 'Advanced',
  title: 'Federate the Azure release',
  brief: 'Azure trusts only this repository’s booking-prod environment. Three preconfigured variables hold public identifiers. The verification job can request an identity token while the deployment cannot.',
  lesson: 'OpenID Connect lets a job request a short-lived identity token. Azure checks its federated credential before sign-in. A separate Azure role controls what the signed-in identity can deploy.',
  objective: 'Verify every push. Deploy only after a successful main-branch check and booking-prod review. Limit id-token write to deploy. Both jobs need contents read. Bind each Azure identifier to its matching vars entry.',
  hints: [
    'Start with the effective permissions on verify. It only checks out and tests the source.',
    'A deploy permissions map replaces the workflow grants. Include both contents read and id-token write there.',
    'Check the environment and all three variable names. A trust mismatch blocks login. A read-only Azure role blocks deployment after login.'
  ],
  rule: 'Separate token issuance, identity trust and resource authorization. A job that can request a token still needs Azure trust and the right role.',
  sources: [
    { label: 'Federating with Azure', url: 'https://docs.github.com/en/actions/how-tos/secure-your-work/security-harden-deployments/oidc-in-azure' },
    { label: 'Azure trust and roles', url: 'https://learn.microsoft.com/en-us/azure/developer/github/connect-from-azure-openid-connect' },
    { label: 'OIDC claims', url: 'https://docs.github.com/en/actions/reference/security/oidc' },
    syntax
  ]
},
`on: push
permissions:
  contents: read
jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
${checkoutStep}
      - run: node tools/check.mjs
  deploy:
    needs: verify
    if: github.ref == 'refs/heads/main'
    environment: booking-prod
    runs-on: ubuntu-latest
    permissions:
      contents: read
      id-token: write
    steps:
${checkoutStep}
      - uses: ${login}
        with:
          client-id: \${{ vars.AZURE_CLIENT_ID }}
          tenant-id: \${{ vars.AZURE_TENANT_ID }}
          subscription-id: \${{ vars.AZURE_SUBSCRIPTION_ID }}
      - run: node tools/deploy.mjs
`,
[
  ['      id-token: write\n', ''],
  ['  contents: read\njobs:', '  contents: read\n  id-token: write\njobs:'],
  ['booking-prod', 'booking-preview'],
  ['vars.AZURE_CLIENT_ID', 'vars.AZURE_TENANT_ID']
],
[
  scenario('Approved release'),
  scenario('Mainline branch', { branch: 'mainline' }),
  scenario('Nested main', { branch: 'feature/main' }),
  scenario('Feature branch', { branch: 'feature/passes' }),
  scenario('Main tag', { tag: 'main' }),
  scenario('Verification fails', { fail: 'verify' }),
  scenario('Verification canceled', { cancel: 'verify' }),
  scenario('Review rejected', { approval: 'rejected' }),
  scenario('Trust mismatch', { trustMismatch: true }),
  scenario('Azure role missing', { roleMissing: true }),
  scenario('Deployment canceled', { cancel: 'node tools/deploy.mjs' })
].map(item => ({ approval: 'approved', ...item })), { ...production, access: true })

export const actionExercises = [needs, filters, status, env, output, review, token, oidc]
