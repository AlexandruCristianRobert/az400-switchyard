import { bool, fail, list, mapping, plainLabel, readYaml, string } from './yaml.mjs'
import { graph } from './graph.mjs'
import { parseIf } from './actions-expressions.mjs'
import { eventNames, parseEvents } from './actions-events.mjs'
import { checkout } from './actions-fixtures.mjs'
import { login, loginInputs, permissions } from './actions-access.mjs'

function id(node) {
  const name = string(node, 'id', 64)
  if (!/^[a-z_][a-z0-9_-]*$/i.test(name)) fail(node, 'Begin an id with a letter or underscore. Use letters, digits, hyphens and underscores.')
  return name
}

function prerequisites(node) {
  if (!node) return []
  const names = (node.items ? list(node, 'needs') : [node]).map(id)
  if (new Set(names).size !== names.length) fail(node, 'List each prerequisite once in needs.')
  return names
}

function environmentVariables(node) {
  if (!node) return []
  const fields = mapping(node, 'env', ['TARGET', 'TRACK', 'GH_TOKEN'])
  return Object.entries(fields).map(([name, value]) => {
    if (name === 'GH_TOKEN') {
      if (!/^\$\{\{\s*(?:github\.token|secrets\.GITHUB_TOKEN)\s*\}\}$/.test(value.value)) {
        fail(value, 'Use the supplied GitHub token expression. Never enter an actual token.')
      }
      return [name, 'symbolic']
    }
    const text = plainLabel(value, name)
    if (!/^[\w./-]+$/.test(text)) fail(value, 'Use a single literal value for this environment variable.')
    return [name, text]
  })
}

function outputLinks(node, steps) {
  if (!node) return []
  if (!node.fields || node.fields.size > 8) fail(node, 'Map up to eight job output names to step outputs.')
  const prior = steps.map(step => step.ref).filter(Boolean)
  return [...node.fields].map(([key, value]) => {
    const name = id({ value: key, line: value.keyLine })
    const binding = parseIf(value, { prior }).tree
    if (!value.value?.trim?.().startsWith('${{') || binding.root !== 'steps' || binding.path[1] !== 'outputs') {
      fail(value, 'Use a complete step-output expression for this job output.')
    }
    return { name, ref: binding.path[0], key: binding.path[2] }
  })
}

function readEnvironment(node) {
  if (!node) return undefined
  const name = node.fields ? mapping(node, 'environment', ['name'], ['name']).name : node
  return plainLabel(name, 'environment').toLowerCase()
}

