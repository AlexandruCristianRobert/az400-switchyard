import { test } from 'node:test'
import assert from 'node:assert/strict'
import { assess, challenges } from '../src/pipeline/index.mjs'

const get = id => {
  const challenge = challenges.find(c => c.id === id)
  assert.equal(challenge?.platform, 'GitHub Actions', id)
  return challenge
}
const job = (run, name) => run.jobs.find(j => j.name === name)
const scenario = (result, label) => result.runs.find(r => r.label === label)
function grade(id, text = get(id).solution) {
  const result = assess(id, text)
  assert.deepEqual(result.errors, [])
  return result
}
function blocked(id, text) {
  const invalid = assess(id, text)
  assert.equal(invalid.passed, false, text)
  assert.deepEqual(invalid.runs, [])
  assert.ok(invalid.errors[0]?.line > 0)
}

test('GitHub needs waits for both jobs and suppresses a package after a failure, cancellation or skip', () => {
  const result = grade('gh-needs')
  assert.ok(result.passed)
  const clean = scenario(result, 'Seats finishes last')
  assert.equal(job(clean, 'fares').start, 0)
  assert.equal(job(clean, 'seats').start, 0)
  assert.equal(job(clean, 'package').start, 5)
  assert.equal(job(clean, 'package').end, 7)
  const docs = scenario(result, 'Docs branch')
  assert.equal(job(docs, 'seats').result, 'skipped')
  for (const label of ['Docs branch', 'Fare check fails', 'Seat check fails', 'Check canceled']) {
    assert.equal(job(scenario(result, label), 'package').status, 'skipped', label)
  }
  assert.equal(grade('gh-needs', get('gh-needs').starter).passed, false)
})

test('Actions adds an implicit success test to a ref-only if, while always() overrides it', () => {
  const base = get('gh-needs').solution
  const guarded = base.replace('needs: [fares, seats]', "needs: [seats, fares]\n    if: github.event_name == 'push'")
  assert.ok(grade('gh-needs', guarded).passed)
  const forced = grade('gh-needs', guarded.replace("github.event_name == 'push'", "always() && github.event_name == 'push'"))
  assert.equal(forced.passed, false)
  assert.equal(job(scenario(forced, 'Seat check fails'), 'package').result, 'success')
  const skipped = grade('gh-needs', guarded.replace("github.event_name == 'push'", "${{ !cancelled() }}"))
  assert.equal(job(scenario(skipped, 'Docs branch'), 'package').status, 'succeeded')
})

test('A successful ship with always() leaves failed or canceled verification visible to notes', () => {
  const starter = grade('gh-review', get('gh-review').starter)
  for (const [label, result] of [['Verification fails', 'failure'], ['Canceled verification', 'cancelled']]) {
    const run = scenario(starter, label)
    const ship = job(run, 'ship')
    const notes = job(run, 'notes')
    assert.equal(job(run, 'verify').result, result)
    assert.equal(ship.result, 'success')
    assert.deepEqual(notes.needs, ['ship'])
    assert.equal(notes.start, ship.end)
    assert.equal(notes.end, notes.start)
    assert.equal(notes.result, 'skipped')
    assert.ok(notes.steps.every(step => step.status === 'skipped'))
    assert.match(notes.detail, new RegExp(`verify.*${result}`))
  }
})

test('GitHub checks the full chain for success but exposes only direct jobs through needs', () => {
  const chain = get('gh-needs').solution
    .replace('  fares:\n', '  fares:\n    needs: seats\n    if: always()\n')
    .replace('needs: [fares, seats]', 'needs: fares')
  const guard = expression => chain.replace('needs: fares', 'needs: fares\n    if: ' + expression)
  for (const text of [chain, guard("needs.fares.result == 'success'"), guard('success()')]) {
    const runs = grade('gh-needs', text)
    assert.equal(job(scenario(runs, 'Seats finishes last'), 'package').result, 'success')
    for (const label of ['Docs branch', 'Seat check fails', 'Check canceled']) {
      const run = scenario(runs, label)
      assert.equal(job(run, 'fares').result, 'success')
      assert.equal(job(run, 'package').result, 'skipped')
      assert.match(job(run, 'package').detail, new RegExp(`seats.*${job(run, 'seats').result}`))
    }
  }
  const onFailure = grade('gh-needs', guard("failure() && needs.fares.result == 'success'"))
  assert.equal(job(scenario(onFailure, 'Seat check fails'), 'package').result, 'success')
  assert.equal(job(scenario(onFailure, 'Docs branch'), 'package').result, 'skipped')
  blocked('gh-needs', guard("needs.seats.result == 'success'"))
})

test('wrong dialect, unsupported action versions and arbitrary run content stop before evaluation', () => {
  const base = get('gh-needs').solution
  for (const edit of [
    base.replace('needs:', 'dependsOn:'),
    base.replace('needs: [fares, seats]', 'needs: [fares, missing]'),
    base.replace('needs: [fares, seats]', 'needs: package'),
    base.replace('needs: [fares, seats]', 'needs: [fares, fares]'),
    base.replace('needs: [fares, seats]', 'needs: [fares, seats]\n    if: succeeded()'),
    base.replace('needs: [fares, seats]', 'needs: [fares, seats]\n    if: always() || unknown()'),
    base.replace('needs: [fares, seats]', 'needs: [fares, seats]\n    if: github.never == true'),
    base.replace('runs-on: ubuntu-latest', 'runs-on: custom-machine'),
    base.replace('actions/checkout@', 'unrelated/job@'),
    base.replace('run: node', 'run: echo changed && node'),
    base.replace('on: push', 'on: pull_request_target'),
    base.replace('on: push', 'on: [push, push]')
  ]) blocked('gh-needs', edit)
})

