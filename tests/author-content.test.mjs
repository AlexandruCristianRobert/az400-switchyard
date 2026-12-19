import test from 'node:test'
import assert from 'node:assert/strict'
import { parse, stringify } from 'yaml'
import { readYaml } from '../src/pipeline/yaml.mjs'
import { workshops } from '../src/author/menu.mjs'
import { exercises } from '../src/author/content.mjs'
import { check } from '../src/author/check.mjs'
import { topicBy } from '../src/core/planner.mjs'

const byId = Object.fromEntries(exercises.map(x => [x.id, x]))
const phases = ['guided', 'independent']

function pass(id, phase, yaml) {
  const result = check(id, phase, yaml)
  assert.deepEqual(result, { passed: true, errors: [] }, id + ' ' + phase + ' — ' + JSON.stringify(result) + '\n' + yaml)
}
function reject(id, phase, yaml, pattern, line) {
  const result = check(id, phase, yaml)
  const context = id + ' ' + phase + ' ' + JSON.stringify(result) + '\n' + String(yaml).slice(0, 360)
  assert.equal(result.passed, false, context)
  assert.equal(result.errors.length, 1, context)
  const error = result.errors[0]
  assert.ok(Number.isInteger(error.line) && error.line >= 1, context)
  if (typeof yaml === 'string') assert.ok(error.line <= yaml.split(/\r\n?|\n/).length, context)
  assert.equal(typeof error.message, 'string', context)
  assert.ok(error.message.trim().length > 5, context)
  if (pattern) assert.match(error.message, pattern, context)
  if (line) assert.equal(error.line, line, context)
}
function edit(id, phase, from, to) {
  const text = byId[id][phase].solution
  assert.ok(text.includes(from), 'Missing fixture in ' + id + ' ' + phase + ' — ' + from)
  return text.replace(from, () => to)
}
function wrong(id, phase, from, to, pattern, line) {
  reject(id, phase, edit(id, phase, from, to), pattern, line)
}

test('The short writing index, source links and three subgoals per example agree', () => {
  assert.equal(exercises.length, 10)
  assert.equal(Object.keys(byId).length, workshops.length)
  assert.equal(exercises.filter(x => x.platform === 'GitHub Actions').length, 3)
  assert.equal(workshops.reduce((sum, item) => sum + item.minutes, 0), 105)
  for (const [i, lesson] of exercises.entries()) {
    const { id, title, topic, platform, minutes, brief, example, guided, independent, rule, sources } = lesson
    assert.deepEqual({ id, title, topic, platform, minutes }, workshops[i])
    assert.match(id, /^[a-z]+(?:-[a-z]+)*$/)
    assert.ok(Object.hasOwn(topicBy, topic))
    assert.ok(brief.length && rule.length)
    assert.equal(example.walk.length, 3)
    const lines = example.solution.split('\n')
    assert.deepEqual(example.walk.flatMap(w => w.lines), lines.map((_, n) => n + 1))
    for (const step of example.walk) assert.ok(step.title.length && step.body.length)
    assert.ok(readYaml(example.solution))
    assert.ok(guided.starter.trim())
    assert.equal(independent.starter, '')
    assert.notEqual(guided.task, independent.task)
    for (const task of [guided, independent]) {
      assert.equal(new Set(task.hints).size, 2)
      assert.ok(task.hints.every(x => x.length > 10))
      assert.ok(task.solution.split('\n').length <= 10)
      assert.ok(task.task.length > 35)
    }
    assert.ok(sources.length >= 2)
    assert.equal(new Set(sources.map(x => x.url)).size, sources.length)
    for (const ref of sources) {
      const url = new URL(ref.url)
      assert.equal(url.protocol, 'https:')
      assert.ok(['learn.microsoft.com', 'docs.github.com'].includes(url.host))
      assert.ok(ref.label.trim())
    }
    for (const text of [brief, rule, guided.task, independent.task, ...guided.hints, ...independent.hints,
      ...example.walk.map(step => step.body)]) {
      assert.equal(text.split(String.fromCharCode(96)).length % 2, 1, text)
    }
  }
})