function action(kind, node) {
  const key = string(node, kind, 256).trim()
  if (kind === 'uses' && ![checkout, login].includes(key)) fail(node, 'Keep the supplied action and commit reference.')
  if (kind !== 'run' || !key.startsWith('echo')) return { kind, key }
  // Parse a single simulated write, never a general shell command.
  const command = key.replace(/\$\{([A-Z_]+)\}/g, (_, name) => '$' + name)
  const match = /^echo[ \t]+"([a-zA-Z_][a-zA-Z0-9_-]*)=\$(GITHUB_REF_NAME|DECISION)"[ \t]*>>[ \t]*("?)\$(GITHUB_ENV|GITHUB_OUTPUT)\3$/.exec(command)
  if (!match) fail(node, 'Keep one supplied echo command and append it to GITHUB_ENV or GITHUB_OUTPUT.')
  return { kind: 'file', key: match[2], target: match[1], file: match[4] }
}

function readSteps(node, needs) {
  const prior = []
  return list(node, 'steps').map(item => {
    const data = mapping(item, 'step', ['id', 'name', 'run', 'uses', 'if', 'continue-on-error', 'env', 'with'])
    if (Boolean(data.run) === Boolean(data.uses)) fail(item, 'Use one run or uses entry per step.')
    const kind = data.uses ? 'uses' : 'run'
    const instruction = action(kind, data[kind])
    if (instruction.key === login) {
      if (!data.with) fail(item, 'Supply the three configured Azure Login identifiers under with.')
      instruction.inputs = loginInputs(data.with)
    } else if (data.with) fail(data.with, 'Only the supplied Azure Login action takes inputs in this exercise.')
    const condition = parseIf(data.if, { needs, prior })
    const ref = data.id && id(data.id)
    if (ref && prior.includes(ref)) fail(data.id, `Duplicate step id ${ref}.`)
    if (ref) prior.push(ref)
    return {
      line: item.line, ref, ...instruction, condition, env: environmentVariables(data.env),
      label: data.name ? plainLabel(data.name, 'name') : instruction.key === login ? 'Azure Login'
        : kind === 'uses' ? 'Checkout' : instruction.file ?? instruction.key,
      advisory: bool(data['continue-on-error'], 'continue-on-error')
    }
  })
}

function readJob(name, item, defaults) {
  const data = mapping(item, 'job', ['name', 'runs-on', 'steps', 'needs', 'if', 'env', 'outputs', 'environment', 'permissions'], ['runs-on', 'steps'])
  if (data.name) plainLabel(data.name, 'name')
  if (data['runs-on'].value !== 'ubuntu-latest') fail(data['runs-on'], 'The supplied workflows use ubuntu-latest.')
  const needs = prerequisites(data.needs)
  const steps = readSteps(data.steps, needs)
  return {
    name: id({ value: name, line: item.keyLine }), line: item.keyLine,
    needs, edge: data.needs, condition: parseIf(data.if, { needs }),
    steps, env: environmentVariables(data.env), links: outputLinks(data.outputs, steps),
    permissions: permissions(data.permissions, defaults),
    environment: readEnvironment(data.environment), environmentLine: data.environment?.line
  }
}

export function compile(text) {
  const root = readYaml(text, {
    emptyMaps: eventNames,
    tagHint: 'YAML reads a leading ! as a tag. Wrap a condition in ${{ }} or quote the whole negative pattern.'
  })
  const data = mapping(root, 'workflow', ['name', 'on', 'permissions', 'jobs', 'env'], ['on', 'jobs'])
  if (data.name) plainLabel(data.name, 'name')
  const defaults = permissions(data.permissions)
  if (!data.jobs.fields?.size || data.jobs.fields.size > 16) fail(data.jobs, 'Use a mapping of up to 16 jobs under jobs.')
  const jobs = [...data.jobs.fields].map(([name, config]) => readJob(name, config, defaults))
  return { jobs: graph(jobs, 'job', 'needs'), events: parseEvents(data.on), line: data.on.keyLine, env: environmentVariables(data.env) }
}

export function checkScope(plan, reference, model) {
  function checkEnv(scope, node, cliStep = false) {
    for (const [key] of scope) {
      if (!model.env?.includes(key)) fail(node, 'Keep only the variables supplied in this exercise.')
      if (key === 'GH_TOKEN' && !cliStep) fail(node, 'Keep the token binding local to the issue comment step.')
    }
  }
  checkEnv(plan.env, plan)
  if (!model.filters) {
    const changed = [...plan.events].some(([name, rule]) =>
      !reference.events.has(name) || rule.paths || rule.branches)
    if (changed || plan.events.size !== reference.events.size) fail(plan, 'Keep the events supplied in this workflow. Edit filters in the event exercise.')
  }
  for (const job of plan.jobs) {
    const original = reference.jobs.find(item => item.name === job.name)
    if (!original) fail(job, `Keep the supplied job ids. Check ${job.name}.`)
    checkEnv(job.env, job)
    if (job.links.length && !original.links.length) fail(job, 'Only map outputs on the job that produces them in this exercise.')
    if (job.environment && (!original.environment || !model.environments?.includes(job.environment))) {
      fail({ line: job.environmentLine }, 'Use a configured environment on the supplied deployment job.')
    }
    if (job.steps.length !== original.steps.length) fail(job, `Keep the ${original.steps.length} supplied steps in ${job.name}.`)
    for (const [index, step] of job.steps.entries()) {
      checkEnv(step.env, step, step.key.startsWith('gh issue comment '))
      const expected = original.steps[index]
      if (step.kind !== expected.kind || step.key !== expected.key) fail(step, `Restore the supplied ${expected.kind} step in ${job.name}. Arbitrary commands are outside this exercise.`)
    }
  }
  for (const job of reference.jobs) if (!plan.jobs.some(item => item.name === job.name)) fail(null, `Restore the ${job.name} job.`)
}
