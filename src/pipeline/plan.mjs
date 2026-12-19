import { bool, fail, identifier, list, mapping, plainLabel, readYaml, string } from './yaml.mjs'
import { condition, validate } from './expressions.mjs'
import { pattern, trigger } from './patterns.mjs'
import { artifactAction, scriptAction } from './data.mjs'
import { graph } from './graph.mjs'

function first(node, labels) {
  const key = node.fields?.keys().next().value
  if (!labels.includes(key)) fail(node, `Start this entry with ${labels.join(' or ')}.`)
  return key
}

function dependencies(node, defaults = []) {
  if (!node) return defaults
  const refs = node.items ? list(node, 'dependsOn', 16, true) : [node]
  const needs = refs.map(ref => identifier(ref, 'dependsOn'))
  if (new Set(needs).size !== needs.length) fail(node, 'List each dependency once.')
  return needs
}

function report(data) {
  const task = string(data.task, 'task')
  if (task.toLowerCase() !== 'publishtestresults@2') fail(data.task, 'The only task in this lab is PublishTestResults@2.')
  const inputs = data.inputs ? mapping(data.inputs, 'PublishTestResults@2 inputs', [
    'testResultsFormat', 'testResultsFiles', 'failTaskOnFailedTests', 'failTaskOnMissingResultsFile'
  ]) : {}
  if (inputs.testResultsFormat && string(inputs.testResultsFormat, 'testResultsFormat').toLowerCase() !== 'junit') {
    fail(inputs.testResultsFormat, 'The simulated runner produces JUnit XML. Only that format is available here.')
  }
  return {
    kind: 'report', key: 'PublishTestResults@2',
    files: inputs.testResultsFiles ? pattern(inputs.testResultsFiles, 'testResultsFiles') : '**/TEST-*.xml',
    failTests: bool(inputs.failTaskOnFailedTests, 'failTaskOnFailedTests'),
    failMissing: bool(inputs.failTaskOnMissingResultsFile, 'failTaskOnMissingResultsFile')
  }
}

function stepName(node) {
  const name = string(node, 'step name', 64)
  if (!/^[-_A-Za-z0-9]+$/.test(name)) {
    fail(node, 'Use letters, digits, hyphens and underscores in a step name.')
  }
  return name
}

function step(node) {
  const kind = first(node, ['script', 'bash', 'task', 'publish', 'download'])
  const allowed = [kind, 'displayName', 'name', 'condition', 'continueOnError']
  if (kind === 'task') allowed.push('inputs')
  if (kind === 'publish' || kind === 'download') allowed.push('artifact')
  const data = mapping(node, 'step', allowed)
  const action = kind === 'task' ? report(data)
    : kind === 'publish' || kind === 'download' ? artifactAction(kind, data)
    : scriptAction(data[kind])
  return {
    ...action,
    ref: data.name && stepName(data.name),
    label: data.displayName ? plainLabel(data.displayName) : action.key,
    line: node.line, condition: condition(data.condition),
    advisory: bool(data.continueOnError, 'continueOnError')
  }
}

function steps(node) {
  const result = list(node, 'steps').flatMap(item => {
    const key = item.fields?.keys().next().value
    if (!key?.startsWith('${{')) return [step(item)]
    const guard = /^\$\{\{\s*if\s+(.+)\s*\}\}$/.exec(key)
    if (!guard || item.fields.size !== 1) fail(item, 'Use one template if expression with a list of steps.')
    const template = condition({ value: guard[1], line: item.line })
    return list(item.fields.get(key), 'conditional steps').map(child => ({ ...step(child), template }))
  })
  if (result.length > 16) fail(node, 'Use up to 16 steps in this job.')
  const seen = new Set()
  for (const step of result) {
    if (!step.ref) continue
    const key = step.ref.toLowerCase()
    if (seen.has(key)) fail(step, `Duplicate step name ${step.ref}.`)
    seen.add(key)
  }
  return result
}

function parameter(node) {
  first(node, ['name'])
  const fields = mapping(node, 'parameter', ['name', 'type', 'default', 'displayName'], ['type', 'default'])
  if (fields.displayName) plainLabel(fields.displayName)
  if (fields.type.value !== 'boolean') fail(fields.type, 'Use a Boolean parameter in this exercise.')
  return { name: identifier(fields.name, 'parameter'), fallback: bool(fields.default, 'default'), line: node.line }
}

function deployment(data) {
  const environment = data.environment.fields
    ? mapping(data.environment, 'environment', ['name'], ['name']).name : data.environment
  const { runOnce } = mapping(data.strategy, 'strategy', ['runOnce'], ['runOnce'])
  const lifecycle = ['preDeploy', 'deploy', 'routeTraffic', 'postRouteTraffic']
  const hooks = mapping(runOnce, 'runOnce', [...lifecycle, 'on'], ['deploy'])
  const actions = []
  function collect(hook, node) {
    if (!node) return
    const config = mapping(node, `${hook} hook`, ['steps'], ['steps'])
    actions.push(...steps(config.steps).map(step => ({ ...step, hook })))
  }
  for (const phase of lifecycle) collect(phase, hooks[phase])
  if (hooks.on) {
    const terminal = mapping(hooks.on, 'on', ['failure', 'success'])
    if (!terminal.failure && !terminal.success) fail(hooks.on, 'Add a failure or success hook.')
    collect('on.failure', terminal.failure)
    collect('on.success', terminal.success)
  }
  if (actions.length > 16) fail(runOnce, 'Keep the deployment within 16 steps in this exercise.')
  return {
    environment: string(environment, 'environment'),
    environmentLine: environment.line,
    steps: actions
  }
}

