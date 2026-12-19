import test from 'node:test'
import assert from 'node:assert/strict'
import { parse as parseYaml } from 'yaml'
import { incidents } from '../src/incidents/index.mjs'

const topics = [
  '1.1', '1.2', '1.3', '2.1', '2.2',
  '3.1', '3.2', '3.3', '3.4', '3.5', '3.6', '3.7', '3.8', '3.9',
  '4.1', '4.2', '4.3', '5.1', '5.2',
]

function distinct(items, message) {
  assert.equal(new Set(items).size, items.length, message)
}

function readable(text, label) {
  assert.equal(typeof text, 'string', label)
  assert.ok(text.trim().length, label)
  assert.equal(text, text.trim(), label)
  assert.doesNotMatch(text, /\r|\uFFFD|\b(?:TBD|FIXME|TODO)\b|```|(?:^|\s)\*\*\w/u, label)
}

function checkDecision(decision) {
  const { prompt, choices, correct } = decision
  readable(prompt, 'question')
  assert.equal(choices.length, 3, prompt)
  assert.ok(Number.isInteger(correct) && choices[correct], prompt)
  distinct(choices.map(c => c.label), 'each action is distinct')
  distinct(choices.map(c => c.feedback), 'explain each action separately')
  for (const { label, feedback } of choices) {
    readable(label, 'choice')
    readable(feedback, label)
    assert.ok(feedback.length > 30, 'give the learner a reason for ' + label)
  }
}

test('one investigation per topic, with unique stories and prompts', () => {
  assert.deepEqual(incidents.map(i => i.id).sort(), topics)
  distinct(incidents.map(i => i.title), 'titles')
  distinct(incidents.map(i => i.rule), 'takeaways')
  distinct(incidents.flatMap(i => [...i.steps, i.recall, i.transfer].map(d => d.prompt)), 'prompts')
  distinct(incidents.flatMap(i => i.evidence.map(e => e.body)), 'exhibits')
})

for (const incident of incidents) {
  const { id, title, primer, evidence, steps, recall, transfer, sources } = incident
  test(id + ' ' + title, async t => {
    await t.test('introduces the principle and sets a concrete objective', () => {
      for (const field of ['title', 'brief', 'stakes', 'rule']) readable(incident[field], field)
      for (const field of ['title', 'text', 'example', 'why']) readable(primer[field], field)
    })

    await t.test('every decision has evidence and there is a fourth exhibit', () => {
      assert.equal(steps.length, 3)
      assert.equal(evidence.length, 4)
      distinct(evidence.map(e => e.id), 'evidence identifiers')
      distinct(evidence.map(e => e.label), 'evidence labels')
      distinct(steps.map(s => s.evidence), 'identify a different exhibit each time')
      for (const exhibit of evidence) {
        assert.match(exhibit.id, /^[a-z]$/)
        for (const field of ['label', 'caption', 'body']) readable(exhibit[field], field)
        assert.match(exhibit.body, /\n/, exhibit.label)
      }
      for (const step of steps) {
        checkDecision(step)
        assert.ok(evidence.some(e => e.id === step.evidence), step.prompt)
        for (const field of ['hint', 'clue', 'outcome']) readable(step[field], field)
        distinct([step.clue, step.hint, step.outcome, step.choices[step.correct].feedback], step.prompt)
      }
    })

    await t.test('teach-back and transfer can stand alone', () => {
      readable(recall.prompt, 'recall')
      readable(recall.model, 'model')
      assert.equal(recall.points.length, 3)
      distinct(recall.points, 'rubric')
      for (const point of recall.points) readable(point, 'rubric point')
      checkDecision(transfer)
      readable(transfer.exhibit, 'transfer scenario')
      assert.match(transfer.exhibit, /\n/)
      assert.ok(!evidence.some(e => e.body === transfer.exhibit))
    })

    await t.test('direct references point to primary technical sources', () => {
      assert.ok(sources.length >= 2)
      distinct(sources.map(s => s.url), 'source links')
      for (const { label, url } of sources) {
        readable(label, 'source')
        const link = new URL(url)
        assert.equal(link.protocol, 'https:')
        const hosts = ['learn.microsoft.com', 'docs.github.com', 'github.com', 'git-scm.com', 'semver.org']
        assert.ok(hosts.includes(link.hostname), url)
        assert.ok(link.pathname.length > 1 || link.hostname === 'semver.org', url)
        assert.doesNotMatch(url, /(?:[?&]utm_|\/search\?|turn\d+(?:view|search)\d+)/)
      }
    })
  })
}

// Check the evidence/action pairs independently of their position in the UI.
// The last entry for each topic checks the changed constraint in its transfer.
const expected = {
  '1.1': [
    [/PR title/, /Related to AB#614.*description/],
    [/608 must finish/, /Predecessor/],
    [/Test Case 922/, /Tested By/],
    /links and keeps its current state/,
  ],
  '1.2': [
    [/01 Jun/, /Lead 120 hours, cycle 72 hours/],
    [/Development\s+5/, /Review gained 11/],
    [/midnight three days ago/, /ChangedDate\] < @Today - 3/],
    /^144 hours/,
  ],
  '1.3': [
    [/changelog:/, /^labels: \['passenger'\]$/],
    [/release\.prerelease/, /'published' && !release\.prerelease/],
    [/X-GitHub-Delivery/, /delivery ID.*2xx/],
    /^action == 'published'$/,
  ],
  '2.1': [
    [/c716ef0/, /cherry-pick c716ef0/],
    [/two approvals/, /Dismiss stale approvals/],
    [/checks_requested/, /pull_request, merge_group/],
    /latest reviewable push/,
  ],
  '2.2': [
    [/1b03a0d/, /--source=1b03a0d -- text\/fr\.yml/],
    [/e2750d2/, /tag -a print-7.*e2750d2/],
    [/\.psd originals/, /git lfs track.*\.gitattributes/],
    /git revert 45ab012/,
  ],
  '3.1': [
    [/Maps@Release/, /Promote.*4\.2\.1.*@Release/],
    [/upstream only/, /Collaborator/],
    [/drawShuttle/, /2\.9\.0/],
    /3\.0\.0/,
  ],
  '3.2': [
    [/legacy adapter/, /failTaskOnFailedTests: true/],
    [/exit 1/, /succeededOrFailed\(\)/],
    [/SeatCI\/codecoverage/, /Require.*SeatCI\/codecoverage/],
    /failTaskOnMissingResultsFile: true/,
  ],
  '3.3': [
    [/private route/, /in Loft/],
    [/LabelKit=4/, /LabelKit -equals 4/],
    [/waiting for parallelism/, /self-hosted parallel jobs to two/],
    /self-hosted, linux, kit4/,
  ],
  '3.4': [
    [/offers\/winter\/pass\.json/, /'shop\/\*\*', 'offers\/\*\*'/],
    [/06:24:08/, /\[Pack, Validate\]/],
    [/isOutput=true/, /^and\(succeeded\(\).*Validate\.outputs\['verdict\.allow'\]/],
    /stageDependencies\.Shop\.Validate\.outputs\['verdict\.allow'\]/,
  ],
  '3.5': [
    [/one request in twenty/, /weighted canary/],
    [/latest, lab/, /^planner--r18=95 planner--r19=5$/],
    [/trial error rate/, /Return traffic to r18/],
    /260 more requests/,
  ],
  '3.6': [
    [/alpine-sample/, /deployment slot setting/],
    [/paused before routing/, /--action reset/],
    [/TravelDesk/, /^TravelDesk 100%, default 0%$/],
    /Swap staging into production/,
  ],
  '3.7': [
    [/rg-boxoffice-live/, /review a new what-if/],
    [/fixed subscription/, /Azure Deployment Environments/],
    [/no writes/, /^Audit$/],
    /^ApplyAndMonitor$/,
  ],
  '3.8': [
    [/npm_config_cache/, /Agent.OS\)" \| package-lock\.json$/],
    [/run 412/, /download: current/],
    [/at least 90 days/, /90-day lease/],
    /Drop the npm cache/,
  ],
  '3.9': [
    [/alpineslides/, /resourceGroup\('rg-photo'\)/],
    [/output serviceUrl/, /: resize\.outputs\.serviceUrl$/],
    [/param layout/, /@allowed\(\['wall', 'desk'\]\)/],
    /resourceGroup\(photoSubscription, 'rg-photo'\)/,
  ],
  '4.1': [
    [/both deleted/, /one user-assigned identity/],
    [/AuthorizationPermissionMismatch/, /Blob Data Reader on the narration container/],
    [/assign and close issues/, /Triage/],
    /system-assigned identity/,
  ],
  '4.2': [
    [/Request OIDC token/, /id-token: write/],
    [/repo:switchyard@72/, /@72\/vouchers@408:environment:Prod/],
    [/Get secret value/, /Secrets User/],
    /standard input/,
  ],
  '4.3': [
    [/Apache-2\.0/, /severity: high\nallow-licenses: MIT, Apache-2\.0/],
    [/reviewed GitHub advisory/, /Dependabot alerts/],
    [/base image/, /Defender for Cloud/],
    /push protection/,
  ],
  '5.1': [
    [/Back soon/, /content .*Departures ready/],
    [/Action groups\s+none/, /Attach an action group/],
    [/Sunday 01:00/, /suppression.*rule ID/],
    /Apply the backup action group/,
  ],
  '5.2': [
    [/last 30 minutes/, /^AppRequests\n\| where TimeGenerated >= ago\(30m\)/],
    [/Sort largest P95/, /percentile\(DurationMs, 95\) by Name\n\| order by P95 desc/],
    [/r9\s+2870/, /seat-store at 2,410/],
    /OperationId == 'op72'/,
  ],
}

for (const incident of incidents) {
  test(incident.id + ' accepts the supported decisions and the changed constraint', () => {
    const rules = expected[incident.id]
    for (const [n, step] of [...incident.steps, incident.transfer].entries()) {
      if (n < 3) {
        const matches = incident.evidence.filter(e => rules[n][0].test(e.body))
        assert.deepEqual(matches.map(e => e.id), [step.evidence], step.prompt)
      }
      const pattern = n < 3 ? rules[n][1] : rules[n]
      const accepted = step.choices.filter(c => pattern.test(c.label))
      assert.deepEqual(accepted, [step.choices[step.correct]], step.prompt)
    }
  })
}

test('no exhibit or answer position consistently rewards guessing', () => {
  const decisions = incidents.flatMap(i => [...i.steps, i.transfer])
  const counts = (values, keys) => keys.map(k => values.filter(v => v === k).length)
  for (const n of [0, 1, 2]) {
    const evidence = counts(incidents.map(i => i.steps[n].evidence), ['a', 'b', 'c', 'd'])
    assert.ok(evidence.every(number => number >= 3 && number <= 7), evidence.join(','))
  }
  const positions = counts(decisions.map(d => d.correct), [0, 1, 2])
  assert.ok(Math.max(...positions) - Math.min(...positions) <= 6)
  const longest = decisions.filter(d => d.choices.every((option, n) =>
    n === d.correct || option.label.length < d.choices[d.correct].label.length
  ))
  assert.ok(longest.length < decisions.length * 0.4)
})

function caseStudy(id) {
  const incident = incidents.find(i => i.id === id)
  const exhibit = n => incident.evidence.find(e => e.id === incident.steps[n].evidence).body
  const answer = n => {
    const d = incident.steps[n] || incident.transfer
    return d.choices[d.correct].label
  }
  return { incident, exhibit, answer }
}

test('the refund clocks include waiting and the closed interval after reactivation', () => {
  const { incident, exhibit, answer } = caseStudy('1.2')
  const hours = body => [...body.matchAll(/(\d+) Jun (\d+):00/g)].map(([, d, h]) => Number(d) * 24 + Number(h))
  const [created, started, , done] = hours(exhibit(0))
  assert.equal(answer(0), 'Lead ' + (done - created) + ' hours, cycle ' + (done - started) + ' hours')
  const reopened = hours(incident.transfer.exhibit)
  assert.equal(Number.parseInt(answer(3)), reopened.at(-1) - reopened[0])
})

test('the coverage status needs one more covered line at the stated threshold', () => {
  const { incident, exhibit } = caseStudy('3.2')
  const data = exhibit(2)
  const [, covered, total] = data.match(/(\d+) of (\d+) covered/)
  const [, percent] = data.match(/target: (\d+)%/)
  const minimum = Math.ceil(Number(total) * Number(percent) / 100)
  assert.equal(minimum - Number(covered), 1)
  assert.ok(incident.steps[2].outcome.includes(minimum + ' of the ' + total))
})

test('the fare changes match the path rule, and the same output crosses stages', () => {
  const { exhibit, answer } = caseStudy('3.4')
  const [, path] = exhibit(0).match(/changed\s+(\S+)/)
  const paths = [...answer(0).matchAll(/'([^']+)\/\*\*'/g)].map(m => m[1] + '/')
  const queues = file => paths.some(prefix => file.startsWith(prefix))
  assert.ok(queues(path) && queues('shop/page.yml') && !queues('docs/fare.md'))
  const [, job] = exhibit(2).match(/- job: (\w+)/)
  const [, name] = exhibit(2).match(/name: (\w+)/)
  const [, variable] = exhibit(2).match(/variable=(\w+);isOutput=true/)
  const key = job + ".outputs['" + name + '.' + variable + "']"
  assert.ok(answer(2).includes('dependencies.' + key))
  assert.equal(answer(3), 'stageDependencies.Shop.' + key)
})

test('traffic weights, aggregate errors and the canary stop criterion agree', () => {
  const { incident, exhibit, answer } = caseStudy('3.5')
  const weights = [...answer(1).matchAll(/=(\d+)/g)].map(m => Number(m[1]))
  assert.equal(weights.reduce((a, b) => a + b), 100)
  const rows = [...exhibit(2).matchAll(/planner--r(\d+)\s+([\d,]+)\s+(\d+)/g)]
    .map(([, revision, count, errors]) => ({ revision, count: Number(count.replaceAll(',', '')), errors: Number(errors) }))
  const [baseline, trial] = rows
  const all = baseline.count + trial.count
  assert.equal(100 * trial.count / all, weights[1])
  const overall = 100 * (baseline.errors + trial.errors) / all
  const rate = 100 * trial.errors / trial.count
  const threshold = Number(exhibit(2).match(/Over (\d+)%/)[1])
  assert.ok(overall < threshold && rate > threshold)
  assert.ok(incident.evidence.some(e => e.body.includes(overall + '%')))
  assert.ok(answer(2).includes('to r' + baseline.revision))
  const numbers = incident.transfer.exhibit.match(/\d+/g).map(Number)
  assert.ok(answer(3).includes(String(numbers[2] - numbers[0])))
})

test('the trusted workload is exactly the presented job subject', () => {
  const { exhibit, answer } = caseStudy('4.2')
  const subjects = [...exhibit(1).matchAll(/^sub\s+(\S+)$/gm)].map(m => m[1])
  assert.equal(subjects.length, 2)
  assert.equal(subjects[0], answer(1))
  assert.notEqual(subjects[1], answer(1))
})

test('trace attribution checks the direct parent within the selected operation', () => {
  const { exhibit, answer } = caseStudy('5.2')
  const [requestTable, dependencies] = exhibit(2).split('AppDependencies')
  const [, operation, parent] = requestTable.match(/GET \/seats\s+(\S+)\s+(\S+)/)
  const direct = dependencies.trim().split('\n').slice(1).map(row => row.split(/\s+/))
    .filter(([, op, id]) => op === operation && id === parent)
    .sort((a, b) => Number(b[3]) - Number(a[3]))
  assert.equal(direct.length, 2)
  assert.equal(answer(2), direct[0][0] + ' at ' + Number(direct[0][3]).toLocaleString('en-US') + ' ms')
  assert.ok(answer(3).includes(operation))
})

test('YAML excerpts and candidate edits preserve the expected mapping and sequence shapes', () => {
  const section = (id, step, start) => {
    const body = caseStudy(id).exhibit(step)
    const offset = body.indexOf(start)
    assert.ok(offset >= 0, id + ' is missing the excerpt beginning ' + start)
    return body.slice(offset).split('\n\n')[0]
  }
  const checkChoices = (id, step, inspect) => {
    const { incident } = caseStudy(id)
    const decision = incident.steps[step] || incident.transfer
    for (const { label } of decision.choices) inspect(label)
  }

  const notes = parseYaml(section('1.3', 0, 'changelog:'))
  assert.deepEqual(notes.changelog.categories[1].labels, ['*'])
  checkChoices('1.3', 0, text => assert.ok(Array.isArray(parseYaml(text).labels)))
  const checks = parseYaml(section('2.1', 2, 'name: Verify'))
  assert.deepEqual(checks.on, ['pull_request'])
  checkChoices('2.1', 2, text => assert.ok(parseYaml(text).on.includes('pull_request')))

  const [results] = parseYaml(section('3.2', 0, '- task:'))
  assert.equal(results.inputs.testResultsFormat, 'JUnit')
  checkChoices('3.2', 0, text => assert.equal(Object.values(parseYaml(text))[0], true))
  checkChoices('3.2', 1, text => assert.ok(parseYaml(text).condition))
  const coverage = parseYaml(section('3.2', 2, 'coverage:'))
  assert.equal(coverage.coverage.status.diff.target, '85%')
  const printPool = parseYaml(section('3.3', 1, 'pool:')).pool
  assert.equal(printPool.demands.length, 2)
  assert.equal(parseYaml(caseStudy('3.3').incident.primer.example).pool.name, 'Office')
  checkChoices('3.3', 3, text => assert.equal(parseYaml(text)['runs-on'].length, 3))

  const { incident: fare, answer } = caseStudy('3.4')
  const stages = parseYaml('stages:\n' + fare.transfer.exhibit).stages
  assert.equal(stages[1].dependsOn, stages[0].stage)
  assert.equal(parseYaml(fare.primer.example)[0].condition,
    "and(succeeded(), eq(dependencies.Test.outputs['check.send'], 'yes'))")
  assert.deepEqual(parseYaml(section('3.4', 0, 'trigger:')).trigger.branches.include, ['main'])
  checkChoices('3.4', 0, text => assert.equal(parseYaml(text).include.length, 2))
  checkChoices('3.4', 1, text => assert.ok(Array.isArray(parseYaml(text).dependsOn)))
  const [producer] = parseYaml(section('3.4', 2, '- job: Validate'))
  assert.equal(producer.steps[0].name, 'verdict')
  const header = section('3.4', 1, '- job: Publish').replace('dependsOn: Pack', answer(1))
  checkChoices('3.4', 2, text => {
    const [job] = parseYaml(header + '\n  condition: ' + text)
    assert.equal(job.condition, text)
    assert.deepEqual(job.dependsOn, ['Pack', 'Validate'])
  })
  checkChoices('3.8', 0, text => assert.equal(parseYaml('key: ' + text).key, text))
  const job = parseYaml(section('4.2', 0, 'jobs:')).jobs.export
  assert.equal(job.permissions.contents, 'read')
  checkChoices('4.2', 0, text => assert.equal(Object.values(parseYaml(text))[0], 'write'))
  checkChoices('4.3', 0, text => assert.ok(parseYaml(text)['allow-licenses'].includes('MIT')))
})
