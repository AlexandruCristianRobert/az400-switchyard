import assert from 'node:assert/strict'
import {test} from 'node:test'
import {posix} from 'node:path'
import {parse} from 'yaml'
import {topicExtensions as all} from '../src/extensions/topics.mjs'
import {questions,questionOrder,setChoice,completeAnswer,isRight} from '../src/core/questions.mjs'

// These were the standalone items with no close practice partner at authoring.
const paired = [
  'portfolio','recovery','lost-ref','private-agent','platform','github-app','rolling','flaky','classic',
  'param-secure','triage','contract','multi-cloud','availability','pods','markdown-link','api-response',
  'range-read','worktree-hotfix','calver','result-merge','matrix-finish','schedule-shadow','ordered-releases',
  'batch-math','loop-index','entitlement'
]
const cards = Object.fromEntries(all.map(x => [x.original.slice(3),x]))
const data = key => cards[key].exhibit
const labels = key => cards[key].options.map(x => x.label)
const answer = key => cards[key].correct.map(i => labels(key)[i])
const chosen = (key,condition) => {
  const expected = labels(key).flatMap((text,i) => condition(text,i) ? [i] : [])
  assert.deepEqual(cards[key].correct, expected, key)
}
const tick = String.fromCharCode(96)
const code = label => label.split(tick)[1]
const normalize = text => text.toLowerCase().replace(/[^a-z0-9]/g,'')
const columns = line => line.trim().split(/\s{2,}/)
const minutes = time => {
  const [h,m] = time.split(':').map(Number)
  return 60*h + m
}

test('the 27 original standalone skills each have one independent follow-up question', () => {
  assert.equal(all.length,27)
  assert.deepEqual(Object.keys(cards).sort(),[...paired].sort())
  const existing = Object.values(questions).filter(x => !x.id.startsWith('xt-'))
  const prompts = new Set(existing.map(x => normalize(x.prompt)))
  const rules = new Set(existing.map(x => normalize(x.rule)))
  const advice = new Set()
  const feedback = new Set()
  const fields = ['id','original','topic','skill','level','kind','prompt','exhibit','options','correct','rule','source','tip']
  for (const q of all) {
    const {id,original,topic,kind,options,correct,source,tip} = q
    const base = questions[original]
    assert.ok(base && !base.form && !base.caseId,id)
    assert.equal(id,'xt-'+original)
    assert.equal(topic,base.topic,id)
    assert.ok(['core','challenge'].includes(q.level),id)
    assert.deepEqual(Object.keys(q).sort(),fields.slice().sort(),id)
    assert.equal(kind,correct.length === 2 ? 'multiple' : 'single',id)
    assert.equal(/\bwhich two\b/i.test(q.prompt),kind === 'multiple',id)
    assert.ok([1,2].includes(correct.length),id)
    assert.deepEqual([...new Set(correct)].sort(),correct,id)
    assert.equal(options.length,correct.length+3,id)
    assert.ok(completeAnswer(q,correct),id)
    assert.equal(new Set(options.map(o => normalize(o.label))).size,options.length,id)
    assert.ok(q.prompt.endsWith('?') && q.prompt.length <= 275,id)
    assert.ok(q.exhibit.includes('\n'),id)
    assert.ok(q.rule.length >= 30 && q.rule.length <= 230,id)
    const visible = [q.prompt,q.exhibit,...options.map(o => o.label)].join(' ')
    assert.ok(visible.trim().split(/\s+/).length <= 185,id)
    for (const field of [q.prompt,tip.prompt]) {
      assert.ok(!prompts.has(normalize(field)),id)
      prompts.add(normalize(field))
    }
    assert.ok(!rules.has(normalize(q.rule)),id)
    rules.add(normalize(q.rule))
    assert.ok(!advice.has(tip.advice),id)
    advice.add(tip.advice)
    assert.ok(tip.concept.length <= 64 && tip.advice.endsWith('.') && tip.advice.length <= 170,id)
    assert.ok(tip.prompt.endsWith('?') && tip.prompt.length <= 260,id)
    assert.ok(tip.answer.length > 12 && tip.answer.length <= 285,id)
    const url = new URL(source.url)
    assert.equal(url.protocol,'https:',id)
    assert.ok(['docs.github.com','git-scm.com','calver.org','kubernetes.io','spec.openapis.org','learn.microsoft.com'].includes(url.hostname),id)
    for (const value of [q.skill,q.prompt,q.rule,source.label,...Object.values(tip),...options.flatMap(o => [o.label,o.feedback])]) {
      assert.ok(value.trim() && value.trim() === value,id)
      const parts = value.split(tick)
      assert.equal(parts.length%2,1,id)
      for (const [i,text] of parts.entries()) {
        if (i%2) assert.ok(text.trim().length,id)
        else assert.doesNotMatch(text,/;|:\s|TODO|\bundefined\b|\b(?:all|none) of the above\b/i,id)
      }
    }
    for (const o of options) {
      assert.ok(o.label.length <= 115 && o.feedback.length >= 35 && o.feedback.length <= 285,id)
      assert.ok(!feedback.has(o.feedback),id)
      feedback.add(o.feedback)
    }
  }
  assert.equal(feedback.size,115)
})

