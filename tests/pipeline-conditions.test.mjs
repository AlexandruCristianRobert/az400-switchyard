import { test } from 'node:test'
import assert from 'node:assert/strict'
import { assess, challenges } from '../src/pipeline/index.mjs'

const find = id => {
  const challenge = challenges.find(c => c.id === id)
  assert.ok(challenge, `Expected exercise ${id}`)
  return challenge
}
function grade(id, text = find(id).solution) {
  const result = assess(id, text)
  assert.deepEqual(result.errors, [])
  assert.ok(result.runs.length > 1)
  return result
}
function condition(id, expression) {
  return find(id).solution.replace(/^([ ]*)condition:[^\n]*(?:\n\1 +[^\n]+)*/m,
    (_, indent) => `${indent}condition: ${expression}`)
}
const job = (run, name) => run.jobs.find(j => j.name === name)

test('JUnit evidence survives a failed command while preserving the original failure', () => {
  const result = grade('results')
  assert.ok(result.passed)
  const task = run => job(run, 'Validate').steps[1]
  const command = run => job(run, 'Validate').steps[0]
  const failed = result.runs.find(r => command(r).status === 'failed')
  assert.notEqual(task(failed).status, 'skipped')
  assert.equal(job(failed, 'Validate').status, 'failed')
  assert.equal(task(result.runs.find(r => command(r).status === 'canceled')).status, 'skipped')
  assert.ok(result.runs.some(r => command(r).status === 'succeeded' && task(r).status === 'failed'))
  assert.ok(grade('results', condition('results', 'not(canceled())')).passed)
  for (const expression of ['always()', 'succeeded()', 'failed()']) {
    assert.equal(grade('results', condition('results', expression)).passed, false, expression)
  }
})

test('the grader notices a missing report, an ignored assertion and a mismatched report path', () => {
  const { solution } = find('results')
  for (const key of ['failTaskOnFailedTests', 'failTaskOnMissingResultsFile']) {
    const result = grade('results', solution.replace(key + ': true', key + ': false'))
    assert.equal(result.passed, false, key)
    assert.ok(result.runs.some(r => !r.passed && job(r, 'Validate').status === 'succeeded'))
  }
  assert.equal(grade('results', solution.replace('reports/*.xml', 'typo/*.xml')).passed, false)
  assert.ok(grade('results', solution.replace('reports/*.xml', '**/*.xml')).passed)
})

test('the branch comparison is a full ref check combined with the prerequisite result', () => {
  const result = grade('guard')
  assert.ok(result.passed)
  const byInput = findText => result.runs.filter(run => run.inputs.includes(findText))
  for (const ref of ['refs/heads/main', 'refs/heads/releases/winter']) {
    assert.ok(byInput(ref).some(run => job(run, 'Publish').status === 'succeeded'))
    assert.ok(byInput(ref).some(run => job(run, 'Verify').status === 'failed' && job(run, 'Publish').status === 'skipped'))
  }
  for (const ref of ['refs/tags/main', 'refs/heads/feature/main', 'refs/heads/releases-old/', 'refs/pull/']) {
    assert.ok(byInput(ref).some(run => job(run, 'Verify').status === 'succeeded' && job(run, 'Publish').status === 'skipped'), ref)
  }
  const starter = grade('guard', find('guard').starter)
  assert.equal(starter.passed, false)
  const canceled = starter.runs.find(r => job(r, 'Verify').status === 'canceled')
  assert.equal(job(canceled, 'Publish').status, 'succeeded')
})

test('nested and folded equivalent expressions work while partial matches and unsafe defaults fail', () => {
  const branch = "variables['Build.SourceBranch']"
  const expression = `and(
    or(startsWith(${branch}, 'refs/heads/releases/'),
       eq('refs/heads/main', ${branch})),
    not(or(failed(), canceled())))`
  assert.ok(grade('guard', condition('guard', '>-\n    ' + expression)).passed)
  assert.ok(grade('guard', condition('guard', `and(eq(dependencies['Verify'].result, 'succeeded'), or(eq(${branch}, 'refs/heads/main'), startsWith(${branch}, 'refs/heads/releases/')))`)).passed)
  const source = find('guard').solution
  for (const edit of [
    source.replace('releases/', 'releases'),
    source.replace('succeeded()', 'succeededOrFailed()'),
    source.replace('refs/heads/main', 'main'),
    source.replace('dependsOn: Verify', 'dependsOn: []')
  ]) assert.equal(grade('guard', edit).passed, false)
})

test('unsupported or malformed expressions produce feedback at the condition before any case runs', () => {
  for (const expression of [
    'and(succeeded())', 'or(true,)', 'unknown()', 'toString()', 'constructor()',
    'eq("main", "main")', 'succeeded() or always()', 'eq(variables.Build.SourceBranch, true)',
    'eq(variables.nonexistent, true)', 'eq(dependencies.Unknown.result, true)',
    '${{ eq(variables.x, true) }}', '$[always()]', 'not('.repeat(40) + 'true' + ')'.repeat(40),
    "eq('a', 'a') >>> typeof window", "or(true, eval('x'))"
  ]) {
    const text = condition('guard', expression)
    const result = assess('guard', text)
    assert.equal(result.passed, false, expression)
    assert.equal(result.errors[0]?.line, text.split('\n').findIndex(line => line.includes('condition:')) + 1, expression)
    assert.equal(result.runs.length, 0)
  }
})

test('partial success does not count as a clean CI result', () => {
  const result = grade('strict')
  assert.ok(result.passed)
  const partial = result.runs.find(r => job(r, 'Check').result === 'SucceededWithIssues')
  assert.equal(job(partial, 'Check').status, 'succeeded')
  assert.equal(job(partial, 'Promote').status, 'skipped')
  for (const [reason, status] of [['BatchedCI', 'succeeded'], ['IndividualCI', 'succeeded'], ['Manual', 'skipped'], ['Schedule', 'skipped'], ['PullRequest', 'skipped']]) {
    const run = result.runs.find(r => r.inputs.includes(reason) && job(r, 'Check').result === 'Succeeded')
    assert.equal(job(run, 'Promote').status, status, reason)
  }
  const unsafe = grade('strict', find('strict').starter)
  assert.ok(unsafe.runs.some(r => job(r, 'Check').result === 'SucceededWithIssues' && job(r, 'Promote').status === 'succeeded'))
  assert.equal(unsafe.passed, false)
})

test('failure diagnostics and final cleanup have different behavior after a cancellation', () => {
  const result = grade('cleanup')
  assert.ok(result.passed)
  const outcomes = result.runs.map(r => r.jobs[0].steps.map(s => s.status).join('/'))
  assert.ok(outcomes.includes('succeeded/skipped/succeeded'))
  assert.ok(outcomes.includes('failed/succeeded/succeeded'))
  assert.ok(outcomes.includes('canceled/skipped/succeeded'))
  assert.equal(grade('cleanup', find('cleanup').solution.replace('always()', 'succeededOrFailed()')).passed, false)
  assert.equal(grade('cleanup', find('cleanup').solution.replace('failed()', 'not(succeeded())')).passed, false)
})
