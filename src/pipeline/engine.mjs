import { decide, success } from './expressions.mjs'
import { pathMatches, queue } from './patterns.mjs'
import { emitOutput, transfer } from './data.mjs'
import { merge, schedule, stateOf } from './schedule.mjs'

const list = value => Array.isArray(value) ? value : [value]
const has = (value, job, step) => list(value).some(key => key === job.name || key === step.key)

function variablesFor(event) {
  const branch = event.branch ?? 'refs/heads/main'
  return new Map([
    ['build.sourcebranch', branch],
    ['build.sourcebranchname', branch.split('/').at(-1)],
    ['build.reason', event.reason ?? 'IndividualCI']
  ])
}

function publishResults(step, state) {
  const matched = state.xml && pathMatches(step.files, 'reports/TEST-reservations.xml')
  if (!matched) return {
    result: step.failMissing ? 'Failed' : 'Succeeded', effect: 'missing',
    detail: `No report matched ${step.files}. failTaskOnMissingResultsFile is ${step.failMissing}.`
  }
  const failed = state.xml === 'failed'
  return {
    result: failed && step.failTests ? 'Failed' : 'Succeeded', effect: 'published',
    detail: failed ? `Published a failed assertion. failTaskOnFailedTests is ${step.failTests}.`
      : 'Published the passing JUnit report.'
  }
}

function perform(step, state, job, event) {
  if (step.kind === 'report') return publishResults(step, state)
  if (step.kind === 'output') return emitOutput(step, state)
  if (step.kind === 'publish' || step.kind === 'download') return transfer(step, state, event)
  if (has(event.cancel, job, step)) return { result: 'Canceled', detail: 'The run was canceled during this step.' }
  if (event.report && event.report !== 'missing') state.xml = event.report
  if (has(event.fail, job, step)) return { result: 'Failed', detail: 'The command returned a nonzero exit code.' }
  if (step.key === 'npm run classify') {
    state.variables.set('decision', event.decision)
    return { result: 'Succeeded', detail: `Classifier set decision = ${event.decision} for later steps in this job.` }
  }
  if (step.key === 'npm run build:web') {
    state.built = true
    return { result: 'Succeeded', detail: 'Created the ticket site in dist/ on the build agent.' }
  }
  if (step.key === 'npm run test:artifact' && state.downloaded !== `booking-${event.buildId}`) {
    return { result: 'Failed', detail: `The verifier needs booking-${event.buildId} on this agent.` }
  }
  return { result: 'Succeeded', detail: 'The command returned exit code 0.' }
}

function execute(job, event, model, start, decision, parameters, parents) {
  const { name, line, needs } = job
  const state = {
    variables: variablesFor(event), parents: new Map(), parameters,
    outputs: new Map(), upstream: [...parents.values()],
    jobStatus: decision.yes ? 'Succeeded' : 'Skipped'
  }
  let end = start
  let result = state.jobStatus
  let hook
  let allowed = decision.yes
  let terminal
  const expanded = job.steps.filter(step => !step.template || decide(step.template, state).yes)
  const steps = expanded.map(step => {
    const meta = { name: step.label, line: step.line, key: step.key, hook: step.hook }
    if (step.hook && step.hook !== hook) {
      // Each lifecycle hook has its own step status. A successful restoration
      // still leaves the deployment failed. Select a terminal branch once.
      hook = step.hook
      if (hook.startsWith('on.')) {
        terminal ??= success(result) ? 'on.success' : result === 'Failed' ? 'on.failure' : 'none'
        allowed = decision.yes && terminal === hook
      } else allowed = decision.yes && success(result)
      state.jobStatus = 'Succeeded'
    }
    const label = hook ? hook + ' · ' : ''
    const test = allowed ? decide(step.condition, state)
      : { yes: false, detail: decision.yes ? `Hook skipped after ${result}.` : `${name} was skipped.` }
    if (!test.yes) return { ...meta, result: 'Skipped', status: 'skipped', detail: label + test.detail, checks: test.checks }
    const action = perform(step, state, job, event)
    if (action.result === 'Failed' && step.advisory) {
      action.result = 'SucceededWithIssues'
      action.detail += ' continueOnError converts the failure to SucceededWithIssues.'
    }
    state.jobStatus = merge(state.jobStatus, action.result)
    result = merge(result, action.result)
    end += event.minutes?.[name] ?? model.minutes?.[name] ?? 1
    const prefix = step.condition.implicit ? '' : test.detail + ' '
    return {
      ...meta, ...action, status: stateOf(action.result), checks: test.checks,
      detail: label + prefix + action.detail
    }
  })
  const warning = result === 'SucceededWithIssues' ? ' Advisory failure. Result is SucceededWithIssues.' : ''
  const environment = job.environment ? ` Target · ${job.environment}.` : ''
  return {
    name, line, needs: [...needs], result, status: stateOf(result), start, end, steps,
    stage: job.stage || undefined, environment: job.environment,
    outputs: Object.fromEntries(state.outputs), artifact: state.artifact,
    detail: decision.detail + environment + warning, checks: decision.checks
  }
}

export function simulate(plan, model, event) {
  const trigger = queue(plan.trigger, event)
  const parameters = new Map(plan.params.map(p => [p.name, event.parameter ?? p.fallback]))
  const context = { trigger, variables: variablesFor(event), parameters }
  return schedule(plan, model, event, context, execute)
}

export function describe(model, event) {
  const times = Object.entries({ ...model.minutes, ...event.minutes })
    .map(([name, minutes]) => `${name} ${minutes} min`).join(' · ')
  return [
    model.timed && `Available agents · ${event.agents ?? 2}     Parallel jobs · ${event.parallel ?? 2}`,
    times, event.branch, (event.reason || event.branch) && `Build.Reason = ${event.reason ?? 'IndividualCI'}`,
    event.files?.join('\n'),
    event.decision && `Classifier · decision = ${event.decision}`,
    event.buildId && `Build.BuildId = ${event.buildId}`,
    'parameter' in event && `includeCoach = ${event.parameter ?? 'use default'}`,
    event.approval && `If requested · ${model.protectedEnvironment} approval ${event.approval} after ${event.wait ?? 4} min`,
    event.fail && list(event.fail).map(key => `${key} fails`).join('\n'),
    event.cancel && `Run canceled during ${event.cancel}`,
    event.report && `JUnit XML · ${event.report}`
  ].filter(Boolean).join('\n') || 'All commands exit successfully'
}
