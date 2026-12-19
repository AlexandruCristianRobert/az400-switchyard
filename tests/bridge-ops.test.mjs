import test from 'node:test'
import assert from 'node:assert/strict'
import { bridgeOps } from '../src/assessment/bridge-ops.mjs'
import { objectives } from '../src/assessment/objectives.mjs'
import { peer } from '../src/assessment/peer.mjs'
import { questions } from '../src/core/questions.mjs'

const byId = Object.fromEntries(bridgeOps.map(row => [row.id, row]))
const answer = (id, index) => {
  const f = byId[id].fields[index]
  return f.options[f.correct]
}
const distinct = list => new Set(list).size === list.length

test('Every domain 4 and 5 baseline gap has one independent worked lesson', () => {
  const gaps = objectives.filter(o => /^[45]\./.test(o.topic) && o.gap !== null)
  assert.equal(bridgeOps.length, 21)
  assert.deepEqual(Object.keys(byId).sort(), gaps.map(x => x.id).sort())
  const existing = new Set([...Object.values(questions).map(q => q.prompt), ...peer.map(p => p.comment)])
  for (const key of ['title', 'example', 'task', 'exhibit', 'rule']) {
    assert.ok(distinct(bridgeOps.map(row => row[key])), key)
  }
  for (const row of bridgeOps) {
    const { id, title, example, task, exhibit, rule, source } = row
    assert.ok(title.length > 10 && title.length <= 60, id)
    assert.ok(example.length >= 110 && example.length <= 350, id)
    assert.ok(task.length >= 60 && task.length <= 220, id)
    assert.ok(!example.includes(task) && !existing.has(task) && !existing.has(example), id)
    assert.ok(rule.endsWith('.') && rule.length <= 160, id)
    const lines = exhibit.split('\n')
    assert.ok(lines.length >= 2 && lines.length <= 12, id)
    assert.ok(lines.every(line => line.length <= 75), id)
    const page = new URL(source.url)
    assert.equal(page.protocol, 'https:')
    assert.ok(['learn.microsoft.com', 'docs.github.com'].includes(page.hostname), id)
    assert.ok(source.label.length >= 10 && page.pathname.split('/').length > 4, id)
  }
})

test('All 42 decisions give a diagnostic for each option without repeating the answer in the example', () => {
  const feedback = new Set()
  const patterns = new Map()
  const positions = [[0, 0, 0], [0, 0, 0]]
  for (const { id, fields, example } of bridgeOps) {
    assert.equal(fields.length, 2, id)
    assert.notEqual(fields[0].label, fields[1].label)
    const pattern = fields.map(f => f.correct).join('')
    patterns.set(pattern, (patterns.get(pattern) ?? 0) + 1)
    for (const [index, field] of fields.entries()) {
      assert.ok(field.label.endsWith('?'), id)
      assert.equal(field.options.length, 3, id)
      assert.equal(field.feedback.length, 3, id)
      assert.ok(distinct(field.options), id)
      assert.ok([0, 1, 2].includes(field.correct), id)
      positions[index][field.correct]++
      const chosen = field.options[field.correct]
      if (chosen.length >= 10) assert.ok(!example.toLowerCase().includes(chosen.toLowerCase()), id)
      for (let i = 0; i < 3; i++) {
        const option = field.options[i]
        const note = field.feedback[i]
        assert.ok(option.trim().length && option.length <= 82, id)
        assert.ok(note.length >= 35 && note.length <= 160, id)
        assert.ok(!feedback.has(note), id)
        feedback.add(note)
      }
    }
  }
  assert.equal(feedback.size, 126)
  assert.deepEqual(positions, [[7, 7, 7], [7, 7, 7]])
  assert.equal(patterns.size, 9)
  assert.ok([...patterns.values()].every(count => count === 2 || count === 3))
})

test('The identity choices distinguish lifecycle, token scope, rotation and the trust boundary', () => {
  assert.match(answer('4.1-01', 0), /service principal/)
  assert.match(answer('4.1-01', 1), /user-assigned/)
  assert.match(answer('4.1-03', 0), /fares only .* Contents read .* 3 days/)
  assert.match(answer('4.1-03', 1), /approve/)
  assert.match(answer('4.1-05', 0), /Build read$/)
  assert.match(answer('4.1-05', 1), /second token.*verify.*revoke/)
  assert.match(answer('4.1-07', 0), /^Contributors$/)
  assert.equal(answer('4.1-07', 1), 'Deny')
  assert.match(answer('4.1-09', 0), /^Rail\\Kiosks including subareas$/)
  assert.match(answer('4.1-09', 1), /Winter.*W2 and W3/)
  assert.match(answer('4.2-01', 0), /Crypto Officer/)
  assert.equal(answer('4.2-01', 1), '/keys/tickets')
  assert.match(answer('4.2-03', 0), /issuer and subject/)
  assert.match(answer('4.2-03', 1), /Key Vault Secrets User/)
})