// All object round trips below use the trusted author solutions only.
// Learner input always goes through the bounded line-aware reader in check.mjs.
for (const lesson of exercises) {
  const { id, title } = lesson
  test(title + ' accepts alternative formatting and requires the new scenario', () => {
    for (const phase of phases) {
      const { starter, solution } = lesson[phase]
      pass(id, phase, solution)
      pass(id, phase, '\uFEFF# Notes\r\n---\r\n' + solution.replaceAll('\n', '\r\n') + '\r\n...\r\n')
      pass(id, phase, JSON.stringify(parse(solution)))
      for (const [collectionStyle, defaultStringType] of [['flow', 'QUOTE_SINGLE'], ['block', 'QUOTE_DOUBLE']])
        pass(id, phase, stringify(parse(solution), { indent: 4, collectionStyle, defaultStringType, lineWidth: 0 }))
      reject(id, phase, starter)
      reject(id, phase, lesson.example.solution)
      reject(id, phase, lesson[phase === 'guided' ? 'independent' : 'guided'].solution)
      reject(id, phase, solution + '\nextra: setting')
      reject(id, phase, solution + '\n---\n' + solution, /document/)
    }
  })
}

test('Agent demands can change order and case but must check one exact value and one presence', () => {
  pass('pool', 'independent', 'pool: {demands: [receipttools, networkzone -equals FINANCE], name: RefundAgents}')
  wrong('pool', 'guided', 'name: SeatBuilders', 'vmImage: ubuntu-latest', /private pool/, 2)
  wrong('pool', 'guided', 'Agent.OS -equals Linux', 'Agent.OS', /-equals/, 4)
  wrong('pool', 'guided', 'TicketSDK', 'TicketSDK -equals v2', /presence/, 5)
  wrong('pool', 'independent', 'NetworkZone -equals finance', '$(NetworkZone) -equals finance', /-equals/, 4)
  wrong('pool', 'independent', 'ReceiptTools', 'NetworkZone -equals finance', /exactly once/, 5)
  reject('pool', 'guided', byId.pool.guided.starter, /under demands/, 3)
})

test('Independent GitHub job dependencies form a set, while self-hosted stays first', () => {
  pass('gh-join', 'independent',
    'seal:\n  steps: [{run: "echo seal-refunds"}]\n  runs-on:\n    labels: [SELF-HOSTED, Refund-SDK, arm64, Linux]\n  needs: [smoke, scan, build]')
  wrong('gh-join', 'guided', 'needs', 'dependsOn', /GitHub Actions/, 2)
  wrong('gh-join', 'guided', 'self-hosted, linux', 'linux, self-hosted', /first/, 3)
  wrong('gh-join', 'guided', 'ticket-sdk', 'linux', /exactly once/, 3)
  wrong('gh-join', 'independent', 'build, scan, smoke', 'build, smoke', /prerequisite|must succeed/, 2)
  wrong('gh-join', 'independent', 'run: echo', 'script: echo', /GitHub Actions/, 5)
  wrong('gh-join', 'independent', 'echo seal-refunds', 'echo seal-refunds\necho: ignored', /belong/, 6)
  wrong('gh-join', 'independent', 'echo seal-refunds', 'echo seal-refunds && echo more', /single rehearsal/, 5)
})

test('A step template requires its discriminator, declared names and native YAML values', () => {
  pass('template', 'independent',
    'steps: [{template: ./templates/gate.yml, parameters: {attempts: 2, enforce: true, suite: "refunds"}}]')
  wrong('template', 'guided', 'parameters:', 'with:', /parameters/, 3)
  wrong('template', 'guided', 'includeLoad: false', 'includeLoad: "false"', /Boolean/, 5)
  wrong('template', 'independent', 'attempts: 2', 'attempts: "2"', /number/, 6)
  wrong('template', 'independent', 'enforce: true', 'enforce: false', /requested value/, 5)
  reject('template', 'guided',
    'steps:\n- parameters: {service: tickets, includeLoad: false}\n  template: templates/test.yml', /first property/, 2)
})

test('A reusable GitHub workflow stays at job level and on the caller commit', () => {
  pass('gh-call', 'guided',
    'jobs: {inspect: {with: {extended: false, module: seats}, uses: "$/.github/workflows/inspect.yml"}}')
  wrong('gh-call', 'guided', 'inspect.yml', 'inspect.yml@main', /suffix/, 3)
  wrong('gh-call', 'guided', 'uses:', 'runs-on: linux\n    uses:', /runners/, 3)
  wrong('gh-call', 'independent', 'uses:', 'secrets: inherit\n    uses:', /no secrets/, 3)
  wrong('gh-call', 'independent', 'with:', 'parameters:', /under with/, 4)
  wrong('gh-call', 'independent', 'shards: 3', 'shards: "3"', /number/, 6)
})

