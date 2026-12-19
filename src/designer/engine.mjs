import { InputError, fail, mapping, readYaml } from '../pipeline/yaml.mjs'
import { analyzeJobs, inspectJobs } from './shape.mjs'

export { inspectJobs }

const platformOK = value => value === 'azure' || value === 'github'
const image = 'ubuntu-latest'
const failure = error => ({ ok: false, error })
const syntaxIssue = (error, line = null) => ({ ok: false, error, line })
const keyOf = node => ({ line: node.keyLine || node.line })

// Only validated identifiers reach either an unquoted YAML scalar or the echo
// placeholder. Simulation settings belong to a run and never enter the file.
export function formatYaml(jobs, platform) {
  if (!platformOK(platform) || !inspectJobs(jobs).ok) return ''
  const azure = platform === 'azure'
  const out = azure
    ? ['trigger: none', 'pool:', '  vmImage: ' + image, 'jobs:']
    : ['on: workflow_dispatch', 'jobs:']
  const indent = azure ? '  ' : '    '
  for (const { id, needs, always } of jobs) {
    out.push(azure ? '- job: ' + id : '  ' + id + ':')
    if (needs.length) out.push(indent + (azure ? 'dependsOn' : 'needs') + ': [' + needs.join(', ') + ']')
    if (always) out.push(indent + (azure ? 'condition' : 'if') + ': always()')
    if (!azure) out.push(indent + 'runs-on: ' + image)
    out.push(indent + 'steps:', indent + (azure ? '- script: echo ' : '- run: echo ') + id)
  }
  return out.join('\n')
}

const counterpart = new Map([
  ['needs', 'dependsOn'], ['dependsOn', 'needs'],
  ['if', 'condition'], ['condition', 'if'],
  ['run', 'script'], ['script', 'run']
])
function fields(node, label, required, optional = []) {
  const allowed = [...required, ...optional]
  for (const [key, field] of node?.fields || []) {
    if (allowed.includes(key)) continue
    const other = counterpart.get(key)
    if (allowed.includes(other)) {
      fail(keyOf(field), '“' + key + '” belongs to the other platform. Use “' + other + '” in ' + label + '.')
    }
    if (['minutes', 'slots', 'fail'].includes(key)) {
      fail(keyOf(field), 'Set the duration, slot count and failure in the simulator. Keep these controls outside the YAML.')
    }
    if (['timeoutInMinutes', 'timeout-minutes'].includes(key)) {
      fail(keyOf(field), 'A timeout sets a deadline. Set the expected duration of a job in the simulator.')
    }
  }
  return mapping(node, label, allowed, required)
}

function dispatch(node) {
  if (node.value === 'workflow_dispatch') return
  if (node.items?.length === 1 && node.items[0].value === 'workflow_dispatch') return
  if (node.fields) {
    const { workflow_dispatch: event } = fields(node, 'on', ['workflow_dispatch'])
    if (event.fields?.size === 0) return
    fail(event, 'Keep workflow_dispatch empty. This editor does not model event inputs.')
  }
  fail(node.items?.[1] || node, 'Use only workflow_dispatch under “on” for this example.')
}

