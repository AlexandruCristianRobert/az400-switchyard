import test from 'node:test'
import assert from 'node:assert/strict'
import { parse } from 'yaml'
import { inspectJobs as inspectShape } from '../src/designer/shape.mjs'
import { formatYaml, inspectJobs, parseYaml, simulate } from '../src/designer/engine.mjs'

const platforms = ['azure', 'github']
const job = (id, needs = [], always = false) => ({ id, needs, always })
const example = [job('Build'), job('Report', ['Build'], true)]
const sample = Object.fromEntries(platforms.map(key => [key, formatYaml(example, key)]))

function reject(text, platform, pattern, line) {
  const result = parseYaml(text, platform)
  const detail = platform + ' ' + JSON.stringify(result)
  assert.equal(result.ok, false, detail)
  assert.match(result.error, pattern, detail)
  if (line !== undefined) assert.equal(result.line, line, detail)
  else assert.ok(Number.isInteger(result.line) && result.line >= 1, detail)
}
function edit(platform, before, after, pattern, line) {
  assert.ok(sample[platform].includes(before))
  reject(sample[platform].replace(before, () => after), platform, pattern, line)
}
function run(jobs, minutes, slots, fail = null) {
  const result = simulate(jobs, { minutes, slots, fail })
  assert.equal(result.ok, true, result.error)
  assert.deepEqual(result.jobs.map(x => x.id), jobs.map(x => x.id))
  for (const row of result.jobs) assert.ok(row.reason.trim())
  return result
}
const times = result => result.jobs.map(({ id, ready, start, end, status }) => [id, ready, start, end, status])

test('The lightweight shape validator and the full engine use the same job contract', () => {
  assert.equal(inspectShape, inspectJobs)
  const valid = [job('Release_1234567890', ['Compile']), job('Compile')]
  assert.deepEqual(inspectJobs(valid), { ok: true })
  assert.deepEqual(inspectJobs([job('DeployWeb')]), { ok: true })
  for (const jobs of [null, {}, [], [null], ['Build'], Array(2), [job('A'), job('A')], [job('A'), job('a')],
    [job('Blocked', ['Blocked'])], [job('Unknown', ['Other'])], [job('B', ['A', 'A']), job('A')],
    [job('A', ['B']), job('B', ['C']), job('C', ['A'])], [job('Build', 'Test')], [job('Build', [null])],
    [job('A', [], 'true')], [{ id: 'Build', needs: [] }], [{ ...job('Build'), steps: [] }],
    Array.from({ length: 9 }, (_, i) => job('J' + i))]) {
    const result = inspectJobs(jobs)
    assert.equal(result.ok, false)
    assert.ok(result.error.length)
    assert.equal(formatYaml(jobs, 'azure'), '')
    assert.deepEqual(simulate(jobs, {}), result)
  }
  assert.match(inspectJobs([job('Build'), job('Ship', ['build'])]).error, /Build.*exactly/)
  assert.match(inspectJobs([job('A', ['A'])]).error, /itself/)
  assert.match(inspectJobs([job('A', ['B']), job('B', ['A'])]).error, /cycle.*A → B → A/)
})

test('Identifiers are portable plain text and cannot be inherited, injected or used as object internals', () => {
  const bad = ['', ' ', '_Build', '8Build', 'A-B', 'Build!', 'Job\n', 'Release_12345678901', 'Büild', 'B C',
    'true', 'FALSE', 'Null', 'On', 'Off', 'Yes', 'No', 'Deploy', 'DEPLOYMENT',
    '__proto__', 'constructor', 'PROTOTYPE', 'toString', 'hasOwnProperty', 'valueOf', 123, false, null]
  for (const id of bad) assert.equal(inspectJobs([job(id)]).ok, false, String(id))
  const hidden = Object.assign(Object.create({ id: 'Build' }), { needs: [], always: false })
  const accessor = { get id() { throw Error('Must not run') }, needs: [], always: false }
  assert.equal(inspectJobs([hidden]).ok, false)
  assert.equal(inspectJobs([accessor]).ok, false)
  assert.equal(inspectJobs([Object.assign(Object.create(null), job('Build'))]).ok, true)
  for (const key of platforms) {
    for (const name of ['constructor', 'toString', 'prototype', '__proto__', '"null"', 'Bad-Name']) {
      reject(sample[key].replaceAll('Build', name), key, /reserved|ASCII letter/, key === 'azure' ? 5 : 3)
    }
    reject('__proto__: {}\n' + sample[key], key, /Unsupported key/, 1)
  }
})

