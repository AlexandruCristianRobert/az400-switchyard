import { test } from 'node:test'
import assert from 'node:assert/strict'
import { bridgePipelines } from '../src/assessment/bridge-pipelines.mjs'
import { objectives } from '../src/assessment/objectives.mjs'

const byId = id => bridgePipelines.find(lesson => lesson.id === id)
const answers = id => byId(id).fields.map(field => field.options[field.correct])

test('each pipeline bridge teaches first and gives two complete, independently scored decisions', () => {
  assert.ok(bridgePipelines.length > 0)
  const text = value => typeof value === 'string' && value.trim().length > 0
  for (const lesson of bridgePipelines) {
    const { id, fields, source } = lesson
    assert.ok(objectives.some(row => row.id === id && row.topic.startsWith('3.')), id)
    for (const value of [lesson.title, lesson.example, lesson.task, lesson.exhibit, lesson.rule, source.label]) {
      assert.ok(text(value), id)
    }
    assert.notEqual(lesson.example, lesson.task)
    assert.ok(lesson.exhibit.includes('\n'), id)
    const link = new URL(source.url)
    assert.equal(link.protocol, 'https:')
    assert.ok(['learn.microsoft.com', 'docs.github.com', 'calver.org'].includes(link.hostname), source.url)
    assert.equal(fields.length, 2, id)
    assert.notEqual(fields[0].label, fields[1].label)
    for (const { label, options, feedback, correct } of fields) {
      assert.ok(text(label))
      assert.ok([0, 1, 2].includes(correct))
      for (const entries of [options, feedback]) {
        assert.equal(entries.length, 3, label)
        assert.equal(new Set(entries).size, 3, label)
        assert.ok(entries.every(text), label)
      }
    }
  }
})

test('the first upstream install needs a private Python feed and the project build identity', () => {
  const [registry, identity] = answers('3.1-01')
  assert.match(registry, /Azure Artifacts.*PyPI/)
  assert.match(identity, /Build Service.*Collaborator/)
})

test('the booking counter advances within December and resets across the calendar year', () => {
  const [pair, january] = answers('3.1-04')
  assert.deepEqual(pair.match(/\d{4}\.\d{2}\.\d+/g), ['2026.12.0', '2026.12.1'])
  assert.equal(january, '2027.01.0')
})

test('Classic samples must pass together while the YAML check belongs to the protected environment', () => {
  const [first, owner] = answers('3.2-01')
  assert.match(first, /10:15/)
  assert.match(owner, /environment/i)
})

test('execution-time slicing can balance an uneven history across two agents', () => {
  const [mode, slices] = answers('3.2-04')
  assert.equal(mode, 'basedOnExecutionTime')
  const times = slices.match(/\d+/g).map(Number)
  assert.deepEqual([...times].sort((a, b) => a - b), [1, 5, 7, 11])
  assert.equal(times[0] + times[1], 12)
  assert.equal(times[2] + times[3], 12)
})

test('deployment selections bind the tested image and downloaded package to their intended targets', () => {
  const [manifest, image] = answers('3.6-02')
  assert.match(manifest, /preview\/worker\.yml$/)
  assert.equal(image, 'alpine.azurecr.io/receipts@$(imageDigest)')
  assert.match(byId('3.6-02').exhibit, /KubernetesManifest@1/)
  const [site, probe] = answers('3.6-03')
  assert.match(site, /candidate.*\$\(Pipeline.Workspace\)\/web\/book\.zip/)
  assert.match(probe, /candidate.*200.*2\.8/)
  assert.match(byId('3.6-03').exhibit, /AzureWebApp@1/)
})

test('the SQL package target is read from task inputs and schema failure blocks the dependent app', () => {
  const sql = byId('3.6-04').exhibit
  const [publish, error] = answers('3.6-04')
  assert.match(sql, /SqlAzureDacpacDeployment@1/)
  assert.match(sql, /DeploymentAction: Publish/)
  for (const key of ['DatabaseName', 'DacpacFile']) {
    const value = sql.split(key + ': ')[1].split('\n')[0].split('/').at(-1)
    assert.ok(publish.includes(value), key)
  }
  assert.match(error, /stop.*v6.*schema/i)
})

test('migration decisions distinguish machine assignments from environment type identities and retirement dates', () => {
  const migration = byId('3.7-04')
  const environments = byId('3.7-05')
  assert.match(migration.example, /30 September 2027/)
  assert.match(environments.example, /22 February 2027/)
  const [artifact, assignment] = answers(migration.id)
  assert.match(artifact, /script.*module.*package/i)
  assert.match(assignment, /Arc.*assignment/)
  const [definition, deploy] = answers(environments.id)
  assert.match(definition, /checkout-lab.*Seats.*QA/)
  assert.match(deploy, /sub-seat-qa.*mi-seat-qa/)
})

test('retention separates a current download from a promotion and cutover leaves a single publisher', () => {
  const [eligible, preserve] = answers('3.8-05')
  assert.equal(eligible, '3.4')
  assert.match(preserve, /Promote.*@Release/)
  const [configuration, cutover] = answers('3.8-06')
  assert.match(configuration, /template.*authorize.*environment/i)
  assert.match(cutover, /dry run.*disable.*drain.*YAML/i)
  const release = byId('3.8-06').fields[1]
  assert.match(release.feedback[release.correct], /revoke.*Classic/i)
})

test('all 17 domain 3 practice gaps have one bridge and answer positions vary independently', () => {
  const ids = [
    '3.1-01', '3.1-04', '3.2-01', '3.2-04', '3.3-01', '3.3-03',
    '3.3-04', '3.4-07', '3.4-08', '3.5-06', '3.6-02', '3.6-03',
    '3.6-04', '3.7-04', '3.7-05', '3.8-05', '3.8-06'
  ]
  assert.deepEqual(bridgePipelines.map(row => row.id).sort(), ids)
  const keys = bridgePipelines.map(row => row.fields.map(field => field.correct))
  assert.equal(new Set(keys.map(key => key.join(','))).size, 9)
  for (const index of [0, 1, 2]) {
    const count = keys.flat().filter(position => position === index).length
    assert.ok(count >= 10 && count <= 13, `Option ${index} appears ${count} times`)
  }
})

test('platform choices preserve network paths, review ownership and GitHub check reporting', () => {
  const [github, azure] = answers('3.3-01')
  assert.match(github, /Actions.*self-hosted.*GitHub/)
  assert.match(azure, /Azure Pipelines.*PrivatePool.*environment/)
  const [authorization, validation] = answers('3.3-03')
  assert.match(authorization, /GitHub App.*seat-map/)
  assert.match(validation, /main.*SeatCheck/)
  const [image, topology] = answers('3.3-04')
  assert.match(image, /SDK 8.*extension/i)
  assert.match(topology, /private.*outbound.*reimage/i)
})

test('reuse decisions distinguish group imports, pipeline permissions and extracted Classic task parameters', () => {
  const [reference, access] = answers('3.4-07')
  assert.equal(reference, '- group: partner-sync')
  assert.match(access, /Export.*Retry/)
  const [tasks, template] = answers('3.4-08')
  assert.match(tasks, /2.*3.*SiteName/)
  assert.match(template, /step.*template.*parameter/i)
})

test('a hotfix follows the production baseline, owner and every supported affected line', () => {
  const [candidate, control] = answers('3.5-06')
  assert.match(candidate, /C77.*5\.2.*P23/)
  assert.match(control, /Tess.*test.*P23.*5\.1/i)
})
