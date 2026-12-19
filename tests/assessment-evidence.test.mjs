import test from 'node:test'
import assert from 'node:assert/strict'
import { parse } from 'yaml'
import { items } from '../src/assessment/index.mjs'

const byId = Object.fromEntries(items.map(q => [q.id, q]))
const text = id => byId[id].exhibit
const blocks = id => text(id).split('\n\n')
const answer = id => byId[id].correct.map(i => byId[id].options[i].label)
const options = id => byId[id].options.map(o => o.label)
const read = (id, index) => parse(index === undefined ? text(id) : blocks(id)[index])

test('the placement YAML exhibits preserve variable, matrix and resource scope', () => {
  const { variables, steps } = read('p01')
  const changed = steps[0].bash.match(/variable=track\](\w+)/)[1]
  assert.equal(steps[1].bash, 'echo "${{ variables.track }} / $(track)"')
  assert.deepEqual(answer('p01'), [variables.track + ' / ' + changed])

  const { matrix } = read('p04').jobs.verify.strategy
  assert.deepEqual(matrix.include.filter(row => row.preview).map(row => row.suite), ['beta'])
  assert.deepEqual(answer('p04'), [
    'Set strategy.fail-fast to false.',
    'Set job-level continue-on-error to ${{ matrix.preview }}.'
  ])

  const pipeline = read('p05')
  assert.equal(pipeline.trigger, 'none')
  const [{ tags, trigger }] = pipeline.resources.pipelines
  assert.deepEqual(tags, ['Nightly'])
  const matches = options('p05').filter(label =>
    trigger.branches.include.includes('refs/heads/' + label.split(' ')[0]) &&
    trigger.tags.every(tag => label.includes(tag)))
  assert.deepEqual(matches, answer('p05'))

  const hooks = read('p07').strategy.runOnce
  assert.match(hooks.preDeploy.steps[0].bash, /ops\/inspect.*Pipeline.Workspace.*site/)
  assert.ok(hooks.deploy.steps.length)
  assert.deepEqual(read('p09').updates.map(u => u['target-branch']), ['integration'])
  assert.deepEqual(answer('p09'), ['integration, then main'])
})

test('old versions outside the download window are protected when promoted', () => {
  const days = Number(text('a11').match(/downloaded for\s+(\d+) days/)[1])
  const rows = [...text('a11').matchAll(/^(\d+\.\d+\.\d+)\s+(\d+) days ago\s+(\S+)$/gm)]
  assert.equal(rows.length, 5)
  const eligible = rows.filter(([, , age, promotion]) => Number(age) > days && promotion === 'None')
  assert.deepEqual(eligible.map(row => row[1]), answer('a11'))
})

test('a stage output repair names the actual producer and the secure file reference uses its task name', () => {
  const [producer, receiver] = read('a15', 1).stages
  const [job] = producer.jobs
  const [step] = job.steps
  const [, variable] = step.bash.match(/variable=(\w+)\]/)
  const key = [job.job, step.name, variable].join('.')
  assert.equal(receiver.dependsOn, producer.stage)
  assert.ok(!receiver.condition.includes(key))
  assert.doesNotMatch(step.bash, /isOutput=true/)
  assert.match(answer('a15')[0], /isOutput=true/)
  assert.ok(answer('a15')[1].includes("dependencies." + producer.stage + ".outputs['" + key + "']"))

  const { steps } = read('a17', 1)
  assert.equal(steps[2].task, 'DownloadSecureFile@1')
  assert.ok(steps.at(-1).bash.includes('$(' + steps[2].name + '.secureFilePath)'))
})

test('the task-duration diagnosis follows the change in percentile spread', () => {
  const rows = [...text('a18').matchAll(/^(\w+)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)$/gm)]
  assert.equal(rows.length, 4)
  const changes = rows.map(([, task, before, high, after, end]) =>
    ({ task, delta: (end - after) - (high - before) }))
  const [winner, next] = changes.sort((a, b) => b.delta - a.delta)
  assert.ok(winner.delta > next.delta)
  assert.deepEqual(answer('a18'), [winner.task])
  assert.equal(winner.delta, 231)
})