test('Each generated file contains only a trigger, hosted runner selection, graph and one inert marker per job', () => {
  // Parse only our own formatter output with the generic reader here.
  const azure = parse(sample.azure)
  assert.deepEqual(azure, {
    trigger: 'none', pool: { vmImage: 'ubuntu-latest' },
    jobs: [
      { job: 'Build', steps: [{ script: 'echo Build' }] },
      { job: 'Report', dependsOn: ['Build'], condition: 'always()', steps: [{ script: 'echo Report' }] }
    ]
  })
  const github = parse(sample.github)
  assert.deepEqual(github, {
    on: 'workflow_dispatch',
    jobs: {
      Build: { 'runs-on': 'ubuntu-latest', steps: [{ run: 'echo Build' }] },
      Report: { needs: ['Build'], if: 'always()', 'runs-on': 'ubuntu-latest', steps: [{ run: 'echo Report' }] }
    }
  })
  assert.deepEqual(parseYaml(sample.azure, 'azure'), { ok: true, jobs: example, lines: { Build: 5, Report: 8 } })
  assert.deepEqual(parseYaml(sample.github, 'github'), { ok: true, jobs: example, lines: { Build: 3, Report: 7 } })
  assert.equal(formatYaml(example, 'other'), '')
  reject(sample.azure, 'other', /Choose Azure/, null)
  reject(sample.azure, 'github', /Unsupported key/, 1)
  reject(sample.github, 'azure', /Unsupported key/, 1)
})

test('Cross-provider round trips preserve order, all seven possible links and conditions', () => {
  const ids = Array.from({ length: 8 }, (_, i) => 'Gate_' + i)
  const dense = ids.map((id, i) => job(id, ids.slice(i + 1), i % 2 === 0))
  for (const jobs of [[job('Alone')], example, dense]) {
    for (const key of platforms) {
      const file = formatYaml(jobs, key)
      const parsed = parseYaml(file, key)
      assert.equal(parsed.ok, true, parsed.error)
      assert.deepEqual(parsed.jobs, jobs)
      assert.deepEqual(Object.keys(parsed.lines), jobs.map(x => x.id))
      assert.equal(formatYaml(parsed.jobs, key), file)
      const other = key === 'azure' ? 'github' : 'azure'
      assert.deepEqual(parseYaml(formatYaml(parsed.jobs, other), other).jobs, jobs)
    }
  }
})

test('Normalizes scalar and block links, quoted keys, comments, folded markers and Windows line endings', () => {
  const azure = [
    '\uFEFF# A forward reference', 'pool: { vmImage: "ubuntu-latest" }', 'trigger: none', 'jobs:',
    '  - job: "Report"', '    condition: "always()"', '    dependsOn: Build', '    steps:',
    '      - script: |', '          echo Report', '  - job: Build', '    dependsOn: []',
    "    steps: [{script: 'echo Build'}]"
  ].join('\r\n')
  const jobs = [example[1], example[0]]
  assert.deepEqual(parseYaml(azure, 'azure'), { ok: true, jobs, lines: { Report: 5, Build: 11 } })
  const github = [
    "'on':", '  workflow_dispatch:', 'jobs:', '  Report:', '    needs:', '      - Build',
    '    steps: [{run: echo Report}]', '    if: ${{ always() }}', '    runs-on: ubuntu-latest',
    '  "Build":', '    runs-on: ubuntu-latest', "    steps: [{run: 'echo Build'}]"
  ].join('\n')
  assert.deepEqual(parseYaml(github, 'github'), { ok: true, jobs, lines: { Report: 4, Build: 10 } })
  for (const on of ['[workflow_dispatch]', '{workflow_dispatch: {}}']) {
    const file = sample.github.replace('workflow_dispatch', on).replace('[Build]', 'Build')
    assert.deepEqual(parseYaml(file, 'github').jobs, example)
  }
})

