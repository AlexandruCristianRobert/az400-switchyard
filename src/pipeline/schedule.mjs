import { decide } from './expressions.mjs'

export const stateOf = result => result === 'SucceededWithIssues' ? 'succeeded' : result.toLowerCase()

export function merge(previous, current) {
  const precedence = ['Skipped', 'Succeeded', 'SucceededWithIssues', 'Failed', 'Canceled']
  return precedence.indexOf(previous) >= precedence.indexOf(current) ? previous : current
}

const finished = (node, results) => node.needs.every(name => results.has(name))
const ancestry = (node, results) => new Map(node.parents.map(name => [name, results.get(name)]))
const readyAt = (node, results) => Math.max(0, ...node.needs.map(name => results.get(name).end))

// Status checks follow the entire graph. The named dependencies context
// exposes only immediate predecessors, including a stage's implicit edge.
function evaluate(node, parents, context) {
  const direct = new Map(node.needs.map(name => [name, parents.get(name)]))
  return decide(node.condition, { ...context, parents, direct })
}

function prepare(stage, completed, context, model, event) {
  const { trigger } = context
  const earliest = readyAt(stage, completed)
  const decision = trigger.queued
    ? evaluate(stage, ancestry(stage, completed), context)
    : { yes: false, detail: `No run was queued. ${trigger.cause}` }
  const usesProtectedResource = model.protectedEnvironment &&
    stage.jobs.some(job => job.environment === model.protectedEnvironment)
  // Resource checks belong to the stage and run before any of its jobs,
  // even when a particular deployment job has a false condition.
  const gate = decision.yes && usesProtectedResource ? event.approval ?? 'timed out' : undefined
  const wait = gate ? event.wait ?? 4 : 0
  const yes = decision.yes && (!gate || gate === 'approved')
  const check = gate ? ` ${model.protectedEnvironment} approval ${gate} after ${wait} min.` : ''
  return {
    name: stage.name, line: stage.line, needs: [...stage.needs],
    start: earliest + wait, yes, gate, wait, checks: decision.checks,
    detail: decision.detail + check
  }
}

function finish(stage, opening, jobs) {
  const traces = stage.jobs.map(job => jobs.get(job.name))
  const result = traces.reduce((value, job) => merge(value, job.result), 'Skipped')
  const outputs = traces.flatMap(job => Object.entries(job.outputs)
    .map(([key, value]) => [job.name.toLowerCase() + '.' + key, value]))
  return {
    ...opening, result, status: stateOf(result),
    end: Math.max(opening.start, ...traces.map(job => job.end)),
    outputs: Object.fromEntries(outputs)
  }
}

function decideJob(job, stage, parents, context) {
  if (!stage.yes) return {
    yes: false, checks: stage.checks,
    detail: stage.name ? `Stage ${stage.name} did not start. ${stage.detail}` : stage.detail
  }
  const decision = evaluate(job, parents, context)
  if (!stage.name) return decision
  const own = job.condition.implicit && !job.needs.length ? '' : ' ' + decision.detail
  return {
    yes: decision.yes,
    detail: `Stage ${stage.name} · ${stage.detail}${own}`,
    checks: [...stage.checks, ...decision.checks]
  }
}

// Stages and jobs have separate graphs. Only real job work occupies a slot.
// Resolve the next earliest eligible job, using declaration order solely as
// a deterministic tie breaker when several jobs want the last free agent.
export function schedule(plan, model, event, context, execute) {
  const slots = Math.min(event.agents ?? 2, event.parallel ?? 2)
  const capacity = Array(slots).fill(0)
  const pending = new Set(plan.jobs)
  const openings = new Map()
  const stages = new Map()
  const jobs = new Map()
  const earliest = job => Math.max(openings.get(job.stage).start, readyAt(job, jobs))
  while (pending.size) {
    for (const stage of plan.stages) {
      if (!openings.has(stage.name) && finished(stage, stages)) {
        openings.set(stage.name, prepare(stage, stages, context, model, event))
      }
    }
    const ready = [...pending].filter(job => openings.has(job.stage) && finished(job, jobs))
    const job = ready.sort((a, b) => earliest(a) - earliest(b))[0]
    const opening = openings.get(job.stage)
    const parents = ancestry(job, jobs)
    const decision = decideJob(job, opening, parents, context)
    const available = Math.min(...capacity)
    const start = decision.yes ? Math.max(earliest(job), available) : earliest(job)
    const trace = execute(job, event, model, start, decision, context.parameters, parents)
    if (start > earliest(job)) {
      const limit = event.parallel === 1 ? 'a parallel job slot' : 'an eligible agent'
      trace.detail += ` Waited ${start - earliest(job)} min for ${limit}.`
    }
    if (decision.yes) capacity[capacity.indexOf(available)] = trace.end
    jobs.set(job.name, trace)
    pending.delete(job)
    const stage = plan.stages.find(stage => stage.name === job.stage)
    if (stage.jobs.every(item => jobs.has(item.name))) {
      stages.set(stage.name, finish(stage, opening, jobs))
    }
  }
  return {
    ...context.trigger, slots,
    stages: plan.stages.filter(s => s.name).map(stage => stages.get(stage.name)),
    jobs: plan.jobs.map(job => jobs.get(job.name))
  }
}
