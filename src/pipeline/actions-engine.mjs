import { githubContext, eventDecision } from './actions-events.mjs'
import { evaluateIf } from './actions-expressions.mjs'
import { authorize } from './actions-access.mjs'

const states = new Map([
  ['success', 'succeeded'], ['failure', 'failed'], ['cancelled', 'canceled'], ['skipped', 'skipped']
])
const status = result => states.get(result)

function writeFile(step, state) {
  const value = step.key === 'GITHUB_REF_NAME' ? state.github.ref_name : state.env.get('DECISION') ?? ''
  const local = step.file === 'GITHUB_ENV'
  if (local) state.jobEnv.set(step.target, value)
  return {
    outcome: 'success', effect: step.file,
    outputs: local ? {} : { [step.target]: value },
    detail: `${step.target} = ${value || 'empty'}. ${local ? 'Later steps in this job can read it.' : 'Written as a step output.'}`
  }
}

function checkEnvironment(state, preview) {
  const target = state.env.get('TARGET')
  const track = state.env.get('TRACK')
  const valid = preview ? target === 'preview' && track === state.github.ref_name
    : target === 'public' && track == null
  const saw = `TARGET = ${target ?? 'unset'}. TRACK = ${track ?? 'unset'}.`
  const wanted = preview ? `preview and ${state.github.ref_name}` : 'public and no TRACK'
  return { outcome: valid ? 'success' : 'failure', detail: valid ? saw : `${saw} Expected ${wanted}.` }
}

function command(step, state, event, job) {
  if (event.cancel === step.key || (step.kind === 'run' && event.cancel === job.name)) {
    return { outcome: 'cancelled', detail: 'The workflow was canceled during this step.' }
  }
  if (event.fail === step.key || (step.kind === 'run' && event.fail === job.name) ||
      (step.kind === 'uses' && event.checkoutFails) || step.key === 'exit 1') {
    return { outcome: 'failure', detail: 'This simulated step failed.' }
  }
  const access = authorize(step, state, job, event)
  if (access) return access
  if (step.kind === 'file') return writeFile(step, state)
  if (step.key === 'node tools/classify.mjs') {
    state.jobEnv.set('DECISION', event.decision)
    return { outcome: 'success', detail: `The classifier wrote DECISION = ${event.decision} to GITHUB_ENV.` }
  }
  if (step.key === 'node tools/preview.mjs') return checkEnvironment(state, true)
  if (step.key === 'node tools/audit.mjs') return checkEnvironment(state, false)
  return { outcome: 'success', detail: 'The command returned exit code 0.' }
}

function execute(job, event, model, base, start, decision) {
  let result = decision.yes ? 'success' : decision.gate === 'rejected' ? 'failure' : 'skipped'
  let end = start
  const state = { ...base, steps: new Map(), jobEnv: new Map([...base.workflowEnv, ...job.env]) }
  const steps = job.steps.map(step => {
    state.env = new Map([...state.jobEnv, ...step.env])
    const test = decision.yes ? evaluateIf(step.condition, {
      ...state, success: result === 'success', failure: result === 'failure', cancelled: result === 'cancelled'
    }) : { yes: false, detail: `${job.name} did not run.` }
    const action = test.yes ? command(step, state, event, job) : { outcome: 'skipped', detail: test.detail }
    const ignored = step.advisory && action.outcome === 'failure'
    const conclusion = ignored ? 'success' : action.outcome
    if (test.yes) {
      end += step.kind === 'run' ? event.durations?.[job.name] ?? model.durations?.[job.name] ?? 1 : 1
      if (conclusion === 'cancelled' || (conclusion === 'failure' && result !== 'cancelled')) result = conclusion
    }
    const effect = ignored ? ' continue-on-error leaves outcome as failure and conclusion as success.' : ''
    const label = test.yes && !step.condition.implicit ? test.detail + ' ' : ''
    const trace = {
      ...action, name: step.label, line: step.line, key: step.key, result: conclusion, conclusion,
      status: status(conclusion), detail: label + action.detail + effect, checks: test.checks
    }
    if (step.ref) state.steps.set(step.ref, trace)
    return trace
  })
  const outputs = Object.fromEntries(job.links.map(link => {
    const source = state.steps.get(link.ref).outputs
    return [link.name, source && Object.hasOwn(source, link.key) ? source[link.key] : '']
  }))
  const grants = Object.entries(job.permissions).map(([name, access]) => name + ' ' + access)
  const access = model.access ? ` Permissions · ${grants.join(', ') || 'none'}.` : ''
  return {
    name: job.name, line: job.line, needs: [...job.needs], result, status: status(result),
    outputs, gate: decision.gate, wait: decision.wait ?? 0, environment: job.environment,
    permissions: { ...job.permissions }, start, end, steps, detail: decision.detail + access, checks: decision.checks
  }
}

