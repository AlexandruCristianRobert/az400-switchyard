import assert from 'node:assert/strict'
import {test} from 'node:test'
import {bridgeTeams} from '../src/assessment/bridge-teams.mjs'
import {bridgeOps} from '../src/assessment/bridge-ops.mjs'
import {systems} from '../src/diagrams/systems.mjs'

const lessons = [...bridgeTeams, ...bridgeOps]
const scenes = Object.values(systems)
const values = option => option.rows.map(([,value]) => value)
const choices = id => systems[id].options
const series = id => choices(id).map(values)
const minutes = text => {
  const [,hour,minute] = text.match(/(\d{2}):(\d{2})/)
  return Number(hour)*60 + Number(minute)
}
const sum = numbers => numbers.reduce((a,b) => a+b, 0)
function checkText(text, max, id) {
  assert.equal(typeof text, 'string', id)
  assert.ok(text.trim().length > 0 && text.trim() === text && text.length <= max, id+' · '+text)
  assert.doesNotMatch(text, /;|:\s|\n|TODO|FIXME|\bundefined\b/, id)
}

test('every short lesson outside pipelines has one ungraded interactive example', () => {
  assert.deepEqual(Object.keys(systems).sort(), lessons.map(x => x.id).sort())
  assert.equal(new Set(scenes.map(x => x.prompt)).size, lessons.length)
  const explanations = new Set()
  for (const {id,fields,task,exhibit} of lessons) {
    const scene = systems[id]
    assert.deepEqual(Object.keys(scene).sort(), ['context','options','prompt'], id)
    checkText(scene.prompt, 64, id)
    checkText(scene.context, 130, id)
    assert.ok([2,3].includes(scene.options.length), id)
    const display = JSON.stringify(scene).toLowerCase()
    assert.ok(!display.includes(task.toLowerCase()), id)
    assert.ok(!display.includes(exhibit.toLowerCase()), id)
    // Short product terms such as "Allow" may also be option names.
    for (const field of fields) {
      const answer = field.options[field.correct].toLowerCase()
      if (answer.length >= 8) assert.ok(!display.includes(answer), id+' discloses a transfer answer')
    }
    for (const option of scene.options) {
      checkText(option.label, 22, id)
      checkText(option.consequence, 160, id)
      assert.ok(option.consequence.endsWith('.'), id)
      assert.ok(!explanations.has(option.consequence), id)
      explanations.add(option.consequence)
    }
  }
})

test('the rows and scale stay fixed, and each option changes something visible besides colour', () => {
  const styles = new Set(['active','quiet','neutral','warn'])
  for (const [id,{options}] of Object.entries(systems)) {
    const [first] = options
    const keys = first.rows.map(([label]) => label)
    assert.ok(['bars','path','list'].includes(first.type), id)
    assert.ok(keys.length >= 2 && keys.length <= 5, id)
    assert.equal(new Set(keys).size, keys.length, id)
    assert.equal(new Set(options.map(o => o.label)).size, options.length, id)
    assert.equal(new Set(options.map(o => JSON.stringify(values(o)))).size, options.length, id)
    for (const option of options) {
      const bars = option.type === 'bars'
      const expected = ['label','consequence','type','rows',...(bars ? ['unit','max'] : [])]
      assert.deepEqual(Object.keys(option).sort(), expected.sort(), id)
      assert.equal(option.type, first.type, id)
      assert.deepEqual(option.rows.map(([label]) => label), keys, id)
      if (bars) {
        assert.ok(Number.isFinite(option.max) && option.max > 0, id)
        assert.equal(option.max, first.max, id)
        assert.equal(option.unit, first.unit, id)
        assert.ok(['min','tests','count','%'].includes(option.unit), id)
      }
      for (const row of option.rows) {
        const [label,value,style] = row
        assert.equal(row.length, 3, id)
        checkText(label, 25, id)
        assert.ok(styles.has(style), id)
        if (bars) assert.ok(Number.isFinite(value) && value >= 0 && value <= option.max, id)
        else checkText(value, 25, id)
      }
    }
  }
})

