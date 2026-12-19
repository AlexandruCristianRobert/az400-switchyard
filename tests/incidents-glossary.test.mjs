import test from 'node:test'
import assert from 'node:assert/strict'
import { incidents } from '../src/incidents/index.mjs'
import { glossary } from '../src/incidents/glossary.mjs'

const topics = new Set(incidents.map(item => item.id))
const hosts = new Set([
  'learn.microsoft.com', 'docs.github.com', 'github.com', 'git-scm.com',
  'dora.dev', 'kubernetes.io', 'semver.org', 'martinfowler.com',
])

function plain(value, detail) {
  assert.equal(typeof value, 'string', detail)
  assert.ok(value.trim().length > 0, detail)
  assert.equal(value, value.trim(), detail)
  assert.doesNotMatch(value, /[\r\n\t;\uFFFD]|```|\b(?:TBD|FIXME|TODO)\b/, detail)
}

function normalize(term) {
  return term.normalize('NFKC').trim().toLowerCase()
}

const names = new Map()
for (const item of glossary) {
  for (const token of [item.term, ...item.aliases]) {
    const key = normalize(token)
    if (!names.has(key)) names.set(key, [])
    names.get(key).push(item)
  }
}

function lookup(token) {
  const hits = names.get(normalize(token))
  assert.equal(hits?.length, 1, token)
  return hits[0]
}

test('the glossary spans all 19 incident topics with extra depth on pipelines', () => {
  assert.ok(glossary.length >= 65 && glossary.length <= 100)
  assert.equal(topics.size, 19)
  assert.deepEqual(new Set(glossary.map(item => item.topic)), topics)
  assert.ok(glossary.filter(item => item.topic.startsWith('3.')).length >= glossary.length / 2)
  assert.ok(glossary.filter(item => item.topic === '3.4').length >= 12)
  assert.ok(glossary.filter(item => ['3.5', '3.6'].includes(item.topic)).length >= 12)
})

test('term names, aliases, examples and explanations are unambiguous', () => {
  for (const [token, entries] of names) {
    assert.equal(entries.length, 1, token + ' matches ' + entries.map(item => item.term).join(', '))
  }
  for (const field of ['term', 'definition', 'example', 'contrast']) {
    assert.equal(new Set(glossary.map(item => item[field])).size, glossary.length, field)
  }
})

for (const topic of topics) {
  test(topic + ' glossary definitions have a short example, distinction and reference', () => {
    const terms = glossary.filter(item => item.topic === topic)
    assert.ok(terms.length >= 2)
    for (const item of terms) {
      const { term, aliases, definition, example, contrast, source } = item
      plain(term, 'term')
      assert.ok(Array.isArray(aliases) && aliases.length, term)
      for (const token of [term, ...aliases]) {
        plain(token, term)
        assert.equal(lookup(token), item)
      }
      for (const field of [definition, example, contrast]) {
        plain(field, term)
        assert.ok(field.length >= 25 && field.length <= 175, term)
      }
      assert.match(contrast, /[.!?]$/, term)
      assert.doesNotMatch(contrast, /[.!?]\s/, term)
      plain(source.label, term)
      const url = new URL(source.url)
      assert.equal(url.protocol, 'https:', term)
      assert.ok(hosts.has(url.hostname), term)
      assert.ok(url.pathname.length > 1 || url.hostname === 'semver.org', term)
      assert.doesNotMatch(source.url, /[?&]utm_|\/search\?|turn\d+(?:view|search)\d+/)
    }
  })
}

test('abbreviations and punctuation route to the intended concepts', () => {
  const expected = [
    ['WIP', 'Work in progress limit'], ['CFR', 'Change failure rate'],
    ['MTTR', 'Mean time to recover'], ['WIQL', 'Work Item Query Language'],
    ['PR', 'Pull request'], ['merge_group', 'Merge queue'], ['LFS', 'Git Large File Storage'],
    ['SemVer', 'Semantic versioning'], ['CI', 'Continuous integration'], ['CD', 'Continuous delivery'],
    ['${{ }}', 'Template expression'], ['$[ ]', 'Runtime expression'], ['$(variable)', 'Macro syntax'],
    ['isOutput=true', 'Output variable'], ['RollingUpdate', 'Rolling update'],
    ['Recreate', 'Recreate strategy'], ['K8s Deployment', 'Kubernetes Deployment'],
    ['IaC', 'Infrastructure as code'], ['Cache@2', 'Pipeline cache'], ['RBAC', 'Role-based access control'],
    ['OIDC', 'Workload identity federation'], ['github.token', 'GITHUB_TOKEN'],
    ['KQL', 'Kusto Query Language'], ['p95', '95th percentile'],
  ]
  for (const [token, term] of expected) assert.equal(lookup(' ' + token.toUpperCase() + ' ').term, term)
})

test('pipeline examples distinguish evaluation timing, status and resource controls', () => {
  assert.match(lookup('Template expression').example, /^\$\{\{ parameters\./)
  assert.match(lookup('Runtime expression').example, /\$\[ dependencies\.Validate\.outputs\['verdict\.allow'\] \]/)
  assert.ok(lookup('Macro syntax').example.includes('$(Build.BuildId)'))
  assert.match(lookup('succeeded()').contrast, /SucceededWithIssues/)
  assert.match(lookup('succeededOrFailed()').contrast, /always\(\).*cancellation/)
  assert.match(lookup('Approval check').contrast, /outside the YAML/)
  assert.match(lookup('dependsOn').example, /\[Pack, Validate\]/)
})

test('the two rolling update percentage examples use opposite rounding', () => {
  const surge = lookup('maxSurge').example.match(/\d+/g).map(Number)
  const unavailable = lookup('maxUnavailable').example.match(/\d+/g).map(Number)
  assert.deepEqual(surge.slice(0, 2), unavailable.slice(0, 2))
  assert.equal(Math.ceil(surge[0] * surge[1] / 100), surge[2])
  assert.equal(Math.floor(unavailable[0] * unavailable[1] / 100), unavailable[2])
  assert.equal(unavailable[0] - unavailable[2], unavailable[3])
  assert.match(lookup('maxUnavailable').contrast, /zero.*invalid/)
  assert.match(lookup('Readiness probe').contrast, /liveness.*restart/)
})

test('the examples agree with their operational measurements', () => {
  const times = lookup('MTTR').example.match(/\d+/g).map(Number)
  assert.equal((times[0] + times[1]) / 2, times[2])
  const coverage = lookup('diff coverage').example.match(/\d+/g).map(Number)
  assert.equal(100 * coverage[0] / coverage[1], coverage[2])
  assert.ok(coverage[2] < coverage[3])
  const trial = lookup('canary').example.replaceAll(',', '').match(/\d+/g).map(Number)
  assert.equal(100 * trial[1] / trial[0], trial[2])
  assert.match(lookup('p95').example, /percentile\(DurationMs, 95\) by Name/)
})
