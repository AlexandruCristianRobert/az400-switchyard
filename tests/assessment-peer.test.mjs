import test from 'node:test'
import assert from 'node:assert/strict'
import { parse } from 'yaml'
import { peer } from '../src/assessment/peer.mjs'
import { items } from '../src/assessment/index.mjs'
import { topics, extra } from '../src/core/questions.mjs'

const byId = Object.fromEntries(peer.map(q => [q.id, q]))
const at = key => byId['peer-' + key]
const pick = key => at(key).choices[at(key).correct].label
const block = (key, n = 0) => parse(at(key).evidence.split('\n\n')[n])

test('the 38 teammate proposals stay separate from the timed forms and ordinary practice', () => {
  const ordinary = [...items, ...extra]
  const ids = new Set(ordinary.map(q => q.id))
  const statements = new Set(ordinary.map(q => q.prompt.toLowerCase()))
  assert.equal(peer.length, 38)
  assert.equal(Object.keys(byId).length, peer.length)
  for (const { id } of topics) {
    const pair = peer.filter(q => q.topic === id)
    assert.deepEqual(pair.map(q => q.id), ['peer-' + id + '-a', 'peer-' + id + '-b'])
    assert.notEqual(pair[0].person, pair[1].person)
    assert.notEqual(pair[0].source.url, pair[1].source.url)
  }
  for (const q of peer) {
    assert.ok(!ids.has(q.id), q.id)
    assert.ok(!statements.has(q.comment.toLowerCase()), q.id)
  }
  for (const field of ['subject', 'comment', 'evidence', 'rule']) {
    assert.equal(new Set(peer.map(q => q[field].toLowerCase())).size, peer.length)
  }
})

test('the proposal verdict and rationale keys are independently balanced', () => {
  assert.equal(peer.filter(q => q.agreed).length, 19)
  assert.deepEqual([0, 1, 2].map(n => peer.filter(q => q.correct === n).length), [13, 13, 12])
  for (const suffix of ['a', 'b']) {
    const subset = peer.filter(q => q.id.endsWith('-' + suffix))
    assert.ok(Math.abs(subset.filter(q => q.agreed).length - 9.5) <= 1.5)
  }
  for (const value of [true, false]) {
    const group = peer.filter(q => q.agreed === value)
    for (const key of [0, 1, 2]) {
      assert.ok(group.filter(q => q.correct === key).length >= 4)
    }
  }
})

test('each proposal has inspectable evidence, three rationales and one technical source', () => {
  const feedback = new Set()
  for (const q of peer) {
    assert.match(q.person, /^\p{L}+$/u, q.id)
    assert.equal(typeof q.agreed, 'boolean', q.id)
    assert.ok(Number.isInteger(q.correct) && q.correct >= 0 && q.correct < 3, q.id)
    assert.equal(q.choices.length, 3, q.id)
    assert.equal(new Set(q.choices.map(o => o.label)).size, 3, q.id)
    assert.ok(q.subject.length <= 52 && q.comment.length <= 210, q.id)
    assert.ok(q.evidence.includes('\n') && q.evidence.length <= 330, q.id)
    assert.ok(q.rule.length >= 30 && q.rule.length <= 190, q.id)
    assert.ok(q.comment.endsWith('.') && q.rule.endsWith('.'), q.id)
    for (const value of [q.subject, q.comment, q.rule, q.source.label, ...q.choices.flatMap(o => [o.label, o.feedback])]) {
      assert.equal(value.trim(), value, q.id)
      assert.ok(value.length > 0, q.id)
      assert.doesNotMatch(value, /;|\x60|https?:\/\/|^(agree|disagree|wrong|correct|yes|no)[,. ]/i, q.id)
    }
    const { protocol, hostname } = new URL(q.source.url)
    assert.equal(protocol, 'https:', q.id)
    assert.ok(['learn.microsoft.com', 'docs.github.com', 'github.com', 'git-scm.com', 'kubernetes.io'].includes(hostname), q.id)
    for (const choice of q.choices) {
      assert.ok(choice.label.length <= 115, q.id)
      assert.ok(choice.feedback.length >= 30 && choice.feedback.length <= 215, q.id)
      feedback.add(choice.feedback)
    }
  }
  assert.equal(feedback.size, 114)
})