test('The scanning exercises distinguish onboarding, enablement, deployment evidence and build tracing', () => {
  assert.match(answer('4.3-02', 0), /Basic.*South Rail/)
  assert.match(answer('4.3-02', 1), /Existing organizations.*Inventory/)
  assert.equal(answer('4.3-04', 0), 'Code Security for station-signs')
  assert.match(answer('4.3-04', 1), /Build validation/)
  assert.match(answer('4.3-05', 0), /agentless scanning/)
  const [, digest] = byId['4.3-05'].exhibit.match(/digest ending (\w+)/)
  assert.ok(answer('4.3-05', 1).includes(digest))
  assert.match(answer('4.3-05', 1), /running production/)
  const snippet = byId['4.3-07'].exhibit
  assert.ok(snippet.includes('run: make') && snippet.indexOf('run: make') < snippet.indexOf('codeql-action/init'))
  assert.equal(answer('4.3-07', 0), 'jobs.inspect.container.image')
  assert.deepEqual(answer('4.3-07', 1).split(' → '), ['CodeQL init', 'make', 'CodeQL analyze'])
})

test('Grouped log alert values, VM collection and cluster queries match the exhibits', () => {
  const values = [...byId['5.1-01'].exhibit.matchAll(/^Station\w+\s+(\d+)$/gm)].map(x => Number(x[1]))
  const limit = Number(answer('5.1-01', 0).match(/Total of Failures ≥ (\d+)/)[1])
  assert.ok(values.length < limit && Math.max(...values) < limit)
  assert.ok(values.reduce((a, b) => a + b, 0) >= limit)
  assert.match(answer('5.1-01', 1), /action group.*Logic App/)
  const rule = answer('5.1-03', 0)
  assert.ok(byId['5.1-03'].exhibit.includes(rule + '  → RailOps'))
  assert.equal(answer('5.1-03', 1), 'InsightsMetrics')
  assert.match(answer('5.1-04', 0), /RailLogs.*ContainerLogV2/)
  assert.match(answer('5.1-04', 1), /PodNamespace == "schedules".*LogSource == "stderr"/)
  assert.match(answer('5.1-06', 0), /topology/)
  const [, port] = byId['5.1-06'].exhibit.match(/TCP listener on (\d+)/)
  assert.equal(answer('5.1-06', 1), 'booking-02 → broker.internal, TCP ' + port)
})

test('Project filters and raw runner minutes can be derived from the examples', () => {
  const records = byId['5.1-07'].exhibit.split('\n').slice(1).map(s => s.split(/\s+/))
  const issues = records.filter(([, type, state]) => type === 'Issue' && state === 'Open')
  assert.deepEqual(issues.map(x => x[0]), ['16', '19', '20'])
  assert.deepEqual(issues.map(x => x.slice(3)), [['Ticketing', 'Ready'], ['Stations', 'Ready'], ['Ticketing', 'Review']])
  assert.equal(answer('5.1-07', 0), 'is:issue is:open')
  assert.equal(answer('5.1-07', 1), 'X-axis Owner · group by Status')
  const runs = [...byId['5.1-08'].exhibit.matchAll(/(\d+) runs × (\d+) minutes/g)]
  const raw = runs.reduce((sum, [, count, minutes]) => sum + Number(count) * Number(minutes), 0)
  assert.equal(raw, Number.parseInt(answer('5.1-08', 1)))
  assert.match(answer('5.1-08', 0), /queue time/)
  assert.match(answer('5.1-08', 1), /raw minutes/)
})

test('Personal notifications, workflow conditions and team event subscriptions stay distinct', () => {
  assert.match(answer('5.1-09', 0), /email.*failed workflows only/)
  assert.match(answer('5.1-09', 1), /failure\(\) && !cancelled\(\)/)
  assert.match(answer('5.1-10', 0), /Completed.*project Rail.*definition Signs/)
  assert.match(answer('5.1-10', 1), /Custom email address/)
})

test('VM capacity ratios and application usage counts agree with the source rows', () => {
  const vm = byId['5.2-01'].exhibit.replaceAll(',', '')
  const [, current, limit] = vm.match(/operations\/s\s+\d+\s+(\d+)\s+(\d+)/)
  const [, sent, capacity] = vm.match(/Network sent MB\/s\s+\d+\s+(\d+)\s+(\d+)/)
  assert.equal(Number(current) / Number(limit), 0.99)
  assert.match(answer('5.2-01', 0), /disk operation/)
  assert.ok(answer('5.2-01', 1).includes((Number(capacity) - Number(sent)) + ' MB/s'))
  const app = byId['5.2-02'].exhibit
  const events = [...app.matchAll(/^\d+\s+(U\d+)\s+(S\d+)$/gm)]
  const users = new Set(events.map(x => x[1])).size
  const sessions = new Set(events.map(x => x[2])).size
  assert.equal(answer('5.2-02', 0), [users + ' users', sessions + ' sessions', events.length + ' events'].join(' · '))
  const [, earlier, total, p95, latest] = app.match(/(\d+) user IDs, (\d+) events, API p95 (\d+) ms\nCurrent window\s+API p95 (\d+) ms/)
  assert.equal(users, Number(earlier))
  assert.equal(events.length / Number(total), 1.5)
  assert.ok(Number(latest) > Number(p95))
  assert.match(answer('5.2-02', 1), /50%.*flat.*rose/)
})
