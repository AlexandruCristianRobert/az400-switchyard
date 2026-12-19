import test from 'node:test'
import assert from 'node:assert/strict'
import { rehearsalExtensions as practice } from '../src/extensions/rehearsal.mjs'
import { items as assessments } from '../src/assessment/index.mjs'
import { completeAnswer, forms, isRight, questionOrder, questions, setChoice } from '../src/core/questions.mjs'
import { coaching, related } from '../src/coach/index.mjs'

const originals = [
  'p02','p05','p06','p08',
  'a01','a02','a05','a07','a09','a21','a25','a27','a28','a29','a33','a35','a36','a37',
  'b01','b04','b06','b08','b16','b17','b19','b23','b24','b26','b30','b32','b34','b36','b37','b39'
]
const byId = new Map(practice.map(q => [q.id, q]))
const sample = suffix => byId.get('xr-' + suffix)
const chosen = q => q.correct.map(i => q.options[i].label.replaceAll(/\x60/g, ''))
const normalize = s => s.toLowerCase().replaceAll(/[\s\x60.,!?'"’]/g, '')

test('Each targeted decision gets one core and one challenge with no assessment metadata in learner text', () => {
  assert.equal(originals.length, 34)
  assert.equal(practice.length, 68)
  assert.equal(byId.size, 68)
  const prompts = new Set(assessments.map(q => normalize(q.prompt)))
  const examples = new Set(assessments.map(q => q.exhibit).filter(Boolean))
  const assessmentOptions = new Set(assessments.flatMap(q => q.options.map(o => normalize(o.label))))
  const fields = ['id','original','topic','skill','level','kind','prompt','exhibit','options','correct','rule','source','tip']
  for (const id of originals) {
    const source = assessments.find(q => q.id === id)
    assert.ok(source, id)
    const group = [sample(id+'-1'), sample(id+'-2')]
    assert.deepEqual(group.map(q => q?.level), ['core','challenge'], id)
    assert.notEqual(group[0].skill, group[1].skill, id)
    for (const q of group) {
      assert.equal(q.original, id)
      assert.equal(q.topic, source.topic, q.id)
      assert.deepEqual(Object.keys(q).sort(), [...fields].sort(), q.id)
      for (const question of [q.prompt, q.tip.prompt]) {
        assert.ok(!prompts.has(normalize(question)), 'Repeated prompt in ' + q.id)
        prompts.add(normalize(question))
      }
      assert.ok(!examples.has(q.exhibit), 'Repeated exhibit in ' + q.id)
      examples.add(q.exhibit)
      for (const option of q.options) {
        assert.ok(!assessmentOptions.has(normalize(option.label)), 'Copied assessment option in ' + q.id)
      }
      const learnerText = [q.skill, q.prompt, q.rule, q.exhibit, ...Object.values(q.tip),
        ...q.options.flatMap(o => [o.label,o.feedback])].join('\n')
      assert.doesNotMatch(learnerText, /\b(?:placement (?:quiz|question|test)|rehearsal (?:A|B|quiz)|exam question|answer key|xr-[pab]\d\d)\b/i, q.id)
    }
  }
})

test('All questions provide usable choices, specific feedback, an official source and a short self-check', () => {
  const sources = new Set(['learn.microsoft.com','docs.github.com','git-scm.com'])
  assert.equal(new Set(practice.map(q => q.tip.advice)).size, practice.length)
  assert.equal(new Set(practice.map(q => q.tip.concept)).size, practice.length)
  for (const q of practice) {
    const {id, options, correct, tip} = q
    assert.ok(correct.length === 1 || correct.length === 2, id)
    assert.equal(q.kind, correct.length === 2 ? 'multiple' : 'single', id)
    assert.equal(/which two\b/i.test(q.prompt), q.kind === 'multiple', id)
    assert.equal(options.length, correct.length + 3, id)
    assert.deepEqual(correct, [...new Set(correct)].sort(), id)
    assert.ok(correct.every(i => Number.isInteger(i) && i >= 0 && i < options.length), id)
    assert.equal(new Set(options.map(o => normalize(o.label))).size, options.length, id)
    assert.equal(new Set(options.map(o => normalize(o.feedback))).size, options.length, id)
    assert.ok(q.prompt.endsWith('?') && q.prompt.length <= 260, id)
    assert.ok(q.rule.endsWith('.') && q.rule.length >= 30 && q.rule.length <= 230, id)
    assert.ok(q.exhibit.trim().length > 0 && q.exhibit.split('\n').every(l => l.length <= 80), id)
    assert.deepEqual(Object.keys(tip).sort(), ['advice','answer','concept','prompt'], id)
    assert.ok(tip.concept.length <= 64 && tip.advice.length <= 170 && tip.advice.endsWith('.'), id)
    assert.ok(tip.prompt.length <= 260 && tip.prompt.endsWith('?'), id)
    assert.ok(tip.answer.length > 12 && tip.answer.length <= 285, id)
    assert.deepEqual(Object.keys(q.source).sort(), ['label','url'], id)
    const url = new URL(q.source.url)
    assert.equal(url.protocol, 'https:', id)
    assert.ok(sources.has(url.hostname), id)
    assert.doesNotMatch(url.pathname, /\/search\b|study-guides|certifications\//, id)
    for (const o of options) {
      assert.deepEqual(Object.keys(o).sort(), ['feedback','label'], id)
      assert.ok(o.feedback.length >= 35 && o.feedback.length <= 285, id)
      assert.doesNotMatch(o.feedback, /^(correct|incorrect|wrong)\b/i, id)
    }
    const prose = [q.skill, q.prompt, q.rule, q.source.label, ...Object.values(tip),
      ...options.flatMap(o => [o.label,o.feedback])]
    for (const value of prose) {
      assert.ok(value.trim() && value === value.trim(), id)
      const parts = value.split(/\x60/)
      assert.equal(parts.length % 2, 1, 'Unclosed code in ' + id)
      for (let i=0; i<parts.length; i++) {
        if (i%2) assert.ok(parts[i].trim(), 'Empty code in ' + id)
        else assert.doesNotMatch(parts[i], /;|:\s|\b(?:all|none) of the above\b/i, id)
      }
    }
  }
})

// Cover each legal sequence of choices made by the practice engine's shuffle.
function* shuffleInputs(size) {
  if (size === 1) {
    yield []
    return
  }
  for (let pick = 0; pick < size; pick++) {
    for (const tail of shuffleInputs(size - 1)) yield [(pick + 0.5) / size, ...tail]
  }
}

test('Every answer order and selection scores correctly through the real practice engine', () => {
  let totalOrders = 0, totalSelections = 0
  for (const q of practice) {
    const seen = new Set()
    for (const inputs of shuffleInputs(q.options.length)) {
      let next = 0
      const order = questionOrder(q, () => inputs[next++])
      assert.deepEqual([...order].sort(), q.options.map((_,i) => i), q.id)
      seen.add(order.join(','))
      const correctMask = q.correct.reduce((mask, i) => mask | (1 << order.indexOf(i)), 0)
      for (let mask=0; mask < 2 ** q.options.length; mask++) {
        const proposed = order.filter((_,position) => mask & (1 << position))
        assert.equal(completeAnswer(q, proposed), proposed.length === q.correct.length, q.id)
        assert.equal(isRight(q, proposed), mask === correctMask, q.id)
        totalSelections++
      }
      const selected = order.filter(i => q.correct.includes(i)).reduce((a,i) => setChoice(q,a,i), [])
      assert.ok(isRight(q, selected), q.id)
    }
    assert.equal(seen.size, q.options.length === 4 ? 24 : 120, q.id)
    totalOrders += seen.size
    assert.equal(isRight(q, [q.correct[0], q.correct[0]]), false, q.id)
    assert.equal(isRight(q, [q.options.length]), false, q.id)
  }
  assert.equal(totalOrders, 4224)
  assert.equal(totalSelections, 119424)
})

test('Each follow-up uses an appropriate teaching route and can suggest only its standalone partner', () => {
  const assessmentIds = new Set(Object.values(forms).flat())
  for (const id of originals) {
    const pair = [sample(id+'-1'), sample(id+'-2')]
    const ids = pair.map(q => q.id)
    assert.ok(assessmentIds.has(id), id)
    assert.deepEqual(related(id), ids, id)
    assert.deepEqual(related(id, {exclude:ids}), [], id)
    for (const q of pair) {
      const sibling = pair.find(other => other !== q)
      const live = questions[q.id]
      assert.equal(live?.prompt, q.prompt, q.id)
      assert.ok(!live.form && !live.caseId && !assessmentIds.has(q.id), q.id)
      assert.deepEqual(related(q.id), [sibling.id], q.id)
      assert.deepEqual(related(q.id, {exclude:ids}), [], q.id)
      const routes={'xr-b34-2':'#/lab/artifact','xr-a37-2':'#/guide/5.2/2'}
      assert.equal(coaching(q.id).url, routes[q.id]||coaching(id).url, q.id)
      assert.deepEqual(coaching(q.id).check, {prompt:q.tip.prompt,answer:q.tip.answer}, q.id)
    }
  }
})

test('The Azure Boards answer follows each displayed history and current state', () => {
  const q = sample('p02-1')
  const rows = [...q.exhibit.matchAll(/^(T\d+)\s+(.+?)\s{2,}(\w+)$/gm)]
  assert.equal(rows.length, 5)
  const expected = rows.filter(([, , owners, state]) =>
    owners.split(' → ').includes('Mira') && state !== 'Closed').map(([,id]) => 'Ticket '+id)
  assert.deepEqual(chosen(q), expected)
})

test('The pipeline handoff waits for all required stages and resolves the shared branch separately', () => {
  const stages = sample('p05-1')
  const required = stages.exhibit.match(/stages: \[([^\]]+)\]/)[1].split(', ')
  const completions = [...stages.exhibit.matchAll(/^(\d\d:\d\d)  (\w+) succeeds/gm)]
  const times = required.map(name => completions.find(row => row[2] === name)?.[1])
  assert.ok(times.every(Boolean))
  assert.ok(chosen(stages)[0].startsWith(times.sort().at(-1)))
  const branch = sample('p05-2')
  assert.match(branch.exhibit, /Default branch for manual and scheduled builds = main/)
  assert.match(branch.exhibit, /main\s+include refs\/heads\/release\/\*/)
  assert.match(chosen(branch)[0], /release\/8/)
})

test('The client and request percentages are calculated from different denominators', () => {
  const q = sample('p06-2')
  const rows = [...q.exhibit.matchAll(/^(Production|Pilot)\s+(\d+)\s+(\d+)$/gm)]
  assert.equal(rows.length, 2)
  const pilot = rows.find(row => row[1] === 'Pilot')
  const share = f => 100 * f(pilot) / rows.reduce((sum,row) => sum + f(row), 0)
  const clients = share(row => Number(row[2]))
  const requests = share(row => row[2] * row[3])
  assert.deepEqual(chosen(q)[0].match(/\d+%/g), [clients+'%',requests+'%'])
})

test('Workflow filtering, callback handling and reusable runner access preserve the intended boundaries', () => {
  const filters = sample('a01-2')
  const skipped = filters.options.filter(o => {
    const target = o.label.match(/^Into (main|stable)/)[1]
    const files = [...o.label.matchAll(/\x60([^\x60]+)\x60/g)].map(m => m[1])
    assert.equal(files.length, 2)
    return target !== 'stable' || files.every(path => /^(notes|samples)\//.test(path))
  })
  assert.deepEqual(filters.correct, skipped.map(o => filters.options.indexOf(o)))
  assert.match(chosen(sample('a07-1'))[0], /ApiResponse.*zero/)
  assert.match(chosen(sample('a07-2'))[0], /final callback at 09:14/)
  const group = sample('a29-2')
  const commit = group.exhibit.match(/^[a-f0-9]{40}$/m)[0]
  assert.deepEqual(chosen(group), [
    'acme/lib/.github/workflows/scan.yml@scan-7',
    'acme/lib/.github/workflows/pack.yml@'+commit
  ])
})

test('Traffic commands account for all target weights and classify each identifier', () => {
  function targets(q) {
    const values = chosen(q)[0].split(' ')
    const weights = {}
    let type
    for (const word of values) {
      if (word.startsWith('--')) type = word
      else {
        const [target, percent] = word.split('=')
        assert.equal(type, target === 'preview' ? '--label-weight' : '--revision-weight')
        weights[target] = Number(percent)
      }
    }
    assert.equal(Object.values(weights).reduce((a,b) => a+b, 0), 100)
    return weights
  }
  assert.deepEqual(targets(sample('a36-1')), {'gate--r14':70, preview:30})
  assert.deepEqual(targets(sample('a36-2')), {'desk--r3':60, 'desk--r4':25, 'desk--r5':15})
})

test('VSTest duration, Git file classification and the dispatch truth table agree with the exhibits', () => {
  assert.match(chosen(sample('b04-1'))[0], /dontDistribute.*false/)
  const seconds = 4 * 60
  assert.ok(chosen(sample('b04-2')).includes("customRunTimePerBatchValue: '"+seconds+"'"))
  const files = sample('b19-1')
  const omitted = [...files.exhibit.matchAll(/^(?:\?\?|!!) (.+)$/gm)].map(m => m[1])
  assert.deepEqual(chosen(files), omitted)
  const flags = sample('b24-1')
  const hits = flags.options.filter(o => {
    const [,release,dry] = o.label.match(/^Release (checked|unchecked), dry run (checked|unchecked)$/)
    return release === 'checked' && dry === 'unchecked'
  })
  assert.deepEqual(chosen(flags), hits.map(o => o.label))
  assert.deepEqual(chosen(sample('b24-2')), [
    "inputs.lane == 'green' && inputs.confirm",
    "inputs.lane == 'green' && github.event.inputs.confirm == 'true'"
  ])
})

test('Front Door eliminates unhealthy origins, then checks priority and latency before weight', () => {
  const failover = sample('b32-1')
  const parsed = [...failover.exhibit.matchAll(/^(\w+)\s+(\d)\s+(Yes|No)\s+(\d+) ms\s+(\d+)$/gm)]
  assert.equal(parsed.length, 4)
  const healthy = parsed.filter(m => m[3] === 'Yes')
  const priority = Math.min(...healthy.map(m => Number(m[2])))
  const tier = healthy.filter(m => Number(m[2]) === priority)
  const fastest = Math.min(...tier.map(m => Number(m[4])))
  const tolerance = Number(failover.exhibit.match(/sensitivity\s+(\d+) ms/)[1])
  const eligible = tier.filter(m => Number(m[4]) <= fastest+tolerance)
  const total = eligible.reduce((n,m) => n + Number(m[5]), 0)
  const south = Number(eligible.find(m => m[1] === 'South')[5])
  assert.deepEqual(chosen(failover), ['Roughly '+south+' in '+total+' requests'])

  const tie = sample('b32-2')
  const edges = [...tie.exhibit.matchAll(/^(West|East)\s+(\d+) ms\s+(\d+) ms$/gm)]
  const shares = edges.map(([,name,blue,green]) => {
    const greenShare = green === blue ? 100 / (4+1) : Number(green)<Number(blue) ? 100 : 0
    return name+' '+greenShare+'%'
  })
  assert.deepEqual(chosen(tie), [shares.join(', ')])
})

test('Classic gate thresholds must all hold in the same interval', () => {
  const q = sample('b39-1')
  const rows = [...q.exhibit.matchAll(/^(\d\d:\d\d)\s+(\d+)\s+(\d+)%\s+(Pass|Fail)$/gm)]
  assert.equal(rows.length, 4)
  const first = incidents => rows.find(([, ,n,health,policy]) =>
    Number(n) <= incidents && Number(health) >= 99 && policy === 'Pass')[1]
  assert.ok(chosen(q)[0].startsWith(first(1)))
  assert.ok(q.tip.answer.startsWith(first(2)))
})