test('the reviewer wait is independent of the bot and restoration stops the incident clock', () => {
  for (const o of choices('1.2-03')) {
    const [bot,wait] = values(o)
    assert.equal(bot, minutes('09:08') - minutes('09:00'))
    assert.equal(wait, minutes(o.label) - minutes('09:00'))
  }
  for (const o of choices('1.2-07')) {
    const [first,second,mean] = values(o)
    assert.equal(first, 25)
    assert.equal(second, minutes(o.label) - minutes('08:10'))
    assert.equal(mean, (first + second)/2)
    assert.ok(o.consequence.includes(mean+' minutes'))
  }
})

test('changes to the final two tests affect the sample pass-rate fraction in the right direction', () => {
  const outcomes = [
    {passed:6, failed:1, notImpacted:1, notExecuted:2},
    {passed:6, failed:3, notImpacted:1, notExecuted:0},
    {passed:8, failed:1, notImpacted:1, notExecuted:0}
  ]
  for (const [index,o] of choices('1.2-04').entries()) {
    const result = outcomes[index]
    const [all,base,credited] = values(o)
    assert.equal(all, sum(Object.values(result)))
    assert.equal(base, all - result.notExecuted)
    assert.equal(credited, result.passed + result.notImpacted)
    assert.ok(o.consequence.includes(credited+'/'+base))
    assert.ok(o.consequence.includes(100*credited/base+'%'))
  }
})

test('tool overlap and duplicate events preserve the intended unit of measurement', () => {
  const groups = series('1.2-05').map(row => row.map(count => Number.parseInt(count,10)||0))
  const [code,deps,combined] = groups
  assert.deepEqual(combined, code.map((n,i) => n + deps[i]))
  assert.deepEqual(groups.map(row => row.filter(Boolean).length), [2,2,3])
  assert.deepEqual(groups.map(sum), [4,3,7])
  const alerts = [['A'],Array(8).fill('A'),['A','B','A','B','A','B','A','B']]
  for (const [index,o] of choices('1.2-06').entries()) {
    const [count,rollouts,failed] = values(o)
    assert.equal(count, alerts[index].length)
    assert.equal(rollouts, 5)
    assert.equal(failed, new Set(alerts[index]).size)
    assert.ok(o.consequence.includes(100*failed/rollouts+'%'))
  }
})

test('range boundaries, sparse paths and the published submodule pin drive the selected revisions', () => {
  const positions = {spring:0, summer:2, HEAD:3}
  for (const o of choices('1.3-04')) {
    const [left,right] = o.label.split('..').map(tag => positions[tag])
    const selected = values(o).map(author => ['Jo','Kai'].includes(author))
    assert.deepEqual(selected, [0,1,2,3].map(i => left < i && i <= right))
  }
  const sparse = series('2.2-03').map(row => row.map(result => result === 'Visible'))
  assert.deepEqual(sparse, [[true,true,true,false],[true,true,true,true],[true,true,false,true]])
  for (const [,local,published,fresh] of series('2.2-04')) {
    assert.ok(['A','B'].includes(local[0]))
    assert.equal(fresh[0], published)
  }
  const [,local,pin] = series('2.2-04')[1]
  assert.notEqual(local[0], pin, 'local testing alone must leave the published revision unchanged')
})