test('the authored key balances answer positions and avoids a longest-choice shortcut', () => {
  const singles = all.filter(x => x.kind === 'single')
  const pairs = all.filter(x => x.kind === 'multiple')
  assert.deepEqual([0,1,2,3].map(p => singles.filter(x => x.correct[0] === p).length),[5,5,5,5])
  assert.equal(new Set(pairs.map(x => x.correct.join(','))).size,7)
  const positions = [0,1,2,3,4].map(p => pairs.filter(x => x.correct.includes(p)).length)
  assert.ok(Math.max(...positions)-Math.min(...positions) <= 1)
  const longest = all.filter(q => q.correct.some(i =>
    q.options.every((o,k) => i === k || q.options[i].label.length > o.label.length)))
  assert.ok(longest.length < all.length/3)
})

test('all 1,320 answer orders and every possible subset use the intended scoring key', () => {
  let total = 0
  for (const q of all) {
    const n = q.options.length
    const count = q.options.reduce((v,o,i) => v*(i+1),1)
    const seen = new Set()
    for (let rank=0; rank<count; rank++) {
      // Supply each possible sequence of bounded draws to the app's shuffler.
      let value = rank
      let width = n
      const order = questionOrder(q,() => {
        const pick = value%width
        value = Math.floor(value/width)
        const random = (pick + 0.5)/width
        width--
        return random
      })
      seen.add(order.join(','))
      const selected = order.filter(i => q.correct.includes(i)).reduce((prior,i) => setChoice(q,prior,i),[])
      assert.ok(isRight(q,selected),q.id)
      let winners = 0
      for (let mask=0; mask<2**n; mask++) {
        const subset = order.filter((_,i) => (mask & 2**i) !== 0)
        const expected = subset.length === q.correct.length && q.correct.every(i => subset.includes(i))
        assert.equal(isRight(q,subset),expected,q.id)
        winners += Number(expected)
      }
      assert.equal(winners,1,q.id)
    }
    assert.equal(seen.size,count)
    total += seen.size
  }
  assert.equal(total,1320)
})

