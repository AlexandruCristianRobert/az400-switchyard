import { test } from 'node:test'
import assert from 'node:assert/strict'
import { assess, challenges } from '../src/pipeline/index.mjs'

const get = id => {
  const challenge = challenges.find(c => c.id === id)
  assert.ok(challenge, `Expected exercise ${id}`)
  return challenge
}
function grade(id, text = get(id).solution) {
  const result = assess(id, text)
  assert.deepEqual(result.errors, [])
  return result
}
const job = (run, name) => run.jobs.find(j => j.name === name)

test('Azure Repos filters intersect branch and changed paths while leaving policy and manual runs alone', () => {
  const { passed, runs } = grade('trigger')
  assert.ok(passed)
  const run = text => runs.find(r => r.label === text)
  for (const [label, expected] of [
    ['Main booking change', true], ['Release change', true],
    ['Docs only', false], ['Docs and code', true], ['Other project', false],
    ['Case mismatch', false], ['Feature push', false], ['Nested code', true],
    ['Manual queue', true], ['Pull request policy', true]
  ]) {
    assert.equal(run(label)?.queued, expected, label)
    assert.equal(run(label).jobs[0].status, expected ? 'succeeded' : 'skipped', label)
  }
  const disabled = grade('trigger', get('trigger').solution.replace(/^trigger:[\s\S]*?\njobs:/, 'trigger: none\njobs:'))
  assert.equal(disabled.passed, false)
  assert.ok(disabled.runs.find(r => r.label === 'Pull request policy').queued)
  assert.ok(disabled.runs.find(r => r.label === 'Manual queue').queued)
})

test('literal folders, globbed paths and branch lists with block syntax are equivalent', () => {
  const text = `trigger:
  branches:
    include:
    - releases/*
    - main
  paths:
    include: [src/booking]
    exclude: [src/booking/docs]
` + get('trigger').solution.slice(get('trigger').solution.indexOf('jobs:'))
  assert.equal(grade('trigger', text).passed, true)
  assert.equal(grade('trigger', text.replace('src/booking/docs', 'src/booking/Docs')).passed, false)
  assert.equal(grade('trigger', text.replace('releases/*', 'releases*')).passed, false)
  assert.equal(grade('trigger', text.replace('[src/booking]', "['src/booking/*']")).passed, false)
  assert.equal(grade('trigger', text.slice(text.indexOf('jobs:'))).passed, false)
})

test('skipping the job cannot stand in for suppressing a CI run', () => {
  const source = get('trigger').solution
  const jobs = source.slice(source.indexOf('jobs:')).replace('  steps:', '  condition: false\n  steps:')
  const result = grade('trigger', jobs)
  const docs = result.runs.find(r => r.label === 'Docs only')
  assert.ok(docs.queued)
  assert.equal(docs.jobs[0].status, 'skipped')
  assert.equal(docs.passed, false)
  assert.match(docs.reason, /queue/i)
})

test('triggers reject unsupported filters and invalid repository paths', () => {
  const text = get('trigger').solution
  for (const edit of [
    text.replace('trigger:', 'trigger:\n  batch: true'),
    text.replace('src/booking/**', 'src/**test'),
    text.replace('src/booking/**', '$(root)/**'),
    text.replace('src/booking/**', 'src/../other'),
    text.replace('branches:', 'branches:\n    typo: true'),
    'pr: none\n' + text
  ]) {
    const result = assess('trigger', edit)
    assert.ok(result.errors.length, edit)
    assert.deepEqual(result.runs, [])
  }
})

test('parallelism is bounded independently by eligible agents and organization slots', () => {
  const result = grade('parallel')
  assert.ok(result.passed)
  const open = result.runs.find(run => run.label === 'Two free agents')
  assert.equal(job(open, 'Unit').start, 2)
  assert.equal(job(open, 'Contract').start, 2)
  assert.equal(job(open, 'Bundle').end, 8)
  for (const label of ['One eligible agent', 'One parallel job']) {
    const run = result.runs.find(run => run.label === label)
    assert.equal(job(run, 'Bundle').end, 11)
    assert.ok(job(run, 'Unit').end <= job(run, 'Contract').start ||
      job(run, 'Contract').end <= job(run, 'Unit').start)
    assert.match(job(run, 'Contract').detail, /wait|queue/i)
  }
  for (const name of ['Compile', 'Unit', 'Contract']) {
    const run = result.runs.find(run => job(run, name).status === 'failed')
    assert.equal(job(run, 'Bundle').status, 'skipped', name)
  }
  assert.equal(grade('parallel', get('parallel').starter).passed, false)
})

test('swapping parallel test declarations preserves behavior when only one slot is free', () => {
  const source = get('parallel').solution
  const swapped = source.replace(/(- job: Unit[\s\S]*?)(- job: Contract[\s\S]*?)(- job: Bundle)/, '$2$1$3')
  assert.ok(grade('parallel', swapped).passed)
  assert.equal(grade('parallel', source.replace('[Unit, Contract]', 'Unit')).passed, false)
  assert.equal(grade('parallel', source.replace('dependsOn: Compile', 'dependsOn: []')).passed, false)
})

test('job result lookups have direct scope while implicit success follows the complete graph', () => {
  const text = get('parallel').solution
  const read = text.replace('job: Bundle', "job: Bundle\n  condition: and(succeeded(), eq(dependencies.Compile.result, 'Succeeded'))")
  const missing = grade('parallel', read)
  assert.equal(missing.passed, false)
  assert.match(missing.runs[0].reason, /Compile.*dependsOn|dependsOn.*Compile/)
  assert.ok(grade('parallel', read.replace('[Unit, Contract]', '[Unit, Contract, Compile]')).passed)
  const forced = text.replaceAll('dependsOn: Compile', 'dependsOn: Compile\n  condition: always()')
  const failed = grade('parallel', forced).runs.find(r => r.label === 'Compile fails')
  assert.equal(job(failed, 'Unit').status, 'succeeded')
  assert.equal(job(failed, 'Contract').status, 'succeeded')
  assert.equal(job(failed, 'Bundle').status, 'skipped')
})