test('pull_request branch patterns inspect the base branch and path exclusions are ordered per file', () => {
  const result = grade('gh-filters')
  assert.ok(result.passed)
  for (const [label, expected] of [
    ['Main push', true], ['Nested release', true], ['Feature push', false],
    ['PR into main', true], ['PR out of main', false],
    ['PR into release', false], ['Docs push', false], ['Docs PR', false],
    ['Mixed PR', true], ['Sibling project', false]
  ]) assert.equal(scenario(result, label)?.queued, expected, label)
  const { solution } = get('gh-filters')
  const shallow = grade('gh-filters', solution.replace('releases/**', 'releases/*'))
  assert.equal(scenario(shallow, 'Nested release').queued, false)
  assert.equal(shallow.passed, false)
  const reversed = grade('gh-filters', solution.replace(
    "['src/booking/**', '!src/booking/docs/**']", "['!src/booking/docs/**', 'src/booking/**']"))
  assert.equal(reversed.passed, false)
  assert.equal(scenario(reversed, 'Docs push').queued, true)
})

test('empty trigger mapping values are supported while conflicting filter keys are rejected', () => {
  const { solution } = get('gh-needs')
  for (const replacement of ['on: [push]', 'on:\n  push:', 'on:\n  push: {}', "'on': push"]) {
    assert.ok(grade('gh-needs', solution.replace('on: push', replacement)).passed)
  }
  const filters = get('gh-filters').solution
  for (const edit of [
    filters.replace('push:', "push:\n    paths-ignore: ['docs/**']"),
    filters.replace('pull_request:', 'pull_request:\n    branches-ignore: [main]'),
    filters.replace("['src/booking/**', '!src/booking/docs/**']", "['!src/booking/docs/**']"),
    filters.replace('releases/**', 'releases/[a-z]'),
    filters.replace('pull_request:', 'pull_request_target:')
  ]) blocked('gh-filters', edit)
})

test('a bare leading exclamation mark explains the YAML quoting fix at the affected line', () => {
  const condition = get('gh-status').solution.replace(/\$\{\{ (!cancelled.*) \}\}/, '$1')
  const pattern = get('gh-filters').solution.replace(/'(!src\/booking\/docs\/\*\*)'/, '$1')
  const tag = assess('gh-status', condition)
  assert.equal(tag.errors[0].line, condition.split('\n').findIndex(line => line.includes('if: !')) + 1)
  assert.match(tag.errors[0].message, /!\s*.*\$\{\{/)
  const exclude = assess('gh-filters', pattern)
  assert.equal(exclude.errors[0].line, pattern.split('\n').findIndex(line => line.includes(', !')) + 1)
  assert.match(exclude.errors[0].message, /quote.*negative pattern/i)
  assert.equal(tag.runs.length + exclude.runs.length, 0)
})

test('GitHub approval keys direct learners to environment settings for the correct product', () => {
  for (const id of ['gh-review', 'gh-oidc']) {
    const text = get(id).solution
    for (const edit of [
      'booking-prod\n    approvals: [release-owner]',
      '{name: booking-prod, approval: required}',
      'booking-prod\n    reviewers: [owner]'
    ]) {
      const { errors } = assess(id, text.replace('environment: booking-prod', 'environment: ' + edit))
      assert.match(errors[0].message, /environment settings/i)
      assert.doesNotMatch(errors[0].message, /Azure DevOps/)
    }
  }
})

test('continue-on-error exposes the raw failure through outcome and a successful conclusion', () => {
  const result = grade('gh-status')
  assert.ok(result.passed)
  const failed = scenario(result, 'Tests fail').jobs[0]
  assert.equal(failed.steps[1].outcome, 'failure')
  assert.equal(failed.steps[1].conclusion, 'success')
  assert.equal(failed.steps[2].status, 'succeeded')
  assert.equal(failed.steps[3].status, 'failed')
  assert.equal(failed.result, 'failure')
  const clean = scenario(result, 'Tests pass').jobs[0]
  assert.equal(clean.steps[2].status, 'succeeded')
  assert.equal(clean.steps[3].status, 'skipped')
  const canceled = scenario(result, 'Tests canceled').jobs[0]
  assert.equal(canceled.result, 'cancelled')
  assert.equal(canceled.steps[2].status, 'skipped')
  const checkout = scenario(result, 'Checkout fails').jobs[0]
  assert.ok(checkout.steps.slice(1).every(s => s.status === 'skipped'))
  const broken = grade('gh-status', get('gh-status').starter)
  assert.equal(broken.passed, false)
  assert.equal(scenario(broken, 'Tests fail').jobs[0].result, 'success')
})

test('Actions expressions accept nested conditions and reject unsupported or malformed syntax', () => {
  const source = get('gh-status').solution
  const clause = "steps.tests.outcome == 'failure'"
  const equivalent = source.replace(clause, "${{ (steps['tests'].outcome == 'FAILURE') && !cancelled() }}")
  assert.equal(grade('gh-status', equivalent).passed, true)
  assert.equal(grade('gh-status', source.replace(clause, "steps.tests.conclusion == 'failure'")).passed, false)
  for (const expression of [
    '${{ success() }', "steps.unknown.outcome == 'failure'", 'success(1)', 'github.token',
    "needs.inspect.result == 'success'", 'failure() || constructor()', 'always() ||',
    'true )', '${{ ' + '!'.repeat(100) + 'true }}', "steps.tests.outcome = 'failure'"
  ]) blocked('gh-status', source.replace(clause, () => expression))
})