test('authority and identity changes affect the intended step, including access after successful federation', () => {
  const [clean,revoked,rewritten] = series('2.2-08')
  assert.equal(clean[0], revoked[0])
  assert.equal(clean[1], revoked[1])
  assert.notEqual(clean[2], revoked[2])
  assert.equal(revoked[2], rewritten[2])
  assert.notEqual(revoked[1], rewritten[1])
  for (const [valid,sent,result] of series('4.1-05')) {
    assert.equal(result === 'Items returned', valid === sent)
  }
  for (const [readers,other,effective] of series('4.1-07')) {
    assert.equal(readers, 'Allow')
    assert.equal(effective === 'Allowed', other !== 'Deny')
  }
  const [cert,key,refresh] = series('4.2-01')
  assert.deepEqual(cert, ['v1','v1','v1'])
  assert.deepEqual(key, ['v2','v1','v1 · cached'])
  assert.deepEqual(refresh, ['v2','v1','v2'])
  assert.deepEqual(series('4.2-03').map(r => r.slice(-2)), [
    ['Rejected','Not attempted'], ['Succeeded','Access denied'], ['Succeeded','Blob returned']
  ])
})

test('a PR comparison needs both prior scans and a running validation build', () => {
  for (const [main,target,validation,annotation] of series('4.3-04')) {
    const ready = main === 'Scanned' && target === 'Scanned' && validation === 'Scan runs'
    assert.equal(annotation === 'Comparison possible', ready)
  }
  for (const [init,build,analysis,trace] of series('4.3-07')) {
    assert.equal(trace === 'Visible', init === build && build === analysis)
  }
})

test('grouped result rows, console filters and delivery to the shared mailbox have distinct populations', () => {
  const groups = [2,3]
  const measures = [groups.length, sum(groups), Math.max(...groups)]
  for (const [i,[measurement,,app]] of series('5.1-01').entries()) {
    assert.equal(Number.parseInt(measurement,10), measures[i])
    assert.equal(app === 'Issue created', measures[i] >= 5)
  }
  const [ns,out,both] = series('5.1-04').map(row => row.map(x => x === 'Selected'))
  assert.deepEqual(both, ns.map((match,i) => match && out[i]))
  assert.equal(both.filter(Boolean).length, 1)
  assert.deepEqual(series('5.1-10').map(row => row.map(x => x === '1 email')), [
    [true,true,false],[false,true,false],[false,false,true]
  ])
})

test('chart groups, runner time and VM rates preserve consistent units', () => {
  const [ready,all,p1] = series('5.1-07')
  assert.equal(sum(ready), 6)
  assert.equal(sum(all), 9)
  assert.ok(ready.every((n,i) => n <= all[i]))
  assert.deepEqual(p1, ready.map((n,i) => i%2 === 0 ? n : 0))
  const [base,queue,run] = series('5.1-08')
  for (const [wait,execution,total] of [base,queue,run]) assert.equal(total, wait + execution)
  assert.equal(queue[0] - base[0], 4)
  assert.equal(queue[1], base[1])
  assert.equal(run[1] - base[1], 4)
  assert.equal(queue[2], run[2])
  const [normal,larger,reads] = series('5.2-01')
  assert.deepEqual(larger, [normal[0], normal[1]*2, normal[2], normal[3]])
  assert.deepEqual(reads.slice(0,3), normal.slice(0,3))
  assert.ok(reads[3] > 95 && reads[3] < 100)
})

test('the same five actions can yield one or two anonymous IDs and one or two sessions', () => {
  const traces = [
    ['A1','A1','A1','A1','A1'],
    ['A1','A1','A2','A2','A2'],
    ['A1','A1','B1','B1','B1']
  ]
  const expected = traces.map(t => [new Set(t.map(x => x[0])).size, new Set(t).size, t.length])
  assert.deepEqual(series('5.2-02'), expected)
})

