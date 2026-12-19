import { test } from 'node:test'
import assert from 'node:assert/strict'
import { assess, challenges } from '../src/pipeline/index.mjs'

const get = id => {
  const challenge = challenges.find(c => c.id === id)
  assert.equal(challenge?.platform, 'GitHub Actions', id)
  return challenge
}
const job = (run, name) => run.jobs.find(j => j.name === name)
const find = (result, label) => result.runs.find(r => r.label === label)
function grade(id, text = get(id).solution) {
  const result = assess(id, text)
  assert.deepEqual(result.errors, [])
  return result
}
function blocked(id, text) {
  const result = assess(id, text)
  assert.ok(result.errors.length, text)
  assert.deepEqual(result.runs, [])
  assert.equal(JSON.stringify(result).includes('sample-sensitive-input'), false)
}

test('job permissions replace workflow grants instead of merging a broader token', () => {
  const correct = grade('gh-token')
  assert.ok(correct.passed)
  const clean = find(correct, 'Scan clean')
  assert.deepEqual(job(clean, 'scan').permissions, { contents: 'read' })
  assert.deepEqual(job(clean, 'comment').permissions, { issues: 'write' })
  assert.equal(job(clean, 'comment').status, 'succeeded')
  assert.equal(job(find(correct, 'Scan fails'), 'comment').status, 'skipped')
  assert.equal(job(find(correct, 'Scan canceled'), 'comment').status, 'skipped')
  const broken = grade('gh-token', get('gh-token').starter)
  assert.equal(job(find(broken, 'Scan clean'), 'comment').status, 'succeeded')
  assert.equal(broken.passed, false)
  assert.match(find(broken, 'Scan clean').reason, /grant|permission|access/i)
})

test('a different least-privilege layout passes while excess and insufficient rights fail', () => {
  const { solution } = get('gh-token')
  const scoped = solution.replace('permissions:\n  contents: read', 'permissions: {}')
    .replace('  scan:', '  scan:\n    permissions: { contents: read, issues: none }')
    .replace('github.token', 'secrets.GITHUB_TOKEN')
  assert.ok(grade('gh-token', scoped).passed)
  for (const edit of [
    solution.replace('contents: read', 'contents: write'),
    solution.replace('issues: write', 'issues: write\n      contents: read'),
    solution.replace('issues: write', 'issues: read'),
    solution.replace('contents: read', 'contents: none'),
    solution.replace('permissions:\n  contents: read', 'permissions: write-all'),
    solution.replace('        env:\n          GH_TOKEN: ${{ github.token }}\n', '')
  ]) assert.equal(grade('gh-token', edit).passed, false, edit)
  const checkout = grade('gh-token', solution.replace('contents: read', 'contents: none'))
  assert.equal(job(find(checkout, 'Scan clean'), 'scan').steps[0].status, 'failed')
  const comment = grade('gh-token', solution.replace('issues: write', 'issues: read'))
  assert.equal(job(find(comment, 'Scan clean'), 'comment').status, 'failed')
})

test('token and login fields only permit symbolic placeholders from this workflow', () => {
  const token = get('gh-token').solution
  const login = get('gh-oidc').solution
  for (const edit of [
    token.replace('${{ github.token }}', 'sample-sensitive-input'),
    token.replace('issues: write', 'issues: admin'),
    token.replace('issues: write', 'id-token: read'),
    token.replace('issues: write', 'unknown: read')
  ]) blocked('gh-token', edit)
  for (const edit of [
    login.replace('${{ vars.AZURE_CLIENT_ID }}', 'sample-sensitive-input'),
    login.replace('client-id:', 'creds: sample-sensitive-input\n          client-id:'),
    login.replace('tenant-id:', 'client-secret: sample-sensitive-input\n          tenant-id:'),
    login.replace('vars.AZURE_CLIENT_ID', 'secrets.REAL_CREDENTIAL'),
    login.replace('azure/login@', 'unknown/login@')
  ]) blocked('gh-oidc', edit)
})

test('federation requires permission, environment trust and Azure authorization independently', () => {
  const correct = grade('gh-oidc')
  assert.ok(correct.passed)
  const approved = find(correct, 'Approved release')
  assert.deepEqual(job(approved, 'verify').permissions, { contents: 'read' })
  const deploy = job(approved, 'deploy')
  assert.equal(deploy.gate, 'approved')
  assert.deepEqual(deploy.permissions, { contents: 'read', 'id-token': 'write' })
  assert.deepEqual(deploy.steps.map(s => s.result), ['success', 'success', 'success'])
  const trust = job(find(correct, 'Trust mismatch'), 'deploy')
  assert.deepEqual(trust.steps.map(s => s.result), ['success', 'failure', 'skipped'])
  assert.match(trust.steps[1].detail, /trust|federat/i)
  const role = job(find(correct, 'Azure role missing'), 'deploy')
  assert.deepEqual(role.steps.map(s => s.result), ['success', 'success', 'failure'])
  assert.match(role.steps[2].detail, /role|authoriz/i)
  for (const label of ['Feature branch', 'Main tag', 'Verification fails']) {
    assert.equal(job(find(correct, label), 'deploy').status, 'skipped')
    assert.equal(job(find(correct, label), 'deploy').gate, undefined)
  }
  assert.equal(job(find(correct, 'Review rejected'), 'deploy').status, 'failed')
  assert.equal(grade('gh-oidc', get('gh-oidc').starter).passed, false)
})

test('a successful release does not justify granting token minting to the verification job', () => {
  const { solution } = get('gh-oidc')
  const broad = solution.replace('permissions:\n  contents: read', 'permissions:\n  contents: read\n  id-token: write')
  const result = grade('gh-oidc', broad)
  assert.equal(job(find(result, 'Approved release'), 'deploy').status, 'succeeded')
  assert.equal(result.passed, false)
  assert.match(find(result, 'Approved release').reason, /id-token/)
  const noToken = grade('gh-oidc', solution.replace('id-token: write', 'id-token: none'))
  assert.equal(job(find(noToken, 'Approved release'), 'deploy').steps[1].status, 'failed')
  assert.equal(noToken.passed, false)
  const badEnvironment = grade('gh-oidc', solution.replace('booking-prod', 'booking-preview'))
  assert.equal(job(find(badEnvironment, 'Approved release'), 'deploy').steps[1].status, 'failed')
  assert.equal(badEnvironment.passed, false)
  const wrongId = grade('gh-oidc', solution.replace('vars.AZURE_TENANT_ID', 'vars.AZURE_CLIENT_ID'))
  assert.equal(job(find(wrongId, 'Approved release'), 'deploy').steps[1].status, 'failed')
  assert.equal(wrongId.passed, false)
})
