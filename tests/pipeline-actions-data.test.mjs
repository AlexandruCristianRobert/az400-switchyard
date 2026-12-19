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
  assert.equal(result.runs.length, 0)
}

test('GITHUB_ENV reaches later steps in the same job but does not cross a needs edge', () => {
  const result = grade('gh-env')
  assert.ok(result.passed)
  const branch = find(result, 'Feature preview')
  assert.equal(job(branch, 'preview').status, 'succeeded')
  assert.match(job(branch, 'preview').steps.at(-1).detail, /TARGET = preview/)
  assert.match(job(branch, 'preview').steps.at(-1).detail, /TRACK = feature\/passes/)
  assert.match(job(branch, 'audit').steps.at(-1).detail, /TARGET = public/)
  assert.match(job(branch, 'audit').steps.at(-1).detail, /TRACK = unset/)
  const tag = find(result, 'Tag preview')
  assert.match(job(tag, 'preview').steps.at(-1).detail, /TRACK = winter-2/)
  const broken = grade('gh-env', get('gh-env').starter)
  assert.equal(broken.passed, false)
  assert.equal(job(find(broken, 'Feature preview'), 'preview').status, 'failed')
})

test('the most local env wins and a wrong file command cannot manufacture a variable', () => {
  const { solution } = get('gh-env')
  const step = solution.replace('    env:\n      TARGET: preview\n', '')
    .replace('      - run: node tools/preview.mjs', '      - run: node tools/preview.mjs\n        env:\n          TARGET: preview')
  assert.ok(grade('gh-env', step).passed)
  for (const edit of [
    solution.replace('$GITHUB_ENV', '$GITHUB_OUTPUT'),
    solution.replace('TARGET: public', 'TARGET: preview'),
    solution.replace('TARGET: preview', 'TARGET: public'),
    solution.replace('TARGET: public', 'TARGET: public\n  TRACK: leaked'),
    solution.replace('      - run: node tools/preview.mjs', '      - run: node tools/preview.mjs\n        env:\n          TARGET: public')
  ]) assert.equal(grade('gh-env', edit).passed, false, edit)
  for (const edit of [
    solution.replace('TARGET: preview', 'UNKNOWN_ENV: preview'),
    solution.replace('$GITHUB_REF_NAME', '${{ github.ref_name }}'),
    solution.replace('$GITHUB_REF_NAME', '$(whoami)'),
    solution.replace('$GITHUB_ENV"', '$GITHUB_ENV" && echo extra')
  ]) blocked('gh-env', edit)
})

test('the first counterexample explains the scope of each GitHub file', () => {
  const reason = id => grade(id, get(id).starter).runs[0].reason
  assert.match(reason('gh-env'), /GITHUB_OUTPUT.*later steps.*GITHUB_ENV/i)
  assert.match(reason('gh-output'), /GITHUB_ENV.*step output.*GITHUB_OUTPUT/i)
})

test('equivalent braced shell references work without permitting substitutions or extra commands', () => {
  for (const id of ['gh-env', 'gh-output']) {
    const source = get(id).solution
    const bracketed = source.replace(/\$(GITHUB_REF_NAME|GITHUB_ENV|GITHUB_OUTPUT|DECISION)/g, (_, key) => '${' + key + '}')
    assert.ok(grade(id, bracketed).passed)
    for (const suffix of [':-no', ':?required', '/yes/no']) {
      blocked(id, bracketed.replace(/(GITHUB_REF_NAME|DECISION)}/, '$1' + suffix + '}'))
    }
    blocked(id, bracketed.replace(' >> ', ' && echo other >> '))
  }
})

test('a step output needs a job-level mapping before a dependent job can see it', () => {
  const correct = grade('gh-output')
  assert.ok(correct.passed)
  const eligible = find(correct, 'Eligible bundle')
  assert.equal(job(eligible, 'inspect').outputs.eligible, 'yes')
  assert.equal(job(eligible, 'share').status, 'succeeded')
  for (const label of ['Withheld bundle', 'Pending review', 'Integrity failure', 'Canceled inspection']) {
    assert.equal(job(find(correct, label), 'share').status, 'skipped', label)
  }
  const { starter, solution } = get('gh-output')
  assert.equal(grade('gh-output', starter).passed, false)
  const lost = grade('gh-output', solution.replace('steps.vote.outputs.ready', 'steps.vote.outputs.missing'))
  assert.equal(job(find(lost, 'Eligible bundle'), 'share').status, 'skipped')
  assert.equal(lost.passed, false)
  const bypass = grade('gh-output', solution.replace('if: needs.inspect', 'if: always() && needs.inspect'))
  assert.equal(job(find(bypass, 'Integrity failure'), 'share').status, 'succeeded')
  assert.equal(bypass.passed, false)
})