function job(node) {
  const kind = first(node, ['job', 'deployment'])
  const required = kind === 'job' ? ['steps'] : ['environment', 'strategy']
  const data = mapping(node, kind, [kind, 'dependsOn', 'condition', 'displayName', ...required], required)
  if (data.displayName) plainLabel(data.displayName)
  return {
    kind, name: identifier(data[kind], kind), line: node.line,
    needs: dependencies(data.dependsOn), edge: data.dependsOn,
    condition: condition(data.condition),
    ...(kind === 'job' ? { steps: steps(data.steps) } : deployment(data))
  }
}

function jobList(node, parameters) {
  const jobs = graph(list(node, 'jobs').map(job), 'job')
  for (const current of jobs) {
    const names = jobs.filter(j => j !== current).map(j => j.name)
    validate(current.condition, { kind: 'job', names, parameters })
    for (const step of current.steps) {
      validate(step.condition, { kind: 'step', names, parameters })
      if (step.template) validate(step.template, { kind: 'template', parameters })
    }
  }
  return jobs
}

function stageList(node, parameters) {
  const stages = []
  for (const stage of list(node, 'stages', 8)) {
    first(stage, ['stage'])
    const data = mapping(stage, 'stage', ['stage', 'displayName', 'dependsOn', 'condition', 'jobs'], ['jobs'])
    if (data.displayName) plainLabel(data.displayName)
    stages.push({
      name: identifier(data.stage, 'stage'), line: stage.line,
      needs: dependencies(data.dependsOn, stages.length ? [stages.at(-1).name] : []),
      edge: data.dependsOn ?? stage, condition: condition(data.condition),
      jobs: jobList(data.jobs, parameters)
    })
  }
  for (const stage of stages) {
    const names = stages.filter(s => s !== stage).map(s => s.name)
    validate(stage.condition, { kind: 'stage', names, parameters })
  }
  return graph(stages, 'stage')
}

export function compile(text) {
  const root = readYaml(text)
  const data = mapping(root, 'this pipeline', ['parameters', 'jobs', 'stages', 'trigger'])
  if (Boolean(data.jobs) === Boolean(data.stages)) fail(root, 'Use either jobs or stages at the top level.')
  const params = data.parameters ? list(data.parameters, 'parameters', 1).map(parameter) : []
  const parameters = params.map(p => p.name)
  const stages = data.stages ? stageList(data.stages, parameters) : [{
    name: '', needs: [], parents: [], line: root.line,
    condition: condition(), jobs: jobList(data.jobs, parameters)
  }]
  const jobs = stages.flatMap(stage => stage.jobs.map(job => ({ ...job, stage: stage.name })))
  if (new Set(jobs.map(job => job.name)).size !== jobs.length) fail(root, 'Use a distinct job name across the stages in this exercise.')
  return { stages, jobs, params, trigger: trigger(data.trigger) }
}

// A fixed command is the identity of a simulation fixture. Never execute,
// evaluate, or assume successful completion of an arbitrary script.
export function checkScope(plan, reference, model) {
  if (plan.params[0]?.name !== reference.params[0]?.name) {
    fail(plan.params[0], 'Keep the parameter declaration from this exercise.')
  }
  if (plan.trigger && !reference.trigger) fail(plan.trigger, 'This exercise starts with an existing run. Edit trigger in the push-filter exercise.')
  for (const stage of plan.stages) {
    if (!reference.stages.some(s => s.name === stage.name)) fail(stage, 'Keep the original stages and stage names in this exercise.')
  }
  for (const job of plan.jobs) {
    const expected = reference.jobs.find(j => j.name === job.name)
    if (!expected) fail(job, `Keep the supplied job names. Check ${job.name}.`)
    if (job.stage !== expected.stage) fail(job, `Keep ${job.name} in the ${expected.stage} stage.`)
    if (job.kind !== expected.kind) fail(job, `Use ${expected.kind} for ${job.name}.`)
    if (job.environment && !model.environments?.includes(job.environment)) {
      fail({ line: job.environmentLine }, `Choose a configured environment. Available here — ${model.environments.join(', ')}.`)
    }
    if (expected.steps.length !== job.steps.length) fail(job, `Keep all ${expected.steps.length} supplied steps in ${job.name}.`)
    if (job.kind === 'deployment') {
      const unused = [...expected.steps]
      for (const step of job.steps) {
        const index = unused.findIndex(s => s.kind === step.kind && s.key === step.key)
        if (index < 0) fail(step, 'Use each supplied deployment command exactly once. Move commands between lifecycle hooks as needed.')
        unused.splice(index, 1)
      }
      continue
    }
    for (const [index, step] of job.steps.entries()) {
      const source = expected.steps[index]
      if (step.kind !== source.kind || step.key !== source.key) {
        fail(step, `Restore “${source.key}” here. The lab only models the supplied steps.`)
      }
    }
  }
  for (const original of reference.jobs) {
    if (!plan.jobs.some(j => j.name === original.name)) fail(null, `Restore the ${original.name} job.`)
  }
}