test('subscription delivery depends on the reply, creation filters and which person started a workflow', () => {
  const [read,leave] = series('1.1-02')
  assert.equal(read[1], 'New notification')
  assert.equal(leave[1], 'No notification')
  assert.equal(leave[2], 'Thread returns')
  const boardEvents = [
    {area:'Design', type:'Feature', created:true},
    {area:'Design', type:'Bug', created:true},
    {area:'Fares', type:'Feature', created:true},
    {area:'Design', type:'Feature', created:false}
  ]
  const expected = [['Design','Feature'],['Design',null],[null,'Feature']].map(([area,type]) =>
    boardEvents.map(e => e.created && (!area || e.area === area) && (!type || e.type === type)))
  assert.deepEqual(series('1.3-07').map(row => row.map(x => x === 'Message sent')), expected)
  const runs = [['Mira',false],['Mira',true],['Jo',true]]
  for (const [i,[web,email,duty]] of series('5.1-09').entries()) {
    const [actor,failed] = runs[i]
    assert.equal(email, 'Off')
    assert.equal(web !== 'No personal notice', actor === 'Mira')
    assert.equal(duty === 'Failure message', failed)
  }
})

test('links, rendered diagrams and published API descriptions follow their own inputs', () => {
  const [initial,moved,fenced] = series('1.3-01')
  assert.notEqual(moved[0], initial[0])
  assert.deepEqual(moved.slice(1), initial.slice(1))
  assert.equal(fenced[0], initial[0])
  assert.deepEqual(fenced.slice(1), ['Text only','Text only'])
  for (const [file,route,schema] of series('1.3-03')) {
    const currentDefinition = file.includes('Fares.json') && file.endsWith('42')
    assert.equal(route === 'Operation listed', currentDefinition)
    assert.equal(schema === 'Schema available', currentDefinition)
  }
  const [clone,initialized,pulled] = series('2.2-02')
  assert.equal(clone[0], pulled[0])
  assert.equal(clone[3], initialized[3])
  assert.equal(initialized[1], pulled[1])
  assert.equal(initialized[2], 'Empty')
  assert.equal(pulled[3], 'Editable image')
})

test('scope, expiry and resource lifetime each limit a different permission', () => {
  const selected = series('1.3-06').map(row => row.map(x => ['Connected','Extra connection'].includes(x)))
  assert.deepEqual(selected, [[true,false,false],[true,true,true],[false,true,false]])
  const rights = series('2.2-05').map(row => row.map(x => x === 'Allowed'))
  assert.deepEqual(rights, [[true,false,false],[true,true,false],[true,true,true]])
  const [tied,independent,app] = series('4.1-01')
  assert.match(tied[1], /removed/)
  assert.match(tied[2], /identity B/)
  assert.match(independent[1], /A remains/)
  assert.match(app[1], /A remains/)
  const [manual,broader,expired] = series('4.1-03')
  assert.equal(manual[0], broader[0])
  assert.notEqual(manual[1], broader[1])
  assert.equal(manual[2], broader[2])
  assert.ok(expired.every(x => x === 'Token expired'))
  const [direct,withChildren,summer] = series('4.1-09')
  assert.equal(direct[3], withChildren[3])
  assert.notEqual(direct[1], withChildren[1])
  assert.deepEqual(withChildren.slice(0,3), summer.slice(0,3))
  assert.notEqual(withChildren[3], summer[3])
})

test('discovery and deployment evidence require separate checks', () => {
  for (const [access,oauth,discovery] of series('4.3-02')) {
    assert.equal(discovery === 'Ready to connect', access === 'Basic' && oauth === 'On')
  }
  for (const [revision,image,pod,proof] of series('4.3-05')) {
    assert.equal(proof === 'Link confirmed', pod.includes(image) && pod.includes(revision))
    assert.equal(proof === 'Unknown', pod === 'No inventory')
  }
  for (const [events,,production,chart] of series('5.1-03')) {
    assert.equal(events, 'Arriving')
    assert.equal(chart === 'Data visible', production === 'Arriving')
  }
  for (const [health,topology,tested,port] of series('5.1-06')) {
    assert.equal(health, 'Both healthy')
    assert.equal(topology, 'Interface attached')
    assert.equal(port === 'Reachable', tested === '1433 passed')
  }
})