test('A dependency typo, repeat, self-link or cycle points to the exact affected edge', () => {
  for (const key of platforms) {
    const azure = key === 'azure'
    const line = azure ? 9 : 8
    const pad = azure ? '    ' : '      '
    edit(key, '[Build]', 'build', /unknown dependency.*Build/, line)
    edit(key, '[Build]', '[Report]', /itself/, line)
    edit(key, '[Build]', 'Build, Other', /brackets/, line)
    edit(key, '[Build]', '{Build: true}', /list of IDs/, line)
    edit(key, '[Build]', '\n' + pad + '- Build\n' + pad + '- Build', /twice/, line + 2)
    edit(key, '[Build]', '\n' + pad + '- Build\n' + pad + '- Ghost', /unknown dependency.*Ghost/, line + 2)
    edit(key, '[Build]', '\n' + pad + '- {}', /list of IDs/, line + 1)
    edit(key, 'Report', 'build', /Duplicate job ID/, azure ? 8 : 7)
    const graph = [job('A'), job('B', ['A']), job('C', ['B'])]
    const file = formatYaml(graph, key).replace(azure ? '- job: A' : '  A:',
      azure ? '- job: A\n  dependsOn: C' : '  A:\n    needs: C')
    const closing = file.split('\n').findIndex(line => line.includes('[A]')) + 1
    reject(file, key, /cycle.*A → B → C → A/, closing)
  }
})

test('Provider-specific shape checks reject edits that would silently disappear during a switch', () => {
  edit('azure', 'trigger: none', 'trigger: [main]', /trigger.*none/, 1)
  edit('azure', 'vmImage: ubuntu-latest', 'name: Private', /vmImage/, 3)
  edit('azure', 'vmImage: ubuntu-latest', 'vmImage: windows-latest', /ubuntu-latest/, 3)
  edit('azure', '- job: Report', '- condition: always()\n  job: Report', /twice/, 11)
  edit('azure', '- job: Build', '- dependsOn: []\n  job: Build', /first property/, 5)
  edit('azure', 'dependsOn', 'needs', /dependsOn/, 9)
  edit('azure', 'dependsOn: [Build]', 'timeoutInMinutes: 5', /deadline.*duration/, 9)
  edit('azure', 'condition', 'if', /condition/, 10)
  edit('azure', 'always()', '${{ always() }}', /default success/, 10)
  edit('azure', 'script: echo Build', 'run: echo Build', /script/, 7)
  edit('github', 'workflow_dispatch', 'push', /workflow_dispatch/, 1)
  edit('github', 'workflow_dispatch', '[workflow_dispatch, push]', /workflow_dispatch/, 1)
  edit('github', 'workflow_dispatch', '\n  workflow_dispatch:\n    inputs: {}', /event inputs/, 3)
  edit('github', 'runs-on: ubuntu-latest', 'runs-on: self-hosted', /ubuntu-latest/, 4)
  edit('github', 'needs', 'dependsOn', /needs/, 8)
  edit('github', 'needs: [Build]', 'minutes: 5', /duration.*simulator/, 8)
  edit('github', 'if:', 'condition:', /if/, 9)
  edit('github', 'run: echo Build', 'uses: ./.github/actions/local', /run/, 6)
  edit('github', '    steps:', '    name: Display title\n    steps:', /Unsupported key/, 5)
  reject('trigger: none\npool: {vmImage: ubuntu-latest}\njobs: {}', 'azure', /list/, 3)
  reject('on: workflow_dispatch\njobs: []', 'github', /mapping/, 2)
  const names = Array.from({ length: 9 }, (_, i) => 'J' + i)
  reject('trigger: none\npool: {vmImage: ubuntu-latest}\njobs:\n' + names.map(id => '- job: ' + id).join('\n'),
    'azure', /8 jobs/, 12)
  reject('on: workflow_dispatch\njobs:\n' + names.map(id => '  ' + id + ': {}').join('\n'),
    'github', /8 jobs/, 11)
})

