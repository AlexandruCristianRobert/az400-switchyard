import test from 'node:test'
import assert from 'node:assert/strict'
import { parse } from 'yaml'
import { contrasts } from '../src/dialect/examples.mjs'
import { topicBy } from '../src/core/planner.mjs'
import { readYaml } from '../src/pipeline/yaml.mjs'

const sides = ['azure', 'github']
const marker = /‹‹([^‹›\n]+)››/
const index = Object.fromEntries(contrasts.map(pair => [pair.id, pair]))
const fill = (entry, answer = entry.answer) => entry.snippet.replace(marker, () => answer)
// Only the authored examples are parsed here. These are static, offline fixtures.
const pair = id => sides.map(key => parse(fill(index[id][key]), { version: '1.2' }))

test('The four sets each offer six distinct comparisons with matching exam topics and official references', () => {
  const groups = new Map()
  assert.equal(contrasts.length, 24)
  assert.equal(Object.keys(index).length, contrasts.length)
  assert.equal(new Set(contrasts.map(c => c.title)).size, contrasts.length)
  for (const c of contrasts) {
    groups.set(c.group, (groups.get(c.group) || 0) + 1)
    assert.match(c.id, /^[a-z]+(?:-[a-z]+)*$/)
    assert.ok(Object.hasOwn(topicBy, c.topic), c.id)
    for (const copy of [c.title, c.intent, c.rule, c.caution, c.azure.cue, c.github.cue]) {
      assert.ok(copy.trim(), c.id)
    }
    assert.notEqual(c.rule, c.caution)
    for (const key of sides) {
      const { source } = c[key]
      const url = new URL(source.url)
      assert.ok(source.label.trim())
      assert.equal(url.protocol, 'https:')
      assert.equal(url.username + url.password, '')
      if (key === 'azure') {
        assert.equal(url.host, 'learn.microsoft.com')
        assert.match(url.pathname, /^\/en-us\/azure\/devops\/pipelines\//)
      } else if (url.host === 'github.com') {
        assert.equal(url.pathname, '/actions/checkout')
      } else {
        assert.equal(url.host, 'docs.github.com')
        assert.match(url.pathname, /^\/en\/actions\//)
      }
    }
  }
  assert.deepEqual(Object.fromEntries(groups), { Triggers: 6, Jobs: 6, Data: 6, Delivery: 6 })
})

test('All 48 code blanks hide exactly one distinct answer and the visible cues do not repeat it', () => {
  const answers = new Set()
  const snippets = new Set()
  for (const c of contrasts) {
    const visible = [c.title, c.intent, c.azure.cue, c.github.cue, fill(c.azure, ''), fill(c.github, '')]
    for (const key of sides) {
      const entry = c[key]
      const { answer, accept, snippet } = entry
      const context = c.id + ' ' + key
      assert.equal(snippet.match(marker)?.[1], answer, context)
      assert.doesNotMatch(fill(entry, ''), /[‹›]/, context)
      assert.ok(!snippets.has(fill(entry)), context)
      snippets.add(fill(entry))
      assert.ok(!answers.has(answer), context)
      answers.add(answer)
      const word = new RegExp('(^|[^a-z0-9_])' + RegExp.escape(answer) + '(?=$|[^a-z0-9_])', 'i')
      for (const value of visible) assert.doesNotMatch(value, word, context)
      assert.ok(Array.isArray(accept))
      const forms = [answer, ...accept]
      assert.equal(new Set(forms).size, forms.length)
      for (const value of forms) {
        assert.ok(value.length > 0 && value.length <= 40, context)
        assert.equal(value.trim(), value)
        assert.doesNotMatch(value, /[‹›\n\r]/)
        assert.doesNotThrow(() => readYaml(fill(entry, value)), context + ' ' + value)
      }
    }
  }
})

test('Trigger filters preserve the intended branch, path, clock and completion semantics', () => {
  const [ciA, ciG] = pair('main')
  assert.deepEqual(ciA.trigger.branches.include, ['main'])
  assert.deepEqual(ciG.on.push.branches, ['main'])
  const [pathA, pathG] = pair('paths')
  assert.deepEqual(pathA.trigger.paths, { include: ['service/**'], exclude: ['service/examples/**'] })
  assert.deepEqual(pathG.on.push.paths, ['service/**', '!service/examples/**'])
  const [prA, prG] = pair('proposal')
  assert.deepEqual(prA.pr.branches.include, prG.on.pull_request.branches)
  assert.match(index.proposal.caution, /Azure Repos Git.*branch policy/)
  const [clockA, clockG] = pair('weekday')
  assert.equal(clockA.schedules[0].always, true)
  assert.equal(clockA.schedules[0].cron, '17 5 * * 1-5')
  assert.equal(clockG.on.schedule[0].cron, clockA.schedules[0].cron)
  const [manualA, manualG] = pair('picker')
  const input = manualG.on.workflow_dispatch.inputs.lane
  assert.equal(input.type, 'choice')
  assert.deepEqual(input.options, manualA.parameters[0].values)
  assert.equal(input.default, manualA.parameters[0].default)
  assert.ok(input.options.includes(input.default))
  const [upA, upG] = pair('upstream')
  const producer = upA.resources.pipelines[0]
  assert.equal(upA.trigger, 'none')
  assert.equal(producer.trigger, true)
  assert.deepEqual(upG.on.workflow_run, { workflows: [producer.source], types: ['completed'] })
  assert.match(index.upstream.caution, /conclusion/)
})

test('The job comparisons put dependencies and limits on jobs while preserving step success and cancellation rules', () => {
  const [joinA, joinG] = pair('join')
  assert.deepEqual(joinA[0].dependsOn, ['Unit', 'Smoke'])
  assert.deepEqual(joinA[0].dependsOn, joinG.Assemble.needs)
  const [imageA, imageG] = pair('runner')
  assert.equal(imageA.pool.vmImage, 'ubuntu-latest')
  assert.equal(imageG['runs-on'], imageA.pool.vmImage)
  const [matrixA, matrixG] = pair('capacity')
  assert.equal(matrixA.strategy.maxParallel, 2)
  assert.equal(matrixG.strategy['max-parallel'], 2)
  assert.deepEqual(Object.values(matrixA.strategy.matrix).map(x => x.suite), matrixG.strategy.matrix.suite)
  const [timeA, timeG] = pair('deadline')
  assert.equal(timeA[0].timeoutInMinutes, 15)
  assert.equal(timeG.Smoke['timeout-minutes'], 15)
  const [guardA, guardG] = pair('guard')
  assert.equal(guardA[0].condition.replace(/\s+/g, ''), "and(succeeded(),eq(variables['Build.SourceBranch'],'refs/heads/main'))")
  assert.equal(guardG[0].if, "github.ref == 'refs/heads/main'")
  const [cleanupA, cleanupG] = pair('cleanup')
  assert.equal(cleanupA[0].condition, 'not(canceled())')
  assert.equal(cleanupG[0].if, '${{ !cancelled() }}')
})

test('Form values and secrets stay in the step environment. No example interpolates secrets in commands', () => {
  const [laneA, laneG] = pair('parameter')
  assert.equal(laneA[0].env.LANE, '${{ parameters.lane }}')
  assert.equal(laneG[0].env.LANE, '${{ inputs.lane }}')
  const [secretA, secretG] = pair('secret')
  assert.deepEqual(secretA, [{ bash: './verify-receipt', env: { RECEIPT_TOKEN: '$(proofKey)' } }])
  assert.deepEqual(secretG, [{ run: './verify-receipt', env: { RECEIPT_TOKEN: '${{ secrets.PROOF_KEY }}' } }])
  for (const c of contrasts) for (const key of sides) {
    assert.doesNotMatch(fill(c[key]), /(?:bash|script|run|inlineScript):.*(?:\$\{\{|\$\(proofKey\)|RECEIPT_TOKEN)/i)
  }
})

test('The result crosses the right step and job boundaries, and workspace names retain their platform syntax', () => {
  const [emitA, emitG] = pair('emit')
  assert.equal(emitA[0].name, 'emit')
  assert.match(emitA[0].bash, /##vso\[task\.setvariable variable=ok;isOutput=true\]yes/)
  assert.equal(emitG[0].id, 'emit')
  assert.equal(emitG[0].run, 'echo "ok=yes" >> "$GITHUB_OUTPUT"')
  const [consumeA, consumeG] = pair('consume')
  assert.equal(consumeA.variables.verdict, "$[ dependencies.QA.outputs['emit.ok'] ]")
  assert.equal(consumeG.env.VERDICT, '${{ needs.QA.outputs.ok }}')
  const [dirA, dirG] = pair('workspace')
  assert.equal(dirA[0].bash, 'echo "$(Pipeline.Workspace)"')
  assert.equal(dirG[0].run, 'echo "$GITHUB_WORKSPACE"')
  assert.ok(index.workspace.azure.accept.includes('Agent.BuildDirectory'))
})

test('An artifact keeps its name across jobs and all external GitHub actions use full commit references', () => {
  const [saveA, saveG] = pair('publish')
  const [getA, getG] = pair('fetch')
  assert.deepEqual(saveA, [{ publish: 'dist', artifact: 'tickets' }])
  assert.deepEqual(getA, [{ download: 'current', artifact: saveA[0].artifact }])
  assert.deepEqual(saveG[0].with, { path: saveA[0].publish, name: saveA[0].artifact })
  assert.deepEqual(getG[0].with, { name: saveA[0].artifact })
  assert.match(saveG[0].uses, /^actions\/upload-artifact@[0-9a-f]{40}$/)
  assert.match(getG[0].uses, /^actions\/download-artifact@[0-9a-f]{40}$/)
  const [gitA, gitG] = pair('checkout')
  assert.equal(gitA[0].fetchDepth, 0)
  assert.equal(gitG[0].with['fetch-depth'], 0)
  assert.match(gitG[0].uses, /^actions\/checkout@[0-9a-f]{40}$/)
  const [sharedA, sharedG] = pair('reuse')
  assert.deepEqual(sharedA.jobs[0].parameters, { suite: 'tickets' })
  assert.deepEqual(sharedG.jobs.verify, { uses: './.github/workflows/test.yml', with: sharedA.jobs[0].parameters })
})

test('Environment, queue and identity controls use different provider scopes', () => {
  const [envA, envG] = pair('target')
  assert.equal(Object.keys(envA[0])[0], 'deployment')
  assert.ok(envA[0].strategy.runOnce.deploy.steps.length)
  assert.equal(envA[0].environment, envG.environment.name)
  const [lockA, lockG] = pair('queue')
  assert.equal(lockA.lockBehavior, 'sequential')
  assert.deepEqual(lockG.concurrency, { group: 'ticket-prod', queue: 'max' })
  const [signA, signG] = pair('identity')
  assert.equal(signA[0].task, 'AzureCLI@2')
  assert.equal(signA[0].inputs.azureSubscription, 'rail-federated')
  assert.ok(index.identity.azure.accept.includes('connectedServiceNameARM'))
  assert.deepEqual(signG.permissions, { 'id-token': 'write' })
})
