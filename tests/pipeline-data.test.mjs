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
function blocked(id, text) {
  const result = assess(id, text)
  assert.equal(result.passed, false)
  assert.ok(result.errors.length)
  assert.deepEqual(result.runs, [])
}

test('the consumer needs both a named output and a successful producer', () => {
  const correct = grade('output')
  assert.ok(correct.passed)
  const share = run => run.jobs.find(j => j.name === 'Share')
  const lookup = (result, label) => share(result.runs.find(r => r.label === label))
  assert.equal(lookup(correct, 'Eligible bundle').status, 'succeeded')
  for (const label of ['Withheld bundle', 'Integrity failure', 'Canceled inspection', 'Pending review']) {
    assert.equal(lookup(correct, label).status, 'skipped', label)
  }
  const { solution } = get('output')
  for (const edit of [
    solution.replace(';isOutput=true', ''),
    solution.replace('isOutput=true', 'isOutput=false'),
    solution.replace('name: signal', 'name: elsewhere'),
    solution.replace('signal.ready', 'signal.other'),
    solution.replace('dependsOn: Inspect', 'dependsOn: []'),
    solution.replace('    name: signal\n', '')
  ]) {
    const broken = grade('output', edit)
    assert.equal(lookup(broken, 'Eligible bundle').status, 'skipped')
    assert.equal(broken.passed, false)
  }
  const unsafe = grade('output', solution.replace('succeeded()', 'always()'))
  assert.equal(lookup(unsafe, 'Integrity failure').status, 'succeeded')
  assert.equal(unsafe.passed, false)
})

test('coordinated output renames and an equivalent Boolean test work', () => {
  const source = get('output').solution
  const renamed = source.replaceAll('signal', 'signal2').replaceAll('ready', 'selected')
    .replace('variable=selected;isOutput=true', 'isOutput=true;variable=selected;')
    .replace("eq(dependencies.Inspect.outputs['signal2.selected'], 'yes')",
      "in(dependencies['Inspect'].outputs['signal2.selected'], 'YES', 'Yes')")
  assert.equal(grade('output', renamed).passed, true)
})

test('Azure step names and output variable names have distinct allowed characters', () => {
  const text = get('output').solution
  for (const step of ['signal-ready', '9-signal', 'gate_2']) {
    const renamed = text.replaceAll('ready', 'vote.state').replaceAll('signal', step)
    assert.ok(grade('output', renamed).passed)
  }
  const acrossStages = get('signal').solution.replaceAll('vote', 'gate-1').replaceAll('promote', 'can.promote')
  assert.ok(grade('signal', acrossStages).passed)
  blocked('output', text.replaceAll('signal', 'vote.state'))
  blocked('output', text.replaceAll('ready', 'ready-state'))
  blocked('output', text.replaceAll('Inspect', 'Inspect-job'))
})

test('reserved output prefixes are blocked regardless of case, and the same text can occur later', () => {
  const text = get('output').solution
  for (const variable of ['EndpointOwner', 'INPUTData', 'secretDecision', 'pAtHName', 'secureFileHash']) {
    const result = assess('output', text.replaceAll('ready', variable))
    assert.match(result.errors[0]?.message ?? '', /reserved/i, variable)
    assert.deepEqual(result.runs, [])
  }
  assert.ok(grade('output', text.replaceAll('ready', 'isSecretReady')).passed)
})

test('whitespace around logging command properties gets a targeted correction', () => {
  const text = get('output').solution
  for (const invalid of [' isOutput=true', 'isOutput =true', 'isOutput= true', 'isOutput=true ']) {
    const result = assess('output', text.replace('isOutput=true', invalid))
    assert.match(result.errors[0]?.message ?? '', /spaces.*isOutput=true/i, invalid)
    assert.deepEqual(result.runs, [])
  }
})

test('extra shell commands and unsupported logging properties are rejected', () => {
  const text = get('output').solution
  for (const edit of [
    text.replace('$(decision)', '$(decision)"; echo "yes'),
    text.replace('$(decision)', 'yes'),
    text.replace('$(decision)', '$(other)'),
    text.replace('isOutput=true', 'isOutput=true;isSecret=true'),
    text.replace('isOutput=true', 'isOutput=false;isOutput=true'),
    text.replace('name: signal', 'name: test a')
  ]) blocked('output', edit)
})