test('the auto-stop key uses seconds and the original workflow fragments preserve the stated faults', () => {
  assert.deepEqual(parse(answer('a22')[0]), { autoStop: { errorPercentage: 85, timeWindow: 3 * 60 } })
  assert.equal(read('a25', 2).on.push.branches[0], 'main')
  assert.equal(read('a26', 1).jobs.package.permissions.packages, 'read')
  const run = read('a27', 1).on.workflow_run
  assert.deepEqual(run, { workflows: ['Publish'], types: ['requested'] })
  assert.match(answer('a27')[0], /completed/)
  assert.match(answer('a27')[1], /conclusion == 'failure'/)
})

test('targeting exclusions override both named and group inclusions', () => {
  const config = JSON.parse(text('a30').slice(text('a30').indexOf('{')).split('\n\n')[0])
  const targets = config.Groups.filter(g => g.RolloutPercentage === 100).map(g => g.Name)
  const users = blocks('a30')[1].split('\n').map(line => line.split(/\s{2,}/))
  const enabled = users.filter(([name, groups]) =>
    !config.Exclusion.Groups.some(g => groups.includes(g)) &&
    (config.Users.includes(name) || targets.some(g => groups.includes(g))))
  assert.deepEqual(answer('a30'), [enabled.map(row => row[0]).join(' and ')])
})

test('both accepted CLI alternatives select identical release weights with the right naming scheme', () => {
  const route = byId.a36
  const targets = [...route.exhibit.matchAll(/(orders--\w+), label (\w+)/g)]
  assert.equal(targets.length, 2)
  const valid = options('a36').filter(label => {
    const [arg, ...entries] = label.split(' ')
    const n = arg === '--revision-weight' ? 1 : 2
    const weights = Object.fromEntries(entries.map(e => e.split('=')))
    return weights[targets[0][n]] === '85' && weights[targets[1][n]] === '15'
  })
  assert.deepEqual(valid, answer('a36'))
})

// These fixtures use single-segment wildcards. Deliberately keep this local to these two examples.
function matches(patterns, value) {
  let allowed = false
  for (const raw of patterns) {
    const pattern = raw.replace(/^!/, '').replaceAll('.', '\\.').replaceAll('*', '[^/]*')
    if (new RegExp('^' + pattern + '$').test(value)) allowed = !raw.startsWith('!')
  }
  return allowed
}

test('GitHub branch and path examples distinguish skipped and re-included files', () => {
  const { branches, paths } = read('a01').on.pull_request
  assert.ok(matches(branches, 'main'))
  assert.ok(!matches(paths, 'README.md'))
  const push = read('a39').on.push
  assert.deepEqual(options('a39').filter(label => {
    const [branch, path] = label.split(' changes ')
    return matches(push.branches, branch) && matches(push.paths, path)
  }), answer('a39'))
})

test('matrix enrichment, override and an added OS yield the two displayed reporting jobs', () => {
  const { os, suite, exclude, include } = read('b02').strategy.matrix
  const original = os.flatMap(system => suite.map(name => ({ os: system, suite: name })))
    .filter(row => !exclude.some(entry => Object.keys(entry).every(k => row[k] === entry[k])))
  const result = original.map(row => ({ ...row }))
  for (const entry of include) {
    const matched = original.map((row, i) => ({ row, i }))
      .filter(({ row }) => Object.keys(row).every(k => !(k in entry) || row[k] === entry[k]))
    if (!matched.length) result.push(entry)
    for (const { i } of matched) Object.assign(result[i], entry)
  }
  assert.equal(result.length, 4)
  const reporting = result.filter(r => r.report).map(r => r.os + ' / ' + r.suite)
  assert.deepEqual(reporting, answer('b02'))
})

test('B handoffs keep the template, repository, credential and dispatch scopes separate', () => {
  const checkout = read('b07', 1).steps[0]
  assert.deepEqual(checkout, { checkout: 'self', path: 's/portal' })
  assert.match(read('b07', 2).steps[0].bash, /s\/tools\/pack\.sh/)
  assert.match(answer('b07')[0], /checkout: tools.*s\/tools/)
  assert.equal(read('b23', 1).env.PACKAGE_TOKEN, '${{ secrets.REGISTRY_READ }}')
  assert.deepEqual(read('b24', 1).on.workflow_dispatch.inputs.publish, { type: 'boolean', default: false })
  assert.deepEqual(answer('b24'), ['if: ${{ inputs.publish }}'])
  assert.deepEqual(read('b25', 1).with, { 'deny-licenses': 'GPL-3.0-only', 'fail-on-severity': 'high' })
  assert.match(answer('b25')[0], /Remove.*deny-licenses/)
  assert.match(answer('b25')[1], /allow-licenses.*MIT, Apache-2.0/)
})