export function simulate(plan, model, event) {
  const github = githubContext(event)
  const trigger = eventDecision(plan.events, github, event)
  const pending = new Set(plan.jobs)
  const done = new Map()
  // These scenarios supply enough hosted runners for all ready jobs.
  while (pending.size) {
    const job = [...pending].find(job => job.needs.every(name => done.has(name)))
    const needs = new Map(job.needs.map(name => [name, done.get(name)]))
    const direct = [...needs.values()]
    // Job status checks follow the entire chain. Only direct prerequisites
    // supply the needs context and determine when this job is ready.
    const ancestors = job.parents.map(name => done.get(name))
    const state = {
      github, needs, workflowEnv: plan.env,
      success: ancestors.every(job => job.result === 'success'),
      failure: ancestors.some(job => job.result === 'failure'),
      cancelled: ancestors.some(job => job.result === 'cancelled')
    }
    const decision = trigger.queued ? evaluateIf(job.condition, state)
      : { yes: false, detail: `No workflow was queued. ${trigger.cause}` }
    if (direct.length && trigger.queued) {
      decision.detail += ' ' + direct.map(j => `${j.name} ${j.result}`).join(', ') + '.'
      for (const earlier of ancestors) {
        if (!needs.has(earlier.name) && earlier.result !== 'success') {
          decision.detail += ` Earlier in the chain, ${earlier.name} returned ${earlier.result}.`
        }
      }
    }
    let start = Math.max(0, ...direct.map(job => job.end))
    if (decision.yes && job.environment) {
      if (job.environment === model.protectedEnvironment) {
        decision.gate = event.approval ?? 'rejected'
        decision.wait = event.wait ?? 4
        start += decision.wait
        decision.yes = decision.gate === 'approved'
        decision.detail += ` ${job.environment} review ${decision.gate} after ${decision.wait} min.`
      } else decision.detail += ` ${job.environment} has no required reviewer.`
    }
    done.set(job.name, execute(job, event, model, state, start, decision))
    pending.delete(job)
  }
  return { ...trigger, slots: plan.jobs.length, stages: [], jobs: plan.jobs.map(j => done.get(j.name)) }
}

export function describe(model, event) {
  const github = githubContext(event)
  const times = Object.entries({ ...model.durations, ...event.durations })
    .map(([name, minutes]) => `${name} ${minutes + 1} min`).join(' · ')
  return [
    `${github.event_name} · ${github.ref}`,
    github.base_ref && `${github.head_ref} → ${github.base_ref}`,
    event.files?.join('\n'), times, event.checkoutFails && 'Checkout fails',
    event.decision && `Classifier · DECISION = ${event.decision}`,
    event.approval && `If requested · ${model.protectedEnvironment} review ${event.approval} after ${event.wait ?? 4} min`,
    event.trustMismatch && 'External federated credential rejects the subject',
    event.roleMissing && 'Azure grants subscription read access only',
    event.fail && `${event.fail} fails`, event.cancel && `Canceled during ${event.cancel}`
  ].filter(Boolean).join('\n')
}
