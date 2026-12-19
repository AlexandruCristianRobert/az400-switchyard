import { test } from 'node:test'
import assert from 'node:assert/strict'
import { assess, challenges } from '../src/pipeline/index.mjs'

// A partial fix must parse and produce a concrete failing case.
// A parser error would hide the reason this edit is unsafe.
function counterexample(id, replacement, label) {
  const { solution } = challenges.find(item => item.id === id)
  const yaml = solution.replace(...replacement)
  assert.notEqual(yaml, solution)
  const result = assess(id, yaml)
  assert.deepEqual(result.errors, [])
  const run = result.runs.find(run => run.label === label)
  assert.equal(run?.passed, false, `${id} needs the counterexample “${label}”`)
  assert.ok(run.reason)
  return run
}

test('Azure stage guards must distinguish a tag from a branch and reject a longer branch name', () => {
  for (const id of ['approval', 'stages']) {
    const run = counterexample(id, ["variables['Build.SourceBranch'], 'refs/heads/main'", "variables['Build.SourceBranchName'], 'main'"], 'Tag named main')
    assert.match(run.inputs, /refs\/tags\/main/)
    counterexample(id, ["eq(variables['Build.SourceBranch']", "startsWith(variables['Build.SourceBranch']"], 'Mainline branch')
    const tail = counterexample(id, ["eq(variables['Build.SourceBranch'], 'refs/heads/main')",
      "and(startsWith(variables['Build.SourceBranch'], 'refs/heads/'), eq(variables['Build.SourceBranchName'], 'main'))"], 'Nested main')
    assert.match(tail.inputs, /refs\/heads\/feature\/main/)
  }
})

test('a nested feature ref and a resource trigger are outside the Azure release rules', () => {
  const branch = counterexample('guard', [ /startsWith\(variables\['Build.SourceBranch'\],\s*'refs\/heads\/releases\/'/,
    "contains(variables['Build.SourceBranch'], 'releases/'" ], 'Release text inside feature')
  assert.match(branch.inputs, /feature\/releases\//)
  const reason = counterexample('dispatch', ["in(variables['Build.Reason'], 'IndividualCI', 'BatchedCI')",
    "notIn(variables['Build.Reason'], 'Schedule', 'Manual', 'PullRequest')"], 'Upstream pipeline')
  assert.match(reason.inputs, /ResourceTrigger/)
})

test('Azure CI uses a release pattern and a folder exclusion for nested docs', () => {
  counterexample('trigger', ['releases/*', 'releases/winter'], 'Docs and code')
  counterexample('trigger', ['[main,', "['main*',"], 'Mainline push')
  counterexample('trigger', ['src/booking/docs/**', 'src/booking/**/*.md'], 'Booking readme')
  counterexample('trigger', ['src/booking/docs/**', 'src/booking/docs/**/*.md'], 'Docs image')
})

test('excluding four unrelated reasons still admits a build-completion event', () => {
  for (const id of ['strict', 'dispatch']) {
    const run = counterexample(id, ["in(variables['Build.Reason'], 'IndividualCI', 'BatchedCI')",
      "notIn(variables['Build.Reason'], 'Manual', 'Schedule', 'ResourceTrigger', 'PullRequest')"], 'Build completion')
    assert.match(run.inputs, /BuildCompletion/)
    assert.equal(run.jobs.at(-1).status, 'succeeded')
  }
})

test('GitHub push and pull request path filters are tested separately', () => {
  counterexample('gh-filters', ['src/booking/**', 'src/booking/*'], 'Release push')
  counterexample('gh-filters', ['src/booking/docs/**', 'src/booking/docs/*'], 'Docs push')
  counterexample('gh-filters', ["branches: [main]\n    paths: ['src/booking/**'", "branches: [main]\n    paths: ['**'"], 'Sibling PR')
  counterexample('gh-filters', ['releases/**', 'releases*/**'], 'Similar release prefix')
  counterexample('gh-filters', ['src/booking/**', 'src/booking*/**'], 'Sibling folder')
  const manual = counterexample('gh-filters', ['on:', 'on:\n  workflow_dispatch:'], 'Manual run')
  assert.doesNotMatch(manual.reason, /push|undefined/i)
})

test('both GitHub events distinguish folders from extensions and exact branches from prefixes', () => {
  for (const event of ['push', 'PR']) {
    const mainline = counterexample('gh-filters', [/branches: \[main/g, "branches: ['main*'"], 'Mainline ' + event)
    assert.equal(mainline.queued, true)
    const root = counterexample('gh-filters', [/!src\/booking\/docs\/\*\*/g, '!src/booking/**/*.md'], 'Booking readme ' + event)
    assert.equal(root.queued, false)
    assert.match(root.inputs, /src\/booking\/README\.md/)
    const docs = counterexample('gh-filters', [/!src\/booking\/docs\/\*\*/g, '!src/booking/docs/**/*.md'], 'Docs image ' + event)
    assert.equal(docs.queued, true)
    assert.match(docs.inputs, /src\/booking\/docs\/.*\.svg/)
  }
})

test('GitHub short refs, a prefix comparison and an incomplete status guard each have a failing input', () => {
  counterexample('gh-needs', ["github.ref != 'refs/heads/docs'", "github.ref_name != 'docs'"], 'Tag named docs')
  counterexample('gh-needs', ["github.ref != 'refs/heads/docs'", "${{ !startsWith(github.ref, 'refs/heads/docs') }}"], 'Docs fix branch')
  for (const id of ['gh-oidc', 'gh-review']) {
    counterexample(id, ["github.ref == 'refs/heads/main'", "startsWith(github.ref, 'refs/heads/main')"], 'Mainline branch')
    const nested = counterexample(id, ["github.ref == 'refs/heads/main'",
      "github.ref_type == 'branch' && endsWith(github.ref, '/main')"], 'Nested main')
    assert.equal(nested.jobs.at(-1).gate, 'approved')
  }
  const canceled = counterexample('gh-oidc', ['if: github.ref', 'if: always() && !failure() && github.ref'], 'Verification canceled')
  assert.equal(canceled.jobs[0].status, 'canceled')
  assert.equal(canceled.jobs[1].gate, 'approved')
})

test('a packaging or deployment failure cannot be hidden behind continue-on-error', () => {
  for (const [id, command, label] of [
    ['join', 'npm run package', 'Package fails'],
    ['parallel', 'npm run bundle', 'Bundle fails'],
    ['approval', 'switchyard release booking', 'Deployment fails'],
    ['ring', 'switchyard release travelers', 'Public deployment fails'],
    ['dispatch', 'switchyard release booking', 'Deployment fails'],
    ['gh-needs', 'node tools/package.mjs', 'Package fails'],
    ['gh-review', 'node tools/ship.mjs', 'Deployment fails'],
    ['gh-review', 'node tools/notes.mjs', 'Notes fail']
  ]) {
    const github = id.startsWith('gh-')
    const key = github ? 'continue-on-error' : 'continueOnError'
    const run = counterexample(id, [/^( *)- (?:script|run): (.*)$/gm,
      (row, indent, body) => body === command ? `${row}\n${indent}  ${key}: true` : row], label)
    const step = run.jobs.flatMap(job => job.steps).find(step => step.key === command)
    assert.equal(step.result, github ? 'success' : 'SucceededWithIssues', id)
    if (github) assert.equal(step.outcome, 'failure')
    assert.match(run.reason, /expected fail/i)
  }
})