test('Commands and arbitrary conditions are never interpreted or included in the visual model', () => {
  for (const key of platforms) {
    const marker = key === 'azure' ? 7 : 6
    const condition = key === 'azure' ? 10 : 9
    for (const command of ['echo Other', 'echo build', 'echo Build && false', 'echo $VALUE',
      '"echo Build\\necho Other"', 'echo ${{ inputs.name }}', 'false', '[echo, Build]']) {
      edit(key, 'echo Build', command, /echo Build/, marker)
    }
    for (const expr of ['true', 'false', 'failed()', 'always() || false', 'success()', 'succeeded()']) {
      edit(key, 'always()', expr, /default success.*always/, condition)
    }
    const extra = key === 'azure' ? '  - script: echo Build' : '    - run: echo Build'
    edit(key, 'echo Build', 'echo Build\n' + extra, /exactly one/, marker + 1)
  }
})

test('The reader rejects malformed and oversized input, aliases, tags and repeated keys with bounded feedback', () => {
  reject(null, 'github', /Enter a pipeline/, 1)
  reject(' ', 'azure', /Enter a pipeline/, 1)
  reject('x'.repeat(16001), 'azure', /16,000/, 1)
  reject('#\n'.repeat(240), 'github', /240 lines/, 1)
  reject('#\n' + 'x'.repeat(1201), 'github', /1,200/, 2)
  reject('on: workflow_dispatch\njobs:\n\tA: {}', 'github', /spaces/, 3)
  reject('%YAML 1.2\n---\n' + sample.azure, 'azure', /directives/, 1)
  reject(sample.github + '\n---\n' + sample.github, 'github', /one YAML document/)
  reject('jobs: ' + '['.repeat(18) + 'A' + ']'.repeat(18), 'azure', /complex|nesting|Simplify/, 1)
  reject('jobs: [' + Array(560).fill('X').join(',') + ']', 'azure', /size|nodes/, 1)
  edit('github', 'on: workflow_dispatch', 'on: workflow_dispatch\non: push', /twice/, 2)
  for (const value of ['*alias', '&name Build', '!!str Build', '!custom Build']) {
    edit('azure', '[Build]', value, /tag|anchor|alias/i, 9)
  }
  reject('on: workflow_dispatch\njobs: [', 'github', /./)
})

test('Durations must belong to this model, and the slot count and failure must be valid', () => {
  const valid = { minutes: { Build: 4, Report: 2 }, slots: 2, fail: null }
  for (const slots of [0, -1, 5, 1.5, '2', null, NaN, Infinity]) {
    const result = simulate(example, { ...valid, slots })
    assert.equal(result.ok, false)
    assert.match(result.error, /slot count/)
  }
  for (const time of [0, -1, 21, 1.1, '1', null, undefined, NaN, Infinity]) {
    const result = simulate(example, { ...valid, minutes: { Build: time, Report: 2 } })
    assert.equal(result.ok, false)
    assert.match(result.error, /Build/)
  }
  for (const fail of ['build', 'Ghost', '', false, undefined, ['Build']]) {
    assert.equal(simulate(example, { ...valid, fail }).ok, false)
  }
  const inherited = Object.create({ Build: 4, Report: 2 })
  const accessor = { get Build() { throw Error('Must not run') }, Report: 2 }
  for (const minutes of [null, [], {}, { Build: 4 }, { ...valid.minutes, Extra: 1 }, inherited, accessor,
    JSON.parse('{"Build":4,"Report":2,"__proto__":1}')]) {
    assert.equal(simulate(example, { ...valid, minutes }).ok, false)
  }
  assert.equal(simulate(example, null).ok, false)
  assert.equal(simulate(example, { ...valid, minutes: Object.assign(Object.create(null), valid.minutes) }).ok, true)
})

