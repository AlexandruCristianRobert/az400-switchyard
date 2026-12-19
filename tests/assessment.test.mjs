import test from 'node:test'
import assert from 'node:assert/strict'
import { items } from '../src/assessment/index.mjs'

const topics = [
  '1.1', '1.2', '1.3', '2.1', '2.2',
  '3.1', '3.2', '3.3', '3.4', '3.5', '3.6', '3.7', '3.8', '3.9',
  '4.1', '4.2', '4.3', '5.1', '5.2'
]
const blueprint = {
  placement: [0,1,0, 1,0, 0,1,0,2,1,1,0,0,0, 0,1,1, 0,1],
  a: [2,2,1, 2,3, 2,2,2,5,3,3,1,2,1, 2,1,2, 2,2],
  b: [2,2,1, 2,3, 2,2,2,5,3,3,1,2,1, 2,1,2, 2,2]
}

test('the three forms have disjoint IDs and prompts', () => {
  assert.equal(items.length, 90)
  assert.equal(new Set(items.map(item => item.id)).size, 90)
  assert.equal(new Set(items.map(item => item.prompt.toLowerCase())).size, 90)
  assert.deepEqual([...new Set(items.map(item => item.form))].sort(), ['a', 'b', 'placement'])
})

for (const [form, quotas] of Object.entries(blueprint)) {
  const section = items.filter(item => item.form === form)
  const placement = form === 'placement'
  const prefix = placement ? 'p' : form

  test(form + ' meets the domain and topic quotas', () => {
    assert.equal(section.length, placement ? 10 : 40)
    assert.deepEqual([1, 2, 3, 4, 5].map(domain =>
      section.filter(item => item.topic.startsWith(domain + '.')).length
    ), placement ? [1, 1, 5, 2, 1] : [5, 5, 21, 5, 4])
    assert.deepEqual(topics.map(topic => section.filter(item => item.topic === topic).length), quotas)
    assert.deepEqual(section.map(item => item.id),
      section.map((_, i) => prefix + String(i + 1).padStart(2, '0')))
  })

  test(form + ' has complete answer keys, plain text, specific feedback and technical references', () => {
    for (const { id, options, correct, skill, prompt, rule, source, context, exhibit, caseTitle } of section) {
      assert.ok([1, 2].includes(correct.length), id)
      assert.equal(options.length, correct.length + 3, id)
      assert.deepEqual([...new Set(correct)].sort(), correct, id)
      assert.ok(correct.every(index => Number.isInteger(index) && index >= 0 && index < options.length), id)
      for (const key of ['label', 'feedback']) {
        assert.equal(new Set(options.map(choice => choice[key].toLowerCase())).size, options.length, id)
      }
      const texts = [skill, prompt, rule, source.label, ...options.flatMap(o => [o.label, o.feedback])]
      for (const value of [...texts, ...[context, exhibit, caseTitle].filter(v => v !== undefined)]) {
        assert.equal(typeof value, 'string', id)
        assert.ok(value.trim().length > 0 && value.trim() === value, id)
        assert.doesNotMatch(value, /\x60|\*\*|\]\(https?:|<\/?(?:p|br|div|code|span|b)>/i, id)
      }
      for (const value of [prompt, rule, skill, context || '', ...options.map(o => o.feedback)]) {
        assert.doesNotMatch(value, /;|\b(?:all of the above|none of the above)\b/i, id)
      }
      assert.ok(prompt.endsWith('?'), id)
      assert.ok(rule.length >= 30 && rule.length <= 230, id)
      for (const option of options) {
        assert.ok(option.feedback.length >= 35 && option.feedback.length <= 285, id)
        assert.doesNotMatch(option.feedback, /^(?:correct|wrong|incorrect)\b/i, id)
      }
      const { protocol, hostname, pathname } = new URL(source.url)
      assert.equal(protocol, 'https:', id)
      assert.ok(['learn.microsoft.com', 'docs.github.com', 'github.com', 'git-scm.com', 'kubernetes.io', 'semver.org'].includes(hostname), id)
      assert.doesNotMatch(pathname, /study-guides|\/search\b|certifications\//, id)
    }
  })
}