test('portfolio filters combine alternatives within a field and intersection across fields', () => {
  const [setup,items] = data('portfolio').split('\n\n')
  const current = columns(setup.split('\n')[0])[1]
  const priorities = setup.match(/priority:(\S+)/)[1].split(',')
  const rows = items.split('\n').slice(1).map(columns)
  const members = iteration => rows.filter(([,type,priority,period]) =>
    priorities.includes(priority) && period === iteration).map(([name]) => name)
  const shown = members(current)
  chosen('portfolio',label => shown.some(item => label.endsWith(item.replace(' ', ', '))))
  assert.deepEqual(members('Summer'),['trips #6'])
  assert.match(cards.portfolio.tip.answer,/trips #6/)
})

test('the earlier alert changes recovery time independently of observed impact', () => {
  const [[impactA,recoveryA],[impactB,recoveryB]] = data('recovery').split('\n').slice(1).map(line => {
    const [impact,alert,restored] = columns(line).slice(1).map(minutes)
    return [restored-impact,restored-alert]
  })
  const delta = (a,b) => (b<a?'fell':'rose')+' by '+Math.abs(b-a)+' min'
  assert.deepEqual(answer('recovery'),['Impact '+delta(impactA,impactB)+' and recovery '+delta(recoveryA,recoveryB)+'.'])
})

test('the map recovery selector precedes the amend and the linked checkout needs a fresh branch', () => {
  const rows = data('lost-ref').split('\n').slice(1)
  const amend = rows.findIndex(line => line.includes('(amend)'))
  assert.match(rows[amend+1],/Full map/)
  const selector = rows[amend+1].split(' ')[1]
  assert.deepEqual(answer('lost-ref').map(code),["git branch rescue '"+selector+"'"])
  assert.ok(cards['lost-ref'].tip.answer.includes('HEAD@{'+(amend+2)+'}'))
  const [base,branch,path] = data('worktree-hotfix').split('\n').map(line => columns(line)[1].split(' ')[0])
  assert.deepEqual(answer('worktree-hotfix').map(code),[['git','worktree','add','-b',branch,path,base].join(' ')])
})

test('the release difference includes both parents of a merge before removing shared history', () => {
  const [graph,pointers] = data('range-read').split('\n\n')
  const parents = new Map(graph.split('\n').slice(1).map(line => {
    const [id,refs] = columns(line)
    return [id,refs === 'none' ? [] : refs.split(' and ')]
  }))
  const reach = id => [id,...parents.get(id).flatMap(reach)]
  const [left,right] = pointers.split('\n').map(line => new Set(reach(line.at(-1))))
  const difference = [...right].filter(id => !left.has(id)).sort()
  assert.deepEqual(answer('range-read')[0].match(/\b[A-Z]\b/g).sort(),difference)
})

test('the job override isolates private network access from compilation', () => {
  const pipeline = parse(data('private-agent'))
  const [compile,probe] = pipeline.jobs
  assert.equal(compile.job,'Compile')
  assert.equal(probe.dependsOn,compile.job)
  assert.equal(probe.job,'Probe')
  assert.match(probe.steps[0].script,/private/)
  const [change] = answer('private-agent')
  assert.match(change,/to the Probe job/)
  Object.assign(probe,parse(code(change)))
  assert.deepEqual(pipeline.jobs.map(j => j.pool || pipeline.pool),[{vmImage:'ubuntu-latest'},'Depot'])
})

test('dispatch needs a default-branch definition and a single Check retry keeps the original build', () => {
  const manual = Object.fromEntries(data('platform').split('\n').map(columns))
  assert.equal(manual.Trigger,'on: workflow_dispatch')
  assert.equal(manual['File on '+manual['Default branch']],'absent')
  assert.ok(answer('platform')[0].includes('on the '+manual['Default branch']+' branch'))
  const checks = Object.fromEntries(data('github-app').split('\n').map(columns))
  assert.match(checks.Package,/depends on Verify/)
  const [config,downstream] = answer('github-app')
  assert.ok(config.includes('run '+checks.Run+' and its original YAML'))
  assert.match(downstream,/Package can run if the retried Verify succeeds/)
})

test('rolling limits round down for unavailability and up for surge', () => {
  const {replicas,strategy} = parse(data('rolling'))
  const {maxUnavailable,maxSurge} = strategy.rollingUpdate
  const toPods = pct => replicas*Number.parseInt(pct,10)/100
  const floor = replicas-Math.floor(toPods(maxUnavailable))
  const ceiling = replicas+Math.ceil(toPods(maxSurge))
  assert.deepEqual(answer('rolling'),['At least '+floor+' available, up to '+ceiling+' total'])
})

test('the flaky record follows the test case and branch, while the Classic migration restores both local details', () => {
  const flaky = Object.fromEntries(data('flaky').split('\n').map(columns))
  chosen('flaky',text => text.includes('same test') && text.endsWith('on '+flaky.Branch))
  const evidence = data('classic')
  const local = minutes(evidence.match(/Monday (\d\d:\d\d)/)[1])
  const offset = Number(evidence.match(/UTC\+(\d+)/)[1])*60
  const start = local-offset
  const minute = (start+1440)%1440
  const cron = [minute%60,Math.floor(minute/60),'*','*',start<0?'Sun':'Mon'].join(' ')
  const [,name,value] = evidence.match(/variable\s+(\w+) = (\w+)/)
  const [variable,schedule] = answer('classic')
  assert.deepEqual(variable.split(tick).filter((_,i) => i%2),[name,value])
  assert.equal(code(schedule),cron)
})

test('the Bicep answer protects a structured value and preserves native caller input', () => {
  chosen('param-secure',text => code(text) === '@secure()' && text.includes('an object containing the list'))
  const [applied] = answer('triage')
  const issue = Object.fromEntries(data('triage').split('\n').map(columns))
  assert.equal(applied,'Apply the '+issue['Existing issue label']+' label to the issue.')
  const [invite] = answer('contract')
  assert.match(data('contract'),/outside collaborator/)
  assert.match(invite,/directly to Timetable with Read/)
  const [review,verify] = answer('multi-cloud')
  assert.match(review,/fares.*production/)
  assert.match(verify,/discovery for signs/)
})

test('the body marker distinguishes both 200 responses with exact case-sensitive matching', () => {
  const [healthy,maintenance] = data('availability').split('\n').map(line => columns(line)[1])
  chosen('availability',text => healthy.includes(code(text)) && !maintenance.includes(code(text)))
})

test('the two namespaces each retain exactly one stream after ConfigMap filtering', () => {
  const config = data('pods')
  const namespaces = config.match(/Namespaces\s+([^\n]+)/)[1].split(', ')
  const records = []
  for (const [,stream,excluded] of config.matchAll(/settings\.(std\w+)\]\s+enabled = true\s+exclude_namespaces = (\[.*\])/g)) {
    const blocked = JSON.parse(excluded)
    for (const ns of namespaces) if (!blocked.includes(ns)) records.push(stream+' from '+ns)
  }
  assert.equal(records.length,2)
  chosen('pods',text => records.every(record => text.includes(record)))
})