function readEntries(root, azure) {
  if (azure) {
    const { trigger, pool, jobs } = fields(root, 'the Azure pipeline', ['trigger', 'pool', 'jobs'])
    if (trigger.value !== 'none') fail(trigger, 'Keep trigger set to none to disable push CI in this exercise.')
    const { vmImage } = fields(pool, 'pool', ['vmImage'])
    if (vmImage.value !== image) fail(vmImage, 'Use ubuntu-latest for the shared Azure pool.')
    if (!jobs.items?.length) fail(keyOf(jobs), 'Azure jobs form a list. Start each entry with “- job: Build” and choose a unique ID.')
    if (jobs.items.length > 8) fail(jobs.items[8], 'Keep at most 8 jobs in the editor.')
    return jobs.items.map(entry => {
      const row = fields(entry, 'an Azure job', ['job', 'steps'], ['dependsOn', 'condition'])
      if (entry.fields.keys().next().value !== 'job') fail(entry, 'Make “job” the first property of this Azure job.')
      return { id: row.job.value, line: row.job.keyLine, links: row.dependsOn, condition: row.condition, steps: row.steps }
    })
  }
  const { on, jobs } = fields(root, 'the GitHub workflow', ['on', 'jobs'])
  dispatch(on)
  if (!jobs.fields?.size) fail(keyOf(jobs), 'GitHub jobs form a mapping. Indent a unique job ID beneath jobs without a dash.')
  const entries = [...jobs.fields]
  if (entries.length > 8) fail(keyOf(entries[8][1]), 'Keep at most 8 jobs in the editor.')
  return entries.map(([id, entry]) => {
    const row = fields(entry, 'a GitHub job', ['runs-on', 'steps'], ['needs', 'if'])
    if (row['runs-on'].value !== image) fail(row['runs-on'], 'Use ubuntu-latest for runs-on in this exercise.')
    return { id, line: entry.keyLine, links: row.needs, condition: row.if, steps: row.steps }
  })
}

function readLinks(node, azure) {
  if (!node) return []
  const key = azure ? 'dependsOn' : 'needs'
  return (node.items || [node]).map(link => {
    if (typeof link.value !== 'string' || /[,\s]/.test(link.value)) {
      fail(link, 'Use one job ID or a list of IDs under “' + key + '”. Put multiple names in brackets, as in [Build, Check].')
    }
    return link.value
  })
}

function readCondition(node, azure) {
  if (!node) return false
  if (typeof node.value === 'string') {
    const text = node.value.trim()
    if (/^always\([ \t]*\)$/.test(text)) return true
    if (!azure && /^\$\{\{\s*always\([ \t]*\)\s*\}\}$/.test(text)) return true
  }
  const field = azure ? 'condition' : 'if'
  fail(node, 'Omit “' + field + '” for the default success check or set it to always() to run after failure.')
}

function checkEcho({ id, steps }, azure) {
  if (steps.items?.length !== 1) {
    fail(steps.items?.[1] || keyOf(steps), 'Give ' + id + ' exactly one step in a list. Keep the echo placeholder.')
  }
  const key = azure ? 'script' : 'run'
  const command = fields(steps.items[0], 'the echo step', [key])[key]
  const match = typeof command.value === 'string' && /^[ \t]*echo[ \t]+([A-Za-z0-9_]+)[ \t]*\n?$/.exec(command.value)
  if (!match || match[1] !== id) {
    fail(command, 'Keep the single command “echo ' + id + '”. The text must match the job ID exactly.')
  }
}

export function parseYaml(text, platform) {
  if (!platformOK(platform)) return syntaxIssue('Choose Azure Pipelines or GitHub Actions.')
  try {
    const azure = platform === 'azure'
    const root = readYaml(text, { emptyMaps: azure ? [] : ['workflow_dispatch'] })
    const entries = readEntries(root, azure)
    const jobs = entries.map(({ id, links, condition }) => ({
      id,
      needs: readLinks(links, azure),
      always: readCondition(condition, azure)
    }))
    const checked = analyzeJobs(jobs)
    if (!checked.ok) {
      const row = entries[checked.row]
      const link = checked.edge == null ? null : row.links?.items?.[checked.edge] || row.links
      return syntaxIssue(checked.error, link?.line || row.line)
    }
    for (const row of entries) checkEcho(row, azure)
    const lines = Object.fromEntries(entries.map(({ id, line }) => [id, line]))
    return { ok: true, jobs, lines }
  } catch (problem) {
    if (problem instanceof InputError) return syntaxIssue(problem.message, problem.line)
    return syntaxIssue('Cannot read this YAML. Check the indentation and simplify the structure.')
  }
}

const own = (value, key) => Object.getOwnPropertyDescriptor(value, key)?.value
const record = value => value && typeof value === 'object' && [null, Object.prototype].includes(Object.getPrototypeOf(value))
const inRange = (value, max) => Number.isInteger(value) && value >= 1 && value <= max