test('Parallel tests shorten elapsed time while preserving total work. A queued job keeps its original ready time', () => {
  const jobs = [job('Build'), job('Unit', ['Build']), job('Lint', ['Build']), job('Ship', ['Unit', 'Lint'])]
  const minutes = { Build: 3, Unit: 4, Lint: 6, Ship: 2 }
  const parallel = run(jobs, minutes, 2)
  assert.deepEqual(times(parallel), [
    ['Build', 0, 0, 3, 'succeeded'], ['Unit', 3, 3, 7, 'succeeded'],
    ['Lint', 3, 3, 9, 'succeeded'], ['Ship', 9, 9, 11, 'succeeded']
  ])
  assert.equal(parallel.total, 11)
  assert.equal(parallel.usage, 15)
  const serial = run(jobs, minutes, 1)
  assert.deepEqual(times(serial), [
    ['Build', 0, 0, 3, 'succeeded'], ['Unit', 3, 3, 7, 'succeeded'],
    ['Lint', 3, 7, 13, 'succeeded'], ['Ship', 13, 13, 15, 'succeeded']
  ])
  assert.match(serial.jobs[2].reason, /4 min.*slot/)
  assert.equal(serial.total, 15)
  assert.equal(serial.usage, parallel.usage)
  assert.deepEqual(run(jobs, minutes, 4), parallel)
})

test('A missing required check can leave healthy timing unchanged but let a bad package through', () => {
  const cases = [job('Build'), job('Unit', ['Build']), job('Scan', ['Build'])]
  const pipeline = needs => [...cases, job('Package', needs), job('Summary', ['Package'], true)]
  const original = pipeline(['Unit', 'Scan'])
  const broken = pipeline(['Unit'])
  const minutes = { Build: 3, Unit: 5, Scan: 4, Package: 2, Summary: 1 }
  assert.deepEqual(times(run(original, minutes, 2)), times(run(broken, minutes, 2)))
  const held = run(original, minutes, 2, 'Scan')
  const passed = run(broken, minutes, 2, 'Scan')
  assert.deepEqual([held.jobs[3].status, held.total], ['skipped', 9])
  assert.deepEqual([passed.jobs[3].status, passed.total], ['succeeded', 11])
})

test('A queued root runs before a newly ready job that appears earlier in the file', () => {
  const jobs = [job('Next', ['Start']), job('Start'), job('Waiting')]
  const result = run(jobs, { Next: 2, Start: 5, Waiting: 4 }, 1)
  assert.deepEqual(times(result), [
    ['Next', 5, 9, 11, 'succeeded'], ['Start', 0, 0, 5, 'succeeded'], ['Waiting', 0, 5, 9, 'succeeded']
  ])
})

test('Failure propagates past successful cleanup. Independent work continues, and a skipped join waits for both inputs', () => {
  const jobs = [
    job('Report', ['Gate'], true), job('Ship', ['Gate']), job('Gate', ['Test', 'Lint']),
    job('Test'), job('Lint'), job('Archive', ['Report'])
  ]
  const minutes = { Test: 3, Lint: 9, Gate: 4, Report: 2, Ship: 3, Archive: 1 }
  const result = run(jobs, minutes, 2, 'Test')
  assert.deepEqual(times(result), [
    ['Report', 9, 9, 11, 'succeeded'], ['Ship', 9, 9, 9, 'skipped'], ['Gate', 9, 9, 9, 'skipped'],
    ['Test', 0, 0, 3, 'failed'], ['Lint', 0, 0, 9, 'succeeded'], ['Archive', 11, 11, 11, 'skipped']
  ])
  assert.match(result.jobs[0].reason, /always\(\).*Test/)
  assert.match(result.jobs[1].reason, /Gate.*skipped.*Test/)
  assert.match(result.jobs[5].reason, /Test.*indirect/)
  assert.equal(result.total, 11)
  assert.equal(result.usage, 14)
  const later = run(jobs, minutes, 2, 'Report')
  assert.deepEqual(later.jobs.map(j => j.status), ['failed', 'succeeded', 'succeeded', 'succeeded', 'succeeded', 'skipped'])
})