test('only an inline relative image resolves to the local repository file', () => {
  const [doc,png] = data('markdown-link').split('\n').slice(1).map(line => columns(line)[0])
  chosen('markdown-link',text => {
    const [,embed,path] = code(text).match(/^(!?)\[Route\]\((.+)\)$/)
    return embed === '!' && posix.resolve('/fork',posix.dirname(doc),path) === '/fork/'+png
  })
})

test('the OpenAPI schema applies the Station reference to every result including an empty array', () => {
  const candidates = labels('api-response').map(text => {
    const op = parse(data('api-response').replace('___',code(text)))
    return op.responses['200'].content['application/json'].schema
  })
  const station = '#/components/schemas/Station'
  chosen('api-response',(_,i) => {
    const schema = candidates[i]
    return schema.type === 'array' && schema.items?.$ref === station && !schema.minItems
  })
  assert.equal(candidates.filter(s => s.contains?.$ref === station).length,1)
  assert.equal(candidates.filter(s => s.prefixItems?.[0]?.$ref === station).length,1)
})

test('the CalVer month comes from publication time in UTC', () => {
  const tags = []
  let previous = code(cards.calver.prompt)
  for (const [,date,time,offset] of data('calver').matchAll(/Release [AB] (\S+) (\S+) UTC(\+\d\d)/g)) {
    const at = new Date(date+'T'+time+':00'+offset+':00')
    const month = at.toISOString().slice(0,7).replace('-','.')
    const counter = previous.startsWith(month+'.') ? Number(previous.split('.')[2])+1 : 0
    previous = month+'.'+counter
    tags.push(previous)
  }
  assert.deepEqual(tags,['2026.02.5','2026.03.0'])
  assert.deepEqual(answer('calver')[0].split(tick).filter((_,i) => i%2),tags)
})

test('report merging is evaluated per task on either side of the 100-file boundary', () => {
  const counts = data('result-merge').split('\n').slice(1).map(line => {
    const [,files,merge] = columns(line)
    return merge === 'true' || Number(files)>100 ? 1 : Number(files)
  })
  assert.deepEqual(counts,[100,1,1])
  assert.deepEqual(answer('result-merge'),[counts.reduce((a,b) => a+b,0)+' runs'])
})

test('matrix cancellation depends on the failing row’s own policy', () => {
  const job = parse(data('matrix-finish')).jobs.check
  assert.ok(job['continue-on-error'].includes('matrix.preview'))
  const rows = job.strategy.matrix.include
  const cancels = name => job.strategy['fail-fast'] && !rows.find(row => row.channel === name).preview
  const expected = [cancels('next'),cancels('stable'),!cancels('next'),!cancels('old'),!cancels('stable')]
  chosen('matrix-finish',(_,i) => expected[i])
})

test('schedule source matters for the cron name and an existing resource lock favors the latest run by default', () => {
  const schedules = data('schedule-shadow')
  const name = schedules.match(/displayName: (\w+)/)[1]
  assert.ok(schedules.includes("variables['Build.CronSchedule.DisplayName'], '"+name+"'"))
  assert.match(schedules,/Pipeline UI\s+Nightly/)
  assert.match(answer('schedule-shadow')[0],/One run.*skipped/)
  const lock = data('ordered-releases')
  assert.match(lock,/lockBehavior\s+omitted/)
  const waiting = [...lock.matchAll(/Run (\d+) +.*waiting/g)].map(([,id]) => Number(id))
  assert.equal(waiting.length,2)
  assert.ok(answer('ordered-releases')[0].startsWith('Only run '+Math.max(...waiting)))
})

test('Bicep batch selection uses the smallest feasible size and conditional indices retain their source positions', () => {
  const [budget,duration,check] = data('batch-math').match(/\d+/g).map(Number)
  const total = Number(cards['batch-math'].prompt.match(/(\d+) instances/)[1])
  const feasible = Array.from({length:total},(_,i) => i+1).filter(n => Math.ceil(total/n)*duration+check <= budget)
  assert.equal(code(answer('batch-math')[0]),'@batchSize('+feasible[0]+')')
  const loop = data('loop-index')
  const stops = parse(loop.match(/stops = (\[.*\])/)[1])
  const skipped = loop.match(/stop != '([^']+)'/)[1]
  const names = stops.flatMap((stop,i) => stop === skipped ? [] : ['desk-'+i+'-'+stop])
  assert.deepEqual(answer('loop-index').map(code),names)
})

test('private repository cloning requires both an effective service entitlement and Read permission', () => {
  const allowed = data('entitlement').split('\n').slice(1).map(columns)
    .filter(([,access,read]) => ['Basic','Basic + Test Plans'].includes(access) && read === 'Allow')
    .map(([name]) => name)
  assert.deepEqual(answer('entitlement'),allowed)
})