test('Ordered groups and a locked setting must be independent list entries', () => {
  pass('groups', 'guided', 'variables: [{group: TicketShared}, {name: releaseRing, readonly: yes, value: staff}]')
  reject('groups', 'guided', 'variables: {group: TicketShared, releaseRing: staff}', /list/, 1)
  wrong('groups', 'guided', 'readonly: true', 'readonly: false', /Lock/, 5)
  wrong('groups', 'independent', 'RailShared\n- group: RefundShared', 'RefundShared\n- group: RailShared', /order/, 2)
  wrong('groups', 'independent', 'name: deployRegion\n  value: northeurope', 'value: northeurope\n  name: deployRegion', /first property/, 4)
})

test('Completion filters distinguish push CI, the resource alias, the source and wildcard exclusions', () => {
  pass('upstream', 'guided',
    'resources:\n  pipelines:\n  - pipeline: ticketBuild\n    trigger: {enabled: true, branches: [refs/heads/main]}\n    source: Tickets-CI\ntrigger: "none"')
  pass('upstream', 'independent',
    'trigger: none\nresources:\n  pipelines:\n  - pipeline: refundBuild\n    source: Refunds-CI\n    trigger:\n      branches:\n        exclude: [refs/heads/hotfix/demo]\n        include:\n        - refs/heads/hotfix/*\n        - refs/heads/main')
  wrong('upstream', 'guided', 'trigger: none', 'trigger: [main]', /push CI/, 1)
  wrong('upstream', 'guided', 'pipeline: ticketBuild', 'pipeline: Tickets-CI', /alias/, 4)
  wrong('upstream', 'guided', '    trigger:', '    branch: refs/heads/main\n    trigger:', /default version/, 6)
  wrong('upstream', 'guided', '      branches:', '      enabled: false\n      branches:', /enabled/, 7)
  wrong('upstream', 'independent', '\n        exclude: [refs/heads/hotfix/demo]', '', /exclusion/, 7)
  wrong('upstream', 'independent', 'refs/heads/hotfix/*', 'refs/heads/*', /full refs/, 8)
  wrong('upstream', 'independent', 'refs/heads/hotfix/demo', 'refs/heads/demo', /demo branch/, 9)
  wrong('upstream', 'independent', '  - pipeline: refundBuild\n    source: Refunds-CI', '  - source: Refunds-CI\n    pipeline: refundBuild', /first property/, 4)
})

test('Artifacts preserve producer, step order and relative file filters', () => {
  pass('download', 'independent',
    'steps:\n  - download: current\n    artifact: audit\n  - download: refundBuild\n    patterns: |\n      linux/**/*.zip\n    artifact: service')
  wrong('download', 'guided', 'ticketBuild', 'Tickets-CI', /resource alias/, 2)
  wrong('download', 'guided', "'**/*.json'", '**/*.json', /Quote/, 4)
  wrong('download', 'guided', 'patterns:', 'pattern:', /patterns/, 4)
  wrong('download', 'independent', 'download: current', 'download: refundBuild', /current/, 2)
  wrong('download', 'independent', 'download: refundBuild', 'download: current', /resource alias/, 4)
  wrong('download', 'independent', 'linux/**/*.zip', 'service/linux/**/*.zip', /inside/, 6)
  wrong('download', 'independent', 'artifact: audit', 'artifact: audit\n  patterns: "*.zip"', /entire/, 4)
  wrong('download', 'independent', '- download: current\n  artifact: audit', '- artifact: audit\n  download: current', /first property/, 2)
})

test('A protected deployment accepts environment name objects and preserves its automatic download policy', () => {
  pass('environment', 'independent',
    'jobs:\n  - deployment: ReleaseRefunds\n    strategy:\n      runOnce:\n        deploy:\n          steps:\n            - download: none\n            - script: |\n                echo release-refunds\n    environment: {name: refunds-prod}')
  wrong('environment', 'guided', 'deployment:', 'job:', /deployment/, 2)
  wrong('environment', 'guided', 'seats-preview', 'seats-prod', /protected|protections/, 3)
  wrong('environment', 'guided', '  strategy:', '  approvals: team\n  strategy:', /outside/, 4)
  wrong('environment', 'guided', '        - script:', '        - download: none\n        - script:', /automatic/, 9)
  wrong('environment', 'independent', 'download: none', 'download: current', /automatic/, 8)
  wrong('environment', 'independent', '- download: none\n        - script: echo release-refunds', '- script: echo release-refunds\n        - download: none', /before/, 8)
  wrong('environment', 'independent', 'environment: refunds-prod', 'environment: {name: refunds-prod, resourceName: sidecar}', /does not belong/, 3)
})