function settings(jobs, options) {
  if (!record(options)) return failure('Choose the job durations, available slots and an optional failure.')
  const slots = own(options, 'slots')
  if (!inRange(slots, 4)) return failure('Set the slot count to a whole number from 1 to 4.')
  const minutes = own(options, 'minutes')
  if (!record(minutes)) return failure('Set the duration of each job in minutes.')
  const durations = new Map()
  for (const { id } of jobs) {
    const value = own(minutes, id)
    if (!inRange(value, 20)) return failure('Use a whole number of minutes from 1 to 20 for ' + id + '.')
    durations.set(id, value)
  }
  if (Reflect.ownKeys(minutes).length !== jobs.length) return failure('Remove durations for jobs outside this pipeline.')
  const fail = own(options, 'fail')
  if (fail !== null && !durations.has(fail)) return failure('Select an existing job to fail or clear the failure.')
  return { ok: true, slots, durations, fail }
}

function skipped(job, ready, done, failed) {
  const via = job.needs.find(id => done.get(id).status === 'skipped')
  let reason
  if (via) reason = via + ' was skipped after ' + failed + ' failed. This job requires successful prerequisites.'
  else if (job.needs.includes(failed)) reason = failed + ' failed. The default check requires every prerequisite to succeed.'
  else reason = failed + ' failed earlier in the chain. The default check also covers indirect prerequisites.'
  return { id: job.id, ready, start: ready, end: ready, status: 'skipped', reason }
}

function reasonFor(job, failureInChain, failed, wait) {
  let reason
  if (job.id === failed) reason = 'The selected failure occurs at the end of this job.'
  else if (failureInChain) reason = 'always() allows this job to run after ' + failed + ' failed.'
  else if (!job.needs.length) reason = 'This job has no prerequisites.'
  else if (job.always) reason = 'always() waits for the prerequisites to finish regardless of their result.'
  else reason = 'All prerequisites succeeded.'
  if (wait) reason += ' Waited ' + wait + ' min for a free slot.'
  return reason
}

// A single injected failure makes its entire ancestry test deterministic.
// Resolve zero-time skips first, even through multiple levels. They can make
// cleanup eligible at exactly the same instant as a competing runnable job.
export function simulate(jobs, options) {
  const shape = analyzeJobs(jobs)
  if (!shape.ok) return failure(shape.error)
  const run = settings(jobs, options)
  if (!run.ok) return run
  const free = Array(run.slots).fill(0)
  const pending = new Set(jobs)
  const done = new Map()
  let usage = 0

  while (pending.size) {
    let next, earliest = Infinity, resolvedSkip = false
    for (const job of pending) {
      if (!job.needs.every(id => done.has(id))) continue
      const ready = Math.max(0, ...job.needs.map(id => done.get(id).end))
      if (!job.always && shape.ancestors.get(job.id).has(run.fail)) {
        done.set(job.id, skipped(job, ready, done, run.fail))
        pending.delete(job)
        resolvedSkip = true
      } else if (ready < earliest) {
        // Set iteration preserves declaration order when ready times tie.
        earliest = ready
        next = job
      }
    }
    if (resolvedSkip) continue
    if (!next) return failure('No job can proceed. Check for a missing prerequisite or a dependency cycle.')
    const { id } = next
    const available = Math.min(...free)
    const start = Math.max(earliest, available)
    const end = start + run.durations.get(id)
    free[free.indexOf(available)] = end
    usage += end - start
    const status = id === run.fail ? 'failed' : 'succeeded'
    const reason = reasonFor(next, shape.ancestors.get(id).has(run.fail), run.fail, start - earliest)
    done.set(id, { id, ready: earliest, start, end, status, reason })
    pending.delete(next)
  }
  return { ok: true, total: Math.max(...free), usage, jobs: jobs.map(({ id }) => done.get(id)) }
}