test('All zero-time skips resolve before breaking a tie between two cleanup jobs', () => {
  const jobs = [
    job('Cleanup', ['SkipB'], true), job('Audit', ['Build'], true), job('SkipB', ['SkipA']),
    job('SkipA', ['Build']), job('Build')
  ]
  const result = run(jobs, { Cleanup: 4, Audit: 2, SkipB: 8, SkipA: 7, Build: 3 }, 1, 'Build')
  assert.deepEqual(times(result), [
    ['Cleanup', 3, 3, 7, 'succeeded'], ['Audit', 3, 7, 9, 'succeeded'],
    ['SkipB', 3, 3, 3, 'skipped'], ['SkipA', 3, 3, 3, 'skipped'], ['Build', 0, 0, 3, 'failed']
  ])
  assert.equal(result.usage, 9)
  assert.equal(result.total, 9)
})

test('The largest run and repeated simulations preserve the original frozen model and duration settings', () => {
  const jobs = Object.freeze(Array.from({ length: 8 }, (_, i) => Object.freeze(job('J' + i, Object.freeze([])))))
  const minutes = Object.freeze(Object.fromEntries(jobs.map(x => [x.id, 20])))
  const yaml = formatYaml(jobs, 'github')
  const baseline = run(jobs, minutes, 4)
  assert.equal(baseline.usage, 160)
  assert.equal(baseline.total, 40)
  assert.equal(run(jobs, minutes, 1, 'J3').total, 160)
  assert.deepEqual(run(jobs, minutes, 4), baseline)
  assert.equal(formatYaml(jobs, 'github'), yaml)
})

// Independent checks on many small graphs. Verify the observable dispatches
// at each completion time rather than repeating the scheduler's algorithm.
test('384 seeded runs conserve work and dispatch the oldest ready jobs up to the available capacity', () => {
  let state = 400
  const pick = count => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return Math.floor(state * count / 2 ** 32)
  }
  for (let trial = 0; trial < 96; trial++) {
    const ids = Array.from({ length: 1 + trial % 8 }, (_, i) => 'J' + i)
    const jobs = ids.map((id, i) => job(id, ids.slice(0, i).filter(() => pick(3) === 0), pick(4) === 0))
    const minutes = Object.fromEntries(ids.map(id => [id, 1 + pick(20)]))
    const fail = ids[pick(ids.length + 1)] ?? null
    const affected = new Set([fail])
    for (const j of jobs) if (j.needs.some(id => affected.has(id))) affected.add(j.id)
    for (let i = jobs.length - 1; i > 0; i--) {
      const n = pick(i + 1)
      const temp = jobs[i]
      jobs[i] = jobs[n]
      jobs[n] = temp
    }
    for (let slots = 1; slots <= 4; slots++) {
      const result = run(jobs, minutes, slots, fail)
      const rows = result.jobs
      const end = Object.fromEntries(rows.map(row => [row.id, row.end]))
      assert.equal(result.total, Math.max(...Object.values(end)))
      assert.equal(result.usage, rows.reduce((sum, row) => sum + row.end - row.start, 0))
      for (const [i, row] of rows.entries()) {
        const { id, needs, always } = jobs[i]
        const skipped = id !== fail && affected.has(id) && !always
        assert.equal(row.status, id === fail ? 'failed' : skipped ? 'skipped' : 'succeeded')
        assert.equal(row.ready, Math.max(0, ...needs.map(key => end[key])))
        assert.ok(row.start >= row.ready)
        assert.equal(row.end - row.start, skipped ? 0 : minutes[id])
        if (skipped) assert.equal(row.start, row.ready)
      }
      for (const t of new Set([0, ...Object.values(end)])) {
        const busy = rows.filter(j => j.start < t && j.end > t).length
        assert.ok(busy <= slots)
        const waiting = rows.filter(j => j.status !== 'skipped' && j.ready <= t && j.start >= t)
          .sort((a, b) => a.ready - b.ready)
        assert.deepEqual(waiting.filter(j => j.start === t), waiting.slice(0, slots - busy))
      }
    }
  }
})
