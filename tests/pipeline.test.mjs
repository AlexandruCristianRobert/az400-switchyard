import { test } from 'node:test'
import assert from 'node:assert/strict'
import { assess, challenges } from '../src/pipeline/index.mjs'

const join = `jobs:
- job: Fares
  steps:
  - script: npm run test:fares
- job: Tickets
  steps:
  - script: npm run test:tickets
- job: Package
  dependsOn: [Fares, Tickets]
  steps:
  - script: npm run package
`

function grade(yaml) {
  const result = assess('join', yaml)
  assert.deepEqual(result.errors, [])
  assert.ok(result.runs.length > 1)
  return result
}
const job = (run, name) => run.jobs.find(j => j.name === name)

test('the first repair waits for the slower check in either order', () => {
  const result = grade(join)
  assert.equal(result.passed, true)
  assert.deepEqual(result.runs[0].jobs.map(j => [j.name, j.start, j.end]), [
    ['Fares', 0, 3], ['Tickets', 0, 5], ['Package', 5, 7]
  ])
  assert.ok(result.runs.some(run => job(run, 'Fares').end > job(run, 'Tickets').end &&
    job(run, 'Package').start === job(run, 'Fares').end && job(run, 'Package').status === 'succeeded'))
})

test('losing an edge exposes the exact early start and a failed dependency', () => {
  const { starter } = challenges.find(c => c.id === 'join')
  const result = grade(starter)
  assert.equal(result.passed, false)
  assert.equal(result.runs[0].passed, false)
  assert.equal(job(result.runs[0], 'Package').start, 3)
  assert.match(result.runs[0].reason, /Package/)
  const failure = result.runs.find(run => job(run, 'Tickets').status === 'failed')
  assert.equal(job(failure, 'Package').status, 'succeeded')
  assert.equal(failure.passed, false)
  assert.equal(grade(join.replace('[Fares, Tickets]', 'Tickets')).passed, false)
})

test('a failed or canceled prerequisite suppresses the package and all its steps', () => {
  const result = grade(join)
  for (const [name, status] of [['Fares', 'failed'], ['Tickets', 'failed'], ['Tickets', 'canceled']]) {
    const run = result.runs.find(run => job(run, name).status === status)
    const pkg = job(run, 'Package')
    assert.equal(pkg.status, 'skipped')
    assert.equal(pkg.start, pkg.end)
    assert.equal(pkg.steps[0].status, 'skipped')
  }
})

test('block lists, comments, quoted scripts, reordered jobs and explicit success work', () => {
  const text = `# A forward reference
jobs:
  - job: Package
    dependsOn:
      - Tickets
      - Fares
    condition: succeeded()
    steps:
      - bash: |-
          npm run package
  - job: Tickets
    steps:
      - script: 'npm run test:tickets'
  - job: Fares
    displayName: Fare rules
    steps:
      - script: npm run test:fares # Ticket type: Alpine passes
`
  assert.equal(grade(text.replaceAll('\n', '\r\n')).passed, true)
})

test('serializing both checks and forcing the package on failure each violate the contract', () => {
  assert.equal(grade(join.replace('job: Tickets', 'job: Tickets\n  dependsOn: Fares')).passed, false)
  assert.equal(grade(join.replace('job: Package', 'job: Package\n  condition: always()')).passed, false)
})

test('malformed, unsupported and unsafe constructs stop before the first run', () => {
  for (const [text, line] of [
    [join.replace('[Fares, Tickets]', '[Fares, Unknown]'), 9],
    [join.replace('job: Fares', 'job: Fares\n  dependsOn: Package'), 3],
    [join.replace('job: Tickets', 'job: Fares'), 5],
    [join.replace('job: Package', 'job: Package\n  pool: server'), 9],
    [join.replace('job: Package', 'job: Package\n  constructor: true'), 9],
    [join.replace('job: Package', 'job: Package\n  __proto__: true'), 9],
    [join.replace('npm run package', 'npm run package && echo side-effect'), 11],
    [join.replace('npm run package', '!!str npm run package'), 11],
    [join.replace('npm run package', '&raw npm run package'), 11],
    [join.replace('job: Package', 'job: Package\n  condition: JavaScript()'), 9],
    [join.replace('job: Package', 'job: Package\n  condition: false\n  condition: true'), 10],
    [join.replace('- script: npm run package', '[]'), undefined],
    [join + '---\njobs: []\n', undefined],
    ['# missing jobs', 1], ['', 1], [undefined, 1], [null, 1],
    [join + '#'.repeat(30_000), 1], ['['.repeat(5_000), undefined]
  ]) {
    const result = assess('join', text)
    assert.equal(result.passed, false)
    assert.deepEqual(result.runs, [])
    assert.ok(result.errors[0]?.message)
    assert.ok(result.errors[0].line >= 1)
    if (line) assert.equal(result.errors[0].line, line, result.errors[0].message)
  }
  assert.equal(assess('toString', join).passed, false)
  assert.equal(grade(join).passed, true)
})
