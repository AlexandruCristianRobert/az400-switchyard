import { test } from 'node:test'
import assert from 'node:assert/strict'
import { assess, challenges } from '../src/pipeline/index.mjs'
import { compile } from '../src/pipeline/plan.mjs'
import { simulate } from '../src/pipeline/engine.mjs'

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
function blocked(id, text, regex) {
  const result = assess(id, text)
  assert.equal(result.passed, false)
  assert.match(result.errors[0]?.message ?? '', regex)
  assert.deepEqual(result.runs, [])
}

test('an optional check may skip on a feature branch but a skipped child cannot hide a failed build', () => {
  const result = grade('stages')
  assert.ok(result.passed)
  for (const [label, expected] of [
    ['Main passes', ['succeeded', 'succeeded', 'succeeded']],
    ['Feature preview', ['succeeded', 'skipped', 'succeeded']],
    ['Coach test fails', ['succeeded', 'failed', 'skipped']],
    ['Build fails', ['failed', 'skipped', 'skipped']],
    ['Build canceled', ['canceled', 'skipped', 'skipped']]
  ]) {
    const run = scenario(result, label)
    assert.deepEqual(run.stages.map(s => s.status), expected, label)
    assert.equal(job(run, 'Publish').status, expected[2], label)
    assert.equal(job(run, 'Publish').steps[0].status, expected[2], label)
    assert.equal(job(run, 'Publish').stage, 'Preview')
  }
  const starter = grade('stages', get('stages').starter)
  assert.equal(starter.passed, false)
  assert.equal(job(scenario(starter, 'Build fails'), 'Publish').status, 'succeeded')
})

test('custom conditions respect stage scope, dependency cycles and explicit parallel roots', () => {
  const text = get('stages').solution
  const alternate = text.replace("in(dependencies.Coach.result, 'Succeeded', 'Skipped')",
    "or(eq(dependencies.Coach.result, 'Skipped'), eq(dependencies.Coach.result, 'Succeeded'))")
  assert.equal(grade('stages', alternate).passed, true)
  const unsafe = text.replace('stage: Coach', 'stage: Coach\n  dependsOn: []')
  assert.equal(grade('stages', unsafe).passed, false)
  const run = scenario(grade('stages', unsafe), 'Main passes')
  assert.equal(stage(run, 'Build').start, 0)
  assert.equal(stage(run, 'Coach').start, 0)
  blocked('stages', text.replace('stage: Build', 'stage: Build\n  dependsOn: Preview'), /cycle|circular/i)
  blocked('stages', text.replace('stage: Coach', 'stage: Coach\n  dependsOn: Publish'), /stage/i)
  blocked('stages', text.replace('job: Publish', 'job: Publish\n    dependsOn: Build'), /job/i)
  blocked('stages', text.replace('stage: Coach', 'stage: Coach\n  dependsOn: Coach'), /cycle|circular/i)
  blocked('stages', text + 'jobs: []\n', /jobs|stages/i)
})

test('reading an earlier stage result requires a direct dependency with an actionable diagnostic', () => {
  const source = get('stages').solution
  for (const edit of [source.replace('[Build, Coach]', 'Coach'), source.replace('  dependsOn: [Build, Coach]\n', '')]) {
    const result = grade('stages', edit)
    const main = scenario(result, 'Main passes')
    assert.equal(result.passed, false)
    const preview = stage(main, 'Preview')
    assert.equal(preview.status, 'skipped')
    assert.equal(preview.checks.find(c => c.expression === 'dependencies.Build.result').value, null)
    assert.match(main.reason, /Build.*dependsOn|dependsOn.*Build/)
  }
  assert.ok(grade('stages', source.replace('[Build, Coach]', '[Coach, Build]')).passed)
})

test('status functions still see an indirect failed or canceled ancestor behind a skipped stage', () => {
  const edit = get('stages').solution.replace('[Build, Coach]', 'Coach').replace(
    "eq(dependencies.Build.result, 'Succeeded')", 'not(or(failed(), canceled()))')
  const result = grade('stages', edit)
  assert.ok(result.passed)
  for (const [label, expected] of [['Build fails', 'failed()'], ['Build canceled', 'canceled()']]) {
    const run = scenario(result, label)
    assert.equal(stage(run, 'Coach').status, 'skipped')
    assert.equal(stage(run, 'Preview').checks.find(c => c.expression === expected).value, true)
    assert.equal(job(run, 'Publish').status, 'skipped')
  }
})

