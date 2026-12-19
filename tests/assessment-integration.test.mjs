import test from 'node:test'
import assert from 'node:assert/strict'
import { items } from '../src/assessment/index.mjs'
import { extra, forms, isRight, questionOrder, questions, selectQuestions, setChoice, topics } from '../src/core/questions.mjs'

const normalized = text => text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

test('assessment prompts are original to their form and held out from the 321-item library', () => {
  const historical = new Set(extra.map(q => normalized(q.prompt)))
  const ids = items.map(q => q.id)
  assert.equal(new Set([...ids, ...extra.map(q => q.id)]).size, items.length + extra.length)
  for (const q of items) {
    assert.ok(!historical.has(normalized(q.prompt)), q.id)
    assert.ok(topics.some(t => t.id === q.topic), q.id)
    assert.ok(!extra.some(item => item.caseId && item.caseId === q.caseId), q.id)
  }
  for (const key of ['prompt', 'rule', 'exhibit', 'skill']) {
    assert.equal(new Set(items.map(item => normalized(item[key]))).size, items.length, key)
  }
  const feedback = items.flatMap(q => q.options.map(o => normalized(o.feedback)))
  assert.equal(feedback.length, 378)
  assert.equal(new Set(feedback).size, feedback.length)
  assert.deepEqual(selectQuestions({}, { ids, limit: ids.length }), [])
})

for (const form of ['placement', 'a', 'b']) {
  const section = items.filter(q => q.form === form)
  const placement = form === 'placement'

  test(form + ' has balanced keys and explicit response counts', () => {
    assert.deepEqual(forms[form], section.map(q => q.id))
    const singles = section.filter(q => q.correct.length === 1)
    const pairs = section.filter(q => q.correct.length === 2)
    assert.deepEqual([0, 1, 2, 3].map(key => singles.filter(q => q.correct[0] === key).length),
      Array(4).fill(placement ? 2 : 8))
    assert.equal(pairs.length, placement ? 2 : 8)
    assert.equal(new Set(pairs.map(q => q.correct.join(','))).size, pairs.length)
    for (const q of section) {
      assert.equal(/\bwhich two\b/i.test(q.prompt), q.correct.length === 2, q.id)
      assert.ok(q.exhibit.includes('\n'), q.id)
      assert.ok(q.prompt.length <= 275, q.id)
      assert.ok(q.options.every(o => o.label.length <= 115), q.id)
      const visibleText = [q.context, q.exhibit, q.prompt, ...q.options.map(o => o.label)].join(' ')
      assert.ok(visibleText.trim().split(/\s+/).length <= 185, q.id)
    }
  })

  test(form + ' keeps each case together with a shared brief and unique evidence', () => {
    const groups = Object.groupBy(section.filter(q => q.caseId), q => q.caseId)
    assert.equal(Object.keys(groups).length, placement ? 0 : 4)
    for (const [caseId, group] of Object.entries(groups)) {
      assert.equal(group.length, 4)
      assert.ok(caseId.startsWith(form + '-'))
      const start = section.indexOf(group[0])
      assert.deepEqual(section.slice(start, start + group.length), group)
      const { caseTitle, context } = group[0]
      const shared = group[0].exhibit.split('\n\n')[0]
      assert.ok(caseTitle && context.length >= 100 && shared.split('\n').length >= 3, caseId)
      for (const q of group) {
        assert.equal(q.caseTitle, caseTitle)
        assert.equal(q.context, context)
        assert.ok(q.exhibit.startsWith(shared + '\n\n'), q.id)
        assert.ok(q.exhibit.length > shared.length + 20, q.id)
      }
      assert.equal(new Set(group.map(q => q.topic)).size, group.length, caseId)
    }
    for (const q of section.filter(q => !q.caseId)) {
      assert.equal(q.context, undefined)
      assert.equal(q.caseTitle, undefined)
    }
  })

  test(form + ' grades every option subset, both pair orders and malformed answers after a shuffle', () => {
    for (const item of section) {
      const q = questions[item.id]
      const order = questionOrder(q, () => 0.3)
      assert.deepEqual([...order].sort(), item.options.map((_, i) => i))
      for (let mask = 0; mask < 2 ** order.length; mask++) {
        const picked = order.filter((_, n) => mask & (1 << n))
        const expected = picked.length === item.correct.length && item.correct.every(i => picked.includes(i))
        assert.equal(isRight(q, picked), expected, item.id + ' ' + picked.join(','))
      }
      const reversed = item.correct.toReversed()
      const answer = reversed.reduce((s, key) => setChoice(q, s, key), [])
      assert.ok(isRight(q, answer), item.id)
      assert.ok(isRight(q, item.correct), item.id)
      for (const invalid of [null, [], [null], [-1], [order.length], [0, 0], item.correct.map(String)]) {
        assert.equal(isRight(q, invalid), false, item.id)
      }
    }
  })
}