test('Rolling hooks can move within a map but a percentage cannot become a machine count', () => {
  pass('rolling', 'independent',
    'strategy:\n  rolling:\n    postRouteTraffic: {steps: [{script: echo check-refunds}]}\n    maxParallel: "25%"\n    deploy: {steps: [{script: echo update-refunds}]}')
  pass('rolling', 'guided', edit('rolling', 'guided', 'maxParallel: 3', 'maxParallel: "3"'))
  wrong('rolling', 'guided', 'maxParallel: 3', 'maxParallel: 3%', /absolute/, 3)
  wrong('rolling', 'independent', 'maxParallel: 25%', 'maxParallel: 25', /percentage/, 3)
  wrong('rolling', 'independent', 'postRouteTraffic:', 'routeTraffic:', /after traffic/, 7)
  wrong('rolling', 'independent', 'echo check-refunds', 'echo update-refunds', /check-refunds/, 9)
  wrong('rolling', 'independent', 'rolling:', 'runOnce:', /batches/, 2)
})

test('The GitHub job must have the minimum grants for each distinct task', () => {
  pass('gh-token', 'independent',
    'permissions: {issues: none, packages: read, contents: read, id-token: write}\nenvironment:\n  name: refunds-prod')
  pass('gh-token', 'guided', byId['gh-token'].guided.solution + '\n  contents: none')
  wrong('gh-token', 'guided', 'id-token: write', 'id-token: read', /OIDC/, 3)
  wrong('gh-token', 'guided', 'packages: read', 'packages: read\n  contents: read', /needs no/, 5)
  wrong('gh-token', 'independent', 'contents: read', 'contents: write', /checkout/, 4)
  wrong('gh-token', 'independent', 'packages: read', 'packages: write', /download/, 5)
  wrong('gh-token', 'independent', 'packages: read', 'packages: read\n  issues: write', /needs no/, 6)
  reject('gh-token', 'guided', 'environment: tickets-preview\npermissions: write-all', /presets/, 2)
  reject('gh-token', 'independent', 'environment: refunds-prod\npermissions: read-all', /presets/, 2)
})

// Each path in a reference is required. Remove every key and list member in
// turn, then check that a changed value cannot silently earn the same mark.
function * mutations(parent, path = []) {
  for (const [k, child] of Object.entries(parent)) {
    const next = [...path, k]
    yield [next, true]
    if (typeof child === 'object') yield * mutations(child, next)
    else yield [next, false]
  }
}
test('Deleting any required field or changing any required literal loses credit', () => {
  let n = 0
  for (const lesson of exercises) {
    for (const phase of phases) {
      const fixture = parse(lesson[phase].solution)
      for (const [path, remove] of mutations(fixture)) {
        const sample = structuredClone(fixture)
        const key = path.at(-1)
        const parent = path.slice(0, -1).reduce((p, k) => p[k], sample)
        if (!remove) parent[key] = 'different'
        else if (Array.isArray(parent)) parent.splice(+key, 1)
        else delete parent[key]
        reject(lesson.id, phase, JSON.stringify(sample))
        n++
      }
    }
  }
  assert.ok(n > 200)
})

test('Untrusted names, duplicate properties, malformed and oversized input receive bounded feedback', () => {
  for (const id of ['absent', 'toString', 'constructor', '__proto__', null, ['pool']])
    reject(id, 'guided', byId.pool.guided.solution, /Choose a writing task/)
  reject('pool', 'example', byId.pool.example.solution, /Choose a writing task/)
  for (const value of [false, null, {}, [], 0, undefined, '\n', '# Job header only', 'pool: ['])
    reject('pool', 'independent', value)
  reject('pool', 'guided', 'pool: invalid\npool: invalid', /twice/, 2)
  reject('pool', 'guided', 'pool:\n\tname: Pool', /spaces/, 2)
  reject('pool', 'guided', 'pool: &p {name: SeatBuilders}\ncopy: *p', /plain values/, 1)
  reject('pool', 'guided', 'pool: *absent', /plain values/, 1)
  reject('pool', 'guided', '%YAML 1.2\n---\npool: demo', /directives/, 1)
  reject('pool', 'guided', 'x'.repeat(16001), /16,000/, 1)
  reject('pool', 'guided', 'pool:\n  name: ' + 'x'.repeat(1201), /1,200/, 2)
  reject('pool', 'guided', 'pool: demo' + '\n# line'.repeat(240), /240/, 1)
  reject('pool', 'guided', '['.repeat(20) + '1' + ']'.repeat(20), /limit/, 1)
  for (const id of Object.keys(byId)) {
    const text = byId[id].independent.solution
    for (const extra of ['constructor: field', 'toString: text', '__proto__: {bad: yes}', 'a: !private data'])
      reject(id, 'independent', text + '\n' + extra)
  }
  assert.equal({}.bad, undefined)
})