test('an intermediate stage cannot relay an earlier output implicitly', () => {
  // The learner exercise keeps both original stages fixed. Insert a third
  // stage here solely to test the simulator's output visibility boundary.
  const middle = `- stage: Relay
  jobs:
  - job: Retain
    steps:
    - script: npm run verify
`
  const source = get('signal').solution.replace('- stage: Partner', middle + '- stage: Partner')
  const run = text => simulate(compile(text), {}, { decision: 'yes' })
  const hidden = run(source)
  assert.equal(stage(hidden, 'Evaluate').outputs['inspect.vote.promote'], 'yes')
  assert.equal(stage(hidden, 'Relay').status, 'succeeded')
  assert.equal(stage(hidden, 'Partner').status, 'skipped')
  const exposed = run(source.replace('stage: Partner', 'stage: Partner\n  dependsOn: [Relay, Evaluate]'))
  assert.equal(stage(exposed, 'Partner').status, 'succeeded')
})

test('environment approval is requested after an eligible stage condition and before any stage job', () => {
  const result = grade('approval')
  assert.ok(result.passed)
  const allowed = scenario(result, 'Approved after review')
  assert.equal(stage(allowed, 'Release').gate, 'approved')
  assert.equal(job(allowed, 'Site').environment, 'booking-prod')
  assert.equal(job(allowed, 'Site').status, 'succeeded')
  assert.equal(job(allowed, 'Site').start, job(allowed, 'Verify').end + 4)
  assert.match(job(allowed, 'Site').detail, /approved/i)
  for (const [label, gate] of [
    ['Review rejected', 'rejected'], ['Approval expires', 'timed out'],
    ['Feature branch', undefined], ['Failed verification', undefined]
  ]) {
    const run = scenario(result, label)
    assert.equal(stage(run, 'Release').gate, gate)
    assert.equal(job(run, 'Site').status, 'skipped')
    assert.equal(job(run, 'Site').steps[0].status, 'skipped')
  }
  const starter = grade('approval', get('approval').starter)
  assert.equal(starter.passed, false)
  assert.equal(job(scenario(starter, 'Review rejected'), 'Site').status, 'succeeded')
})

test('putting the branch check on the deployment still requests unwanted approval', () => {
  const source = get('approval').solution
  const condition = source.match(/^  condition:[^\n]*(?:\n    +[^\n]+)*/m)[0]
  const text = source.replace(condition + '\n', '')
    .replace('deployment: Site', 'deployment: Site\n  ' + condition.replaceAll('\n', '\n  '))
  const result = grade('approval', text)
  const feature = scenario(result, 'Feature branch')
  assert.equal(stage(feature, 'Release').gate, 'approved')
  assert.equal(job(feature, 'Site').status, 'skipped')
  assert.equal(feature.passed, false)
  assert.match(feature.reason, /approval|check/i)
  assert.equal(grade('approval', source.replace('environment: booking-prod', 'environment: {name: booking-prod}')).passed, true)
})

test('unsupported checks, strategies and environment names cannot create a fake protected deployment', () => {
  const text = get('approval').solution
  blocked('approval', text.replace('environment: booking-prod', 'environment: booking-prod\n    approvals: true'), /approval/i)
  blocked('approval', text.replace('environment: booking-prod', 'environment: made-up'), /environment/i)
  blocked('approval', text.replace('environment: booking-prod', 'environment: {name: booking-prod, resourceName: host}'), /resourceName/i)
  blocked('approval', text.replace('runOnce:', 'rolling:'), /runOnce/i)
  blocked('approval', text.replace('deployment: Site', 'job: Site'), /environment|strategy|deployment/i)
})

test('a same-stage output path cannot silently grant access across a stage boundary', () => {
  const correct = grade('signal')
  assert.ok(correct.passed)
  const shipped = scenario(correct, 'Eligible bundle')
  assert.equal(stage(shipped, 'Partner').status, 'succeeded')
  assert.equal(job(shipped, 'Share').status, 'succeeded')
  for (const label of ['Withheld bundle', 'Integrity failure', 'Canceled inspection', 'Pending review']) {
    assert.equal(stage(scenario(correct, label), 'Partner').status, 'skipped')
  }
  const short = grade('signal', get('signal').starter)
  assert.equal(short.passed, false)
  assert.equal(job(scenario(short, 'Eligible bundle'), 'Share').status, 'skipped')
  const source = get('signal').solution
  assert.ok(grade('signal', source.replaceAll('vote', 'publishDecision')).passed)
  assert.equal(grade('signal', source.replace('succeeded()', 'always()')).passed, false)
  assert.equal(grade('signal', source.replace('isOutput=true', 'isOutput=false')).passed, false)
  assert.equal(grade('signal', source.replace('stage: Partner', 'stage: Partner\n  dependsOn: []')).passed, false)
})