test('the KQL series has an empty interval and excludes the final timestamp', () => {
  const [rows, query] = blocks('b12')
  const times = [...rows.matchAll(/10:(\d+)/g)].map(m => Number(m[1]))
  const [, start, end, size] = query.match(/from datetime\(.*10:(\d+)\)\s+to datetime\(.*10:(\d+)\) step (\d+)m/).map(Number)
  const data = Array((end - start) / size).fill(0)
  for (const n of times.filter(t => t >= start && t < end)) data[Math.floor((n - start) / size)]++
  assert.deepEqual(data, JSON.parse(answer('b12')[0]))
})

test('the pod-based trial rounds down and compares like-for-like latency', () => {
  const replicas = read('b13', 1).spec.replicas
  const task = read('b13', 2)
  assert.equal(task.trafficSplitMethod, 'pod')
  assert.equal(Math.floor(replicas * Number(task.percentage) / 100), 3)
  assert.match(answer('b13')[0], /baseline has three.*5\.3/)
  assert.match(answer('b13')[1], /canary has three.*5\.4/)
  const [, control, trial] = [...text('b14').matchAll(/p95 (\d+) ms/g)].map(m => Number(m[1]))
  const increase = (trial - control) * 100 / control
  assert.ok(increase > 10)
  assert.ok(answer('b14')[0].includes(increase + '%'))
})

test('a percentage retry threshold distinguishes equal failure counts', () => {
  const policy = read('b20', 0)
  assert.equal(policy.rerunType, 'basedOnTestFailurePercentage')
  const results = [...text('b20').matchAll(/Run (\w+)\s+(\d+) failures in (\d+) tests/g)]
  const allowed = results.filter(([, , failed, total]) => 100 * failed / total <= policy.rerunFailedThreshold)
  assert.deepEqual(allowed.map(row => row[1]), ['East'])
  assert.equal(policy.rerunMaxAttempts, '2')
  assert.match(answer('b20')[0], /^East.*twice.*West skips/)
})

test('sprint totals use completion and Front Door weights apply after priority and latency', () => {
  const deliveries = [...text('b29').matchAll(/^[A-D]\s+(\d+)\s+Sprint \d+\s+Sprint (\d+)/gm)]
  const points = deliveries.reduce((sum, [, size, sprint]) => sum + (sprint === '5' ? Number(size) : 0), 0)
  assert.deepEqual(answer('b29'), [points + ' points'])

  const edge = text('b32')
  const origins = [...edge.matchAll(/^(\w+)\s+(\d+)\s+(\d+) ms\s+(\d+)$/gm)]
    .map(([, name, p, l, w]) => ({ name, priority: Number(p), latency: Number(l), weight: Number(w) }))
  const priority = Math.min(...origins.map(o => o.priority))
  const primary = origins.filter(o => o.priority === priority)
  const ceiling = Math.min(...primary.map(o => o.latency)) + Number(edge.match(/sensitivity\s+(\d+)/)[1])
  const eligible = primary.filter(o => o.latency <= ceiling)
  const weight = eligible.reduce((sum, o) => sum + o.weight, 0)
  const share = eligible.find(o => o.name === 'Trial').weight * 100 / weight
  assert.deepEqual(answer('b32'), ['About ' + share + '%'])
})

test('the Classic gates overlap after the hypothetical timeout and the weekly cron crosses midnight', () => {
  const firstPass = text('b39').match(/^(\d\d:\d\d)\s+Pass\s+Pass$/m)[1]
  assert.ok(firstPass > '16:12')
  assert.ok(answer('b39')[0].includes(firstPass))
  assert.match(answer('b39')[1], /16:12.*rejected/)

  const [schedule] = read('b40').schedules
  assert.deepEqual(schedule.branches.include, ['main', 'release/8'])
  const [minute, hour, , , day] = schedule.cron.split(' ').map(Number)
  const local = new Date(Date.UTC(2026, 9, 4 + day, hour + 2, minute))
  assert.deepEqual([local.getUTCDay(), local.getUTCHours(), local.getUTCMinutes()], [1, 0, 30])
})
