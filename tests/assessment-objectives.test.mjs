import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { objectives } from '../src/assessment/objectives.mjs'
import { peer } from '../src/assessment/peer.mjs'
import { glossary } from '../src/incidents/glossary.mjs'
import { incidents, challenges } from '../src/core/catalog.mjs'
import { topics, lessonBy, extra, questions } from '../src/core/questions.mjs'

const ids = list => new Set(list.map(item => item.id))
const available = {
  guide: new Set(Object.keys(lessonBy)),
  incident: ids(incidents),
  lab: ids(challenges),
  peer: ids(peer),
  question: ids(extra.filter(q => !q.caseId && !q.form)),
  term: new Set(glossary.map(item => item.term))
}
const hosts = new Set([
  'learn.microsoft.com', 'docs.github.com', 'github.com', 'git-scm.com',
  'dora.dev', 'calver.org', 'semver.org', 'kubernetes.io'
])

test('Task IDs are stable and each topic has distinct learner decisions', () => {
  assert.deepEqual(new Set(objectives.map(o => o.topic)), ids(topics))
  assert.equal(ids(objectives).size, objectives.length)
  assert.equal(new Set(objectives.map(o => o.title)).size, objectives.length)
  for (const o of objectives) {
    assert.match(o.id, /^[1-5]\.\d-\d\d$/)
    assert.equal(o.id.split('-')[0], o.topic)
    assert.ok(o.title.length > 10 && o.title.length <= 80, o.id)
    assert.ok(o.gap === null || (typeof o.gap === 'string' && o.gap.length > 20), o.id)
    if (!o.activities.length) assert.ok(o.gap, o.id)
    const page = new URL(o.source.url)
    assert.equal(page.protocol, 'https:')
    assert.ok(hosts.has(page.hostname) && o.source.label.length > 5, o.id)
    assert.doesNotMatch(page.pathname, /\/(?:search|study-guides)(?:\/|$)/)
  }
})

test('Activity links resolve to the right catalog and keep reserved questions out of daily practice', () => {
  for (const o of objectives) {
    const links = new Set()
    for (const { kind, id } of o.activities) {
      const key = kind + '/' + id
      assert.ok(available[kind]?.has(id), o.id + ' ' + key)
      assert.ok(!links.has(key), o.id + ' duplicate ' + key)
      links.add(key)
      if (kind === 'question') {
        assert.ok(!questions[id].form && !questions[id].caseId, key)
      }
    }
    const guides = o.activities.filter(a => a.kind === 'guide')
    assert.equal(guides.length, o.lesson === null ? 0 : 1, o.id)
    if (guides.length) {
      const lesson = lessonBy[guides[0].id]
      assert.ok(lesson.steps.some(s => s.title === o.lesson), o.id + ' ' + o.lesson)
    }
  }
})

test('The learner map covers all 86 guide examples in the correct domains without leaking form IDs', () => {
  const doc = readFileSync(new URL('../docs/objectives.md', import.meta.url), 'utf8')
  const rows = doc.split('\n').filter(line => /^\| \d\d \| \*\*/.test(line))
  const seen = new Set()
  const scope = new Set()
  const domainEnd = [17, 26, 61, 78, 86]
  for (const row of rows) {
    const [, number, id] = row.match(/^\| (\d\d) \| \*\*([\d.-]+)\*\*/)
    const item = objectives.find(o => o.id === id)
    assert.ok(item && !seen.has(id), id)
    seen.add(id)
    scope.add(Number(number))
    assert.equal(Number(item.topic[0]), 1 + domainEnd.findIndex(end => Number(number) <= end), id)
    assert.ok(row.includes('[' + item.title + '](' + item.source.url + ')'), id)
    const guide = item.activities.find(a => a.kind === 'guide')
    if (guide) {
      const step = lessonBy[guide.id].steps.findIndex(s => s.title === item.lesson) + 1
      assert.ok(row.includes(guide.id + ' step ' + step), id)
    }
    if (item.gap) {
      assert.ok(row.includes(item.activities.length ? '**Partial**' : '**Missing**'), id)
      assert.ok(row.includes(item.gap), id)
    }
    for (const [, ref] of row.matchAll(/`([^`]+)`/g)) {
      assert.ok(item.activities.some(a => a.id === ref), id + ' ' + ref)
    }
  }
  assert.deepEqual(seen, ids(objectives))
  assert.deepEqual(scope, new Set(Array.from({ length: 86 }, (_, i) => i + 1)))
  for (const [id] of doc.matchAll(/\b[pab]\d\d\b/g)) {
    assert.ok(!questions[id]?.form, 'Reserved item ' + id)
  }
})