test('reviewing the two path filters requires different product rules', () => {
  const owners = at('2.1-a')
  const azure = at('2.1-b')
  assert.match(owners.evidence, /^!\/fares\/examples\//m)
  assert.match(pick('2.1-a'), /negated ownership pattern/)
  assert.match(azure.evidence, /^Path filter\s+!\/docs\/\*$/m)
  assert.match(pick('2.1-b'), /positive match/)
  assert.equal(owners.agreed, false)
  assert.equal(azure.agreed, false)
  assert.match(pick('2.2-a'), /common ancestor B with E/)
  assert.match(pick('2.2-b'), /tracking ref/)
})

test('the trial test minimum and the named latency criterion use the right samples', () => {
  const test = block('3.2-a')
  assert.equal(test.failOnMinTestsNotRun, true)
  const report = at('3.2-a').evidence.split('\n\n')[1]
  const executed = [...report.matchAll(/(?:Passed|Failed|Aborted)\s+(\d+)/g)]
    .reduce((n, row) => n + Number(row[1]), 0)
  assert.equal(at('3.2-a').agreed, executed < Number(test.minimumExpectedTests))
  assert.ok(pick('3.2-a').includes(String(executed)))

  const [criterion] = block('3.2-b').failureCriteria
  const [sampler] = Object.keys(criterion)
  const limit = Number(criterion[sampler].split(' > ')[1])
  const actual = Number(at('3.2-b').evidence.match(new RegExp(sampler + '\\s+(\\d+) ms'))[1])
  assert.equal(at('3.2-b').agreed, actual <= limit)
  assert.ok(pick('3.2-b').includes(sampler) && pick('3.2-b').includes(String(actual)))
})

test('runner and trigger proposals reflect the visible YAML boundaries', () => {
  const [job] = block('3.3-a')
  assert.equal(job.pool, 'server')
  assert.equal(job.steps[0].task, 'ManualValidation@1')
  assert.equal(at('3.3-a').agreed, job.timeoutInMinutes > job.steps[0].timeoutInMinutes)
  const protectedJob = parse(at('3.3-b').evidence.split('\n\n')[0].replace('GitHub Actions\n', ''))
  assert.equal(protectedJob.jobs.publish.environment, 'station-production')
  assert.equal(at('3.3-b').agreed, true)

  const concurrency = block('3.4-a', 1).concurrency
  assert.equal(concurrency.group, '${{ github.ref }}')
  assert.ok(concurrency['cancel-in-progress'])
  assert.equal(at('3.4-a').agreed, false)
  const [pipeline] = block('3.4-b').resources.pipelines
  const milestone = Object.fromEntries([...at('3.4-b').evidence.matchAll(/^(\w+)\s+(Succeeded|Running)$/gm)]
    .map(([, stage, state]) => [stage, state]))
  assert.equal(at('3.4-b').agreed, pipeline.trigger.stages.every(stage => milestone[stage] === 'Succeeded'))
  assert.equal(milestone.Archive, 'Running')
})

test('revision, rollout and target proposals agree with the supplied deployment data', () => {
  const { traffic } = block('3.5-a', 1)
  assert.deepEqual(traffic.find(t => t.latestRevision), { latestRevision: true, weight: 10 })
  assert.equal(at('3.5-a').agreed, false)
  const { spec } = block('3.5-b')
  const { maxSurge, maxUnavailable } = spec.strategy.rollingUpdate
  assert.equal(Math.floor(spec.replicas * parseFloat(maxUnavailable) / 100), 1)
  assert.equal(Math.ceil(spec.replicas * parseFloat(maxSurge) / 100), 2)
  assert.equal(at('3.5-b').agreed, true)
  const release = block('3.6-b')
  assert.equal(release.environment, 'staging')
  assert.ok(!Object.hasOwn(release.steps[0].with, 'slot-name'))
  assert.equal(at('3.6-b').agreed, false)
  assert.match(pick('3.6-b'), /production slot/)
})

test('freeze settings, alert retries and KQL decisions agree with the samples', () => {
  const [npm] = block('4.3-a').updates
  assert.equal(npm['open-pull-requests-limit'], 0)
  assert.equal(at('4.3-a').agreed, true)
  assert.deepEqual(block('4.3-b').with, { 'fail-on-severity': 'high', 'warn-only': true })
  assert.equal(at('4.3-b').agreed, false)
  const attempts = at('5.1-b').evidence.split('\n').filter(line => line.startsWith('Location '))
  assert.equal(attempts.length, 2)
  assert.equal(at('5.1-b').agreed, attempts.some(row => /Fail → Fail → Fail/.test(row)))
  const rates = [...at('5.2-b').evidence.matchAll(/(\d+) successful,\s+(\d+) failed/g)]
    .map(([, successes, failures]) => Number(failures) * 100 / (Number(successes) + Number(failures)))
  assert.deepEqual(rates, [5, 0])
  assert.equal(at('5.2-b').agreed, true)
})
