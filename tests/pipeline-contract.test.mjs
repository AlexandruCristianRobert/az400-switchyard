import { test } from 'node:test'
import assert from 'node:assert/strict'
import { assess, challenges } from '../src/pipeline/index.mjs'

const get = id => challenges.find(challenge => challenge.id === id)
const validStatus = status => ['succeeded', 'failed', 'skipped', 'canceled'].includes(status)

test('every activity offers a runnable broken example and a solution that survives CRLF and comments', () => {
  assert.equal(new Set(challenges.map(c => c.id)).size, challenges.length)
  for (const challenge of challenges) {
    const { id, starter, solution } = challenge
    const broken = assess(id, starter)
    assert.deepEqual(broken.errors, [], id)
    assert.equal(broken.passed, false, id)
    assert.ok(broken.runs.some(run => !run.passed), id)
    const result = assess(id, '# Local copy: comment with a colon\r\n' + solution.replaceAll('\n', '\r\n'))
    assert.deepEqual(result.errors, [], id)
    assert.equal(result.passed, true, id)
    assert.equal(result.runs.length, challenge.cases)
    assert.ok(result.runs.length >= 3)
    assert.equal(new Set(result.runs.map(run => run.label)).size, result.runs.length)
    for (const run of [...result.runs, ...broken.runs]) {
      assert.ok(run.reason?.trim() && run.inputs?.trim(), id)
      assert.ok(run.jobs.length)
      for (const job of run.jobs) {
        assert.ok(job.name && job.detail && validStatus(job.status))
        assert.ok(Number.isInteger(job.start) && job.start >= 0)
        assert.ok(Number.isInteger(job.end) && job.end >= job.start)
        if (job.status === 'skipped') assert.equal(job.end, job.start)
        for (const step of job.steps) {
          assert.ok(step.name && step.detail && validStatus(step.status), id)
          if (job.status === 'skipped') assert.equal(step.status, 'skipped')
        }
      }
    }
  }
})

test('diagnostics distinguish the upstream failure, the unwanted wait and missing evidence', () => {
  const miss = (id, label) => assess(id, get(id).starter).runs.find(r => r.label === label).reason
  assert.match(miss('guard', 'Main fails'), /Verify failed/i)
  assert.match(miss('strict', 'Advisory warning'), /SucceededWithIssues/)
  assert.match(miss('parallel', 'Two free agents'), /Unit/)
  assert.match(miss('results', 'Failed test command'), /publish.*report/i)
  assert.match(miss('approval', 'Review rejected'), /booking-preview.*booking-prod/)
  assert.match(miss('gh-output', 'Eligible bundle'), /^inspect /)
  assert.match(miss('gh-env', 'Feature preview'), /^preview /)
})

test('passing cases explain timing, preserved failures and canceled cleanup', () => {
  const reason = (id, label) => assess(id, get(id).solution).runs.find(r => r.label === label).reason
  assert.match(reason('join', 'Tickets finishes last'), /^Package .*minute 5.*minute 7/)
  assert.match(reason('parallel', 'One parallel job'), /^Bundle .*minute 10.*minute 11/)
  assert.match(reason('strict', 'Advisory warning'), /Promote.*Check.*SucceededWithIssues/)
  assert.match(reason('results', 'Failed test command'), /JUnit.*failed/i)
  assert.match(reason('cleanup', 'Canceled test'), /canceled.*purge.*succeeded/i)
  assert.match(reason('rollback', 'Checkout probe fails'), /postRouteTraffic.*restor.*succeeded/i)
  assert.match(reason('rollback', 'Restore fails'), /postRouteTraffic.*restor.*failed/i)
})

test('passing review cases explain the distinct Azure and GitHub blocking behavior', () => {
  const reason = (id, label) => assess(id, get(id).solution).runs.find(r => r.label === label).reason
  assert.match(reason('approval', 'Review rejected'), /Site.*skipped.*rejected/i)
  assert.match(reason('gh-review', 'Review rejected'), /ship.*failed.*rejected/i)
  assert.match(reason('approval', 'Approved after review'), /Site.*approval.*booking-prod/i)
  assert.match(reason('gh-oidc', 'Trust mismatch'), /Azure Login.*trust/i)
  assert.match(reason('gh-oidc', 'Azure role missing'), /deploy.*role/i)
})

test('selecting named prerequisites never makes succeeded() true after cancellation', () => {
  const yaml = get('join').solution.replace('job: Package', "job: Package\n  condition: succeeded('Fares')")
  const result = assess('join', yaml)
  const canceled = result.runs.find(run => run.jobs.find(j => j.name === 'Tickets').status === 'canceled')
  assert.equal(canceled.jobs.find(job => job.name === 'Package').status, 'skipped')
  const failed = result.runs.find(run => run.jobs.find(j => j.name === 'Tickets').status === 'failed')
  assert.equal(failed.jobs.find(job => job.name === 'Package').status, 'succeeded')
})

test('invalid inputs never reach the simulator, including unknown expression syntax in labels', () => {
  const { solution } = get('join')
  for (const input of [
    solution.replace('job: Package', 'job: Package\n  displayName: ${{ unknown() }}'),
    solution.replace('npm run package', 'npm run package\n    displayName: ${{ unknown() }}'),
    solution.replace('job: Package', 'job: Package\n  displayName: |-\n    one\n    two'),
    solution.replace('npm run package', 'npm run package\n    continueOnError: sometimes'),
    '%YAML 1.1\n---\n' + solution, 'jobs: [*notHere]', 'jobs: [!bad a]', 'jobs: [&a [*a]]',
    solution + 'x: ' + '['.repeat(60) + '1' + ']'.repeat(60),
    solution + '\n'.repeat(300), solution + '#'.repeat(20000), { text: solution }
  ]) {
    const result = assess('join', input)
    assert.equal(result.passed, false, JSON.stringify(input).slice(0, 180))
    assert.ok(result.errors.length && result.errors[0].line >= 1)
    assert.equal(result.runs.length, 0)
  }
})

test('changing a returned trace cannot change later grading or sibling scenarios', () => {
  const { solution } = get('join')
  const first = assess('join', solution)
  first.runs[0].jobs[2].needs.push('Impossible')
  assert.equal(first.runs[1].jobs[2].needs.includes('Impossible'), false)
  const next = assess('join', solution)
  assert.ok(next.passed)
  assert.equal(next.runs[0].jobs[2].needs.includes('Impossible'), false)
})

test('every missing or malformed character in a short learner document fails safely or produces a complete trace', () => {
  const { solution } = get('join')
  const edits = ['!', ':', '"', '[', '}', ' ', '\n', '#', '\t', '$', '*', '&']
  for (let i = 0; i < solution.length; i++) {
    const text = solution.slice(0, i) + edits[i % edits.length] + solution.slice(i + 1)
    const result = assess('join', text)
    if (result.errors.length) {
      assert.equal(result.passed, false)
      assert.deepEqual(result.runs, [])
    } else assert.equal(result.runs.length, get('join').cases)
  }
})