test('a disabled step must be absent in the expanded plan, not merely skipped at runtime', () => {
  const correct = grade('parameter')
  assert.ok(correct.passed)
  const steps = (result, label) => result.runs.find(r => r.label === label).jobs[0].steps
  for (const label of ['Default queue', 'Explicitly disabled']) {
    assert.deepEqual(steps(correct, label).map(s => s.name), ['npm run build', 'npm run save:preview'])
  }
  assert.equal(steps(correct, 'Opted in')[1].status, 'succeeded')
  assert.equal(steps(correct, 'Build fails')[1].status, 'skipped')
  assert.equal(steps(correct, 'Coach tests fail')[2].status, 'skipped')
  const broken = grade('parameter', get('parameter').starter)
  assert.equal(broken.passed, false)
  assert.equal(steps(broken, 'Explicitly disabled')[1].status, 'skipped')
  assert.equal(steps(broken, 'Explicitly disabled').length, 3)
})

test('Boolean parameters support direct conditions but cannot be replaced with undeclared values', () => {
  const text = get('parameter').solution
  assert.ok(grade('parameter', text.replace('eq(parameters.includeCoach, true)', 'parameters.includeCoach')).passed)
  assert.ok(grade('parameter', text.replace('eq(parameters.includeCoach, true)', "ne(parameters['includeCoach'], false)")).passed)
  assert.equal(grade('parameter', text.replace('default: false', 'default: true')).passed, false)
  assert.equal(grade('parameter', text.replace('includeCoach, true', 'includeCoach, false')).passed, false)
  for (const edit of [
    text.replace('parameters.includeCoach', 'variables.includeCoach'),
    text.replace('parameters.includeCoach', 'parameters.notDeclared'),
    text.replace('eq(parameters.includeCoach, true)', 'succeeded()'),
    text.replace('type: boolean', 'type: number'),
    text.replace('default: false', 'default: maybe'),
    text.replace('if eq(', 'each eq(')
  ]) blocked('parameter', edit)
})

test('the package name resolves against the current run independently on each fresh agent', () => {
  const result = grade('artifact')
  assert.ok(result.passed)
  for (const buildId of ['7021', '7022']) {
    const run = result.runs.find(r => r.inputs.includes(buildId) && r.jobs[0].status === 'succeeded')
    assert.ok(run)
    assert.equal(run.jobs[0].steps[1].effect, `booking-${buildId}`)
    assert.equal(run.jobs[1].steps[0].effect, `booking-${buildId}`)
    assert.equal(run.jobs[1].steps[1].status, 'succeeded')
    assert.ok(run.jobs[1].start >= run.jobs[0].end)
  }
  const broken = result.runs.find(r => r.jobs[0].status === 'failed')
  assert.equal(broken.jobs[0].steps[1].status, 'skipped')
  assert.equal(broken.jobs[1].status, 'skipped')
})

test('a hard-coded id, wrong folder, wrong package, and missing handoff all fail differently', () => {
  const text = get('artifact').solution
  assert.ok(grade('artifact', text.replace('publish: dist', 'publish: ./dist')).passed)
  assert.ok(grade('artifact', text.replace('publish: dist', 'publish: $(Build.SourcesDirectory)/dist')).passed)
  const fixed = grade('artifact', text.replaceAll('$(Build.BuildId)', '7021'))
  assert.equal(fixed.passed, false)
  assert.ok(fixed.runs.some(r => r.passed && r.inputs.includes('7021')))
  assert.ok(fixed.runs.some(r => !r.passed && r.inputs.includes('7022')))
  const wrongPath = grade('artifact', text.replace('publish: dist', 'publish: tmp'))
  assert.equal(wrongPath.runs[0].jobs[0].status, 'failed')
  const wrongName = grade('artifact', text.replace('artifact: booking-', 'artifact: tickets-'))
  assert.equal(wrongName.runs[0].jobs[1].steps[0].status, 'failed')
  assert.equal(grade('artifact', text.replace('dependsOn: Build', 'dependsOn: []')).passed, false)
  blocked('artifact', text.replace('download: current', 'download: unrelatedPipeline'))
  blocked('artifact', text.replace('Build.BuildId', 'Build.Unknown'))
})