test('coordinated GitHub output renames work and the shell data grammar stays narrow', () => {
  const { solution } = get('gh-output')
  const renamed = solution.replaceAll('vote', 'gate-1').replaceAll('eligible', 'allowed').replaceAll('ready', 'selected')
  assert.ok(grade('gh-output', renamed).passed)
  assert.ok(grade('gh-output', solution.replace('"$GITHUB_OUTPUT"', '$GITHUB_OUTPUT')).passed)
  const wrongFile = grade('gh-output', solution.replace('$GITHUB_OUTPUT', '$GITHUB_ENV'))
  assert.equal(wrongFile.passed, false)
  for (const edit of [
    solution.replace('steps.vote.outputs.ready', 'steps.missing.outputs.ready'),
    solution.replace('steps.vote.outputs.ready', "'yes'"),
    solution.replace('$DECISION', 'yes'),
    solution.replace('$DECISION', '$OTHER'),
    solution.replace('>>', '>'),
    solution.replace('needs: inspect', 'needs: []')
  ]) blocked('gh-output', edit)
})

test('an environment review delays only the deployment job and a rejected review fails the job', () => {
  const result = grade('gh-review')
  assert.ok(result.passed)
  const main = find(result, 'Approved main push')
  const deploy = job(main, 'ship')
  assert.equal(deploy.gate, 'approved')
  assert.equal(deploy.wait, 4)
  assert.equal(deploy.start - deploy.wait, job(main, 'verify').end)
  assert.equal(job(main, 'notes').wait, 0)
  assert.equal(deploy.start, job(main, 'verify').end + 4)
  assert.equal(job(main, 'notes').start, job(main, 'verify').end)
  assert.ok(job(main, 'notes').end < deploy.start)
  const rejected = find(result, 'Review rejected')
  assert.equal(job(rejected, 'ship').gate, 'rejected')
  assert.equal(job(rejected, 'ship').wait, 4)
  assert.equal(job(rejected, 'ship').start - job(rejected, 'ship').wait, job(rejected, 'verify').end)
  assert.equal(job(rejected, 'ship').status, 'failed')
  assert.ok(job(rejected, 'ship').steps.every(step => step.status === 'skipped'))
  assert.equal(job(rejected, 'notes').status, 'succeeded')
  const notesFail = find(result, 'Notes fail')
  assert.equal(job(notesFail, 'notes').status, 'failed')
  assert.equal(job(notesFail, 'ship').status, 'succeeded')
  const shipFails = find(result, 'Deployment fails')
  assert.equal(job(shipFails, 'ship').gate, 'approved')
  assert.equal(job(shipFails, 'ship').wait, 6)
  assert.equal(job(shipFails, 'ship').status, 'failed')
  assert.equal(job(shipFails, 'notes').status, 'succeeded')
  for (const label of ['PR into main', 'Main tag', 'Feature push', 'Manual run', 'Verification fails']) {
    const ship = job(find(result, label), 'ship')
    assert.equal(ship.gate, undefined)
    assert.equal(ship.wait, 0)
    assert.equal(ship.status, 'skipped')
  }
})

test('a main tag, an unconditional status function and an unprotected environment are counterexamples', () => {
  const { starter, solution } = get('gh-review')
  assert.ok(grade('gh-review', solution.replace('environment: booking-prod', 'environment: {name: Booking-Prod}')).passed)
  for (const edit of [
    starter,
    solution.replace("github.ref == 'refs/heads/main'", "github.ref_name == 'main'"),
    solution.replace("github.event_name == 'push'", 'always()'),
    solution.replace('environment: booking-prod', 'environment: booking-preview'),
    solution.replace('    environment: booking-prod\n', '')
  ]) assert.equal(grade('gh-review', edit).passed, false)
  blocked('gh-review', solution.replace('booking-prod', 'unknown-env'))
  blocked('gh-review', solution.replace('booking-prod', 'booking-prod\n    reviewers: [owner]'))
})
