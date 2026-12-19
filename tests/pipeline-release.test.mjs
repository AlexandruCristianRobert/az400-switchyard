import { test } from 'node:test'
import assert from 'node:assert/strict'
import { assess, challenges } from '../src/pipeline/index.mjs'

const get = id => {
  const challenge = challenges.find(c => c.id === id)
  assert.ok(challenge, `Expected exercise ${id}`)
  return challenge
}
const job = (run, name) => run.jobs.find(j => j.name === name)
const stage = (run, name) => run.stages.find(s => s.name === name)
const scenario = (result, label) => result.runs.find(r => r.label === label)

function grade(id, text = get(id).solution) {
  const result = assess(id, text)
  assert.deepEqual(result.errors, [])
  return result
}

test('the public ring waits for both health signals and preserves advisory latency', () => {
  const result = grade('ring')
  assert.ok(result.passed)
  const clean = scenario(result, 'Ready for all')
  assert.equal(job(clean, 'Staff').start, 0)
  assert.equal(job(clean, 'Latency').start, 1)
  assert.equal(job(clean, 'Errors').start, 1)
  assert.equal(stage(clean, 'Observe').end, 4)
  assert.equal(stage(clean, 'Public').gate, 'approved')
  assert.equal(job(clean, 'Travelers').start, 8)
  const advisory = scenario(result, 'Latency warning')
  assert.equal(stage(advisory, 'Observe').result, 'SucceededWithIssues')
  for (const label of ['Latency warning', 'Errors rise', 'Pilot fails', 'Observation canceled']) {
    const run = scenario(result, label)
    assert.equal(stage(run, 'Public').gate, undefined, label)
    assert.equal(job(run, 'Travelers').status, 'skipped', label)
  }
  assert.equal(job(scenario(result, 'Approval denied'), 'Travelers').status, 'skipped')
  assert.equal(grade('ring', get('ring').starter).passed, false)
})

test('default stage order is valid but a loose success check accepts a warning', () => {
  const { solution } = get('ring')
  assert.ok(grade('ring', solution.replace('  dependsOn: Observe\n', '')).passed)
  const unsafe = grade('ring', solution.replace("eq(dependencies.Observe.result, 'Succeeded')", 'succeeded()'))
  assert.equal(unsafe.passed, false)
  assert.equal(job(scenario(unsafe, 'Latency warning'), 'Travelers').status, 'succeeded')
  assert.equal(grade('ring', solution.replace('continueOnError: true', 'continueOnError: false')).passed, false)
  assert.equal(grade('ring', solution.replace('job: Errors', 'job: Errors\n    dependsOn: Latency')).passed, false)
})

test('runOnce selects exactly one terminal hook after deploy, traffic switch and the probe', () => {
  const result = grade('rollback')
  assert.ok(result.passed)
  const healthy = scenario(result, 'Healthy release').jobs[0]
  assert.deepEqual(healthy.steps.map(s => s.hook), ['deploy', 'routeTraffic', 'postRouteTraffic', 'on.failure', 'on.success'])
  assert.deepEqual(healthy.steps.map(s => s.status), ['succeeded', 'succeeded', 'succeeded', 'skipped', 'succeeded'])
  for (const [label, expected] of [
    ['Deployment fails', ['failed', 'skipped', 'skipped', 'succeeded', 'skipped']],
    ['Switch fails', ['succeeded', 'failed', 'skipped', 'succeeded', 'skipped']],
    ['Checkout probe fails', ['succeeded', 'succeeded', 'failed', 'succeeded', 'skipped']],
    ['Restore fails', ['succeeded', 'succeeded', 'failed', 'failed', 'skipped']],
    ['Archive fails', ['succeeded', 'succeeded', 'succeeded', 'skipped', 'failed']]
  ]) {
    const deploy = scenario(result, label).jobs[0]
    assert.equal(deploy.status, 'failed', label)
    assert.deepEqual(deploy.steps.map(s => s.status), expected, label)
  }
  const starter = grade('rollback', get('rollback').starter)
  assert.equal(starter.passed, false)
  const wrong = scenario(starter, 'Healthy release').jobs[0]
  assert.equal(wrong.steps.find(s => s.key === 'switchyard restore previous').status, 'succeeded')
})

test('the deployment has to use the lifecycle hooks, not just run the same commands in one script list', () => {
  const source = get('rollback').solution
  const flat = source.replace('      routeTraffic:\n        steps:\n', '')
  const result = grade('rollback', flat)
  assert.equal(result.passed, false)
  assert.match(result.runs[0].reason, /routeTraffic/)
  const swapped = source.replace('failure:', 'swap:').replace('success:', 'failure:').replace('swap:', 'success:')
  assert.equal(grade('rollback', swapped).passed, false)
  for (const edit of [
    source.replace('runOnce:', 'canary:'),
    source.replace('on:', 'after:'),
    source.replace('failure:', 'fail:'),
    source.replace('switchyard restore previous', 'switchyard archive evidence'),
    source.replace('postRouteTraffic:', 'postRouteTraffic:\n        pool: server')
  ]) {
    const invalid = assess('rollback', edit)
    assert.ok(invalid.errors.length)
    assert.deepEqual(invalid.runs, [])
  }
})

test('the capstone requests approval only on clean, eligible release CI runs', () => {
  const result = grade('dispatch')
  assert.ok(result.passed)
  for (const label of ['Release push', 'Release batch']) {
    const run = scenario(result, label)
    assert.equal(stage(run, 'Release').gate, 'approved')
    assert.equal(job(run, 'Site').environment, 'booking-prod')
    assert.equal(job(run, 'Site').status, 'succeeded')
  }
  for (const label of [
    'Manual release', 'Scheduled release', 'Main push', 'Similar prefix',
    'Tag', 'Pull request', 'Withheld bundle', 'Pending review', 'Contracts fail',
    'Advisory warning', 'Canceled inspection'
  ]) {
    const run = scenario(result, label)
    assert.equal(stage(run, 'Release').gate, undefined, label)
    assert.equal(job(run, 'Site').status, 'skipped', label)
  }
  const denied = scenario(result, 'Approval denied')
  assert.equal(stage(denied, 'Release').gate, 'rejected')
  assert.equal(job(denied, 'Site').status, 'skipped')
  assert.equal(grade('dispatch', get('dispatch').starter).passed, false)
})

test('no capstone safeguard is redundant against the supplied counterexamples', () => {
  const { solution } = get('dispatch')
  for (const edit of [
    solution.replace("eq(dependencies.Verify.result, 'Succeeded')", 'succeeded()'),
    solution.replace('refs/heads/releases/', 'refs/heads/releases'),
    solution.replace("in(variables['Build.Reason'], 'IndividualCI', 'BatchedCI')", "ne(variables['Build.Reason'], 'PullRequest')"),
    solution.replace(', \'BatchedCI\'', ", 'Manual'"),
    solution.replace("eq(dependencies.Verify.outputs['Inspect.vote.ready'], 'yes')", "ne(dependencies.Verify.outputs['Inspect.vote.ready'], 'no')"),
    solution.replace('isOutput=true', 'isOutput=false'),
    solution.replace('environment: booking-prod', 'environment: booking-preview'),
    solution.replace('stage: Release', 'stage: Release\n  dependsOn: []')
  ]) {
    const invalid = grade('dispatch', edit)
    assert.equal(invalid.passed, false, edit)
    assert.ok(invalid.runs.some(run => !run.passed && run.reason.length > 10))
  }
})
