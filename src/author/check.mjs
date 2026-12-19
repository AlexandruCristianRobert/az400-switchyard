// Compare the parsed fragment to the task's contract. This module never imports
// a worked solution, runs scripts, resolves triggers or contacts a provider.
import { readYaml, InputError } from '../pipeline/yaml.mjs'

const fail = (node, message) => { throw new InputError(node?.line || 1, message) }
const atKey = node => ({ line: node?.keyLine || node?.line || 1 })
const safeKey = key => /^[\w.-]{1,48}$/.test(key) ? '“' + key + '”' : 'That field'
const permissions = [
  'actions', 'artifact-metadata', 'attestations', 'checks', 'code-quality',
  'contents', 'copilot-requests', 'deployments', 'discussions', 'id-token',
  'issues', 'packages', 'pages', 'pull-requests', 'security-events', 'statuses',
  'vulnerability-alerts'
]

// Check the mapping before reading any learner-supplied key. Azure requires a
// leading discriminator on several list items. Other mapping order is flexible.
function fields(node, place, required, { first, optional = [], hints = {} } = {}) {
  if (!node?.fields) fail(node, 'Use a mapping for ' + place + '. Indent its named fields beneath it.')
  const allowed = [...required, ...optional]
  for (const [key, child] of node.fields) {
    if (allowed.includes(key)) continue
    const hint = Object.hasOwn(hints, key) ? hints[key] :
      ['approval', 'approvals', 'reviewers'].includes(key) ?
        'The resource owner manages approvals outside this YAML.' :
        safeKey(key) + ' does not belong in ' + place + ' here. Use ' + required.join(', ') + '.'
    fail(atKey(child), hint)
  }
  for (const key of required) {
    if (!node.fields.has(key)) fail(atKey(node), 'Add “' + key + '” to ' + place + '. Check the indentation of that field.')
  }
  if (first && node.fields.keys().next().value !== first)
    fail(node, 'Azure Pipelines needs “' + first + '” as the first property of ' + place + '.')
  return Object.fromEntries(node.fields)
}
function sequence(node, name, count, reason) {
  if (!node?.items) fail(atKey(node), 'Use a YAML list for ' + name + '. Start each entry with a dash or use square brackets.')
  if (node.items.length !== count) {
    const required = count === 1 ? 'one item' : count + ' items'
    fail(node.items[count] || atKey(node), 'Include ' + required + ' in ' + name + '. ' + reason)
  }
  return node.items
}
function match(node, value, message) {
  if (node?.value !== value) fail(node, message)
}
function unordered(node, label, expected, reason, normalize = value => value) {
  const values = sequence(node, label, expected.length, reason)
  const remaining = new Set(expected.map(normalize))
  for (const item of values) {
    if (typeof item.value !== 'string' || !remaining.delete(normalize(item.value)))
      fail(item, 'Check the entries in ' + label + '. Include each required item exactly once. ' + reason)
  }
  return values
}
function marker(item, command, key = 'script') {
  const row = fields(item, 'the marker step', [key], {
    hints: key === 'script' ? { run: 'Azure Pipelines uses “script” for the requested command step.' } :
      { script: 'A GitHub Actions command step starts with “run”.' }
  })
  // Only an echo of the specified word is supported. Ignore whitespace between
  // the two tokens and a final block-scalar newline. Never evaluate shell text.
  const value = row[key].value
  if (typeof value !== 'string' || !/^echo[ \t]+[\w-]+$/.test(value.trim()) ||
      value.trim().split(/[ \t]+/)[1] !== command)
    fail(row[key], 'Use the single rehearsal command “echo ' + command + '” here.')
}
function inputs(node, required, place) {
  const params = fields(node, place, Object.keys(required))
  for (const [name, expected] of Object.entries(required)) {
    const value = params[name]
    if (typeof value.value !== typeof expected) {
      const kind = typeof expected === 'boolean' ? 'a Boolean literal, true or false' :
        typeof expected === 'number' ? 'a number without quotes' : 'a text value'
      fail(value, 'The input “' + name + '” needs ' + kind + '. This exercise checks the YAML type before conversion.')
    }
    match(value, expected, 'Check the requested value for “' + name + '” in this call.')
  }
}
function targetEnvironment(node, name) {
  const entry = node?.fields ? fields(node, 'environment', ['name']).name : node
  match(entry, name, 'Use the existing environment “' + name + '”. A different name could miss its protections.')
}

function pool(root, guided) {
  const { pool } = fields(root, 'the job fragment', ['pool'], {
    hints: { demands: 'Indent demands inside the pool, alongside its name.' }
  })
  const name = guided ? 'SeatBuilders' : 'RefundAgents'
  const { name: actual, demands } = fields(pool, 'pool', ['name', 'demands'], {
    hints: { vmImage: 'Select the named private pool. Microsoft-hosted image selection cannot target these agents.' }
  })
  match(actual, name, 'Check the private pool name. The required agents belong to “' + name + '”.')
  const tests = guided ? ['Agent.OS -equals Linux', 'TicketSDK'] : ['NetworkZone -equals finance', 'ReceiptTools']
  unordered(demands, 'demands', tests,
    'Compare the required value with -equals. Check tool presence by writing just its capability name.',
    value => value.replace(/[ \t]+/g, ' ').toLowerCase())
}
function join(root, guided) {
  const id = guided ? 'bundle' : 'seal'
  const prereqs = guided ? ['unit', 'contracts'] : ['build', 'scan', 'smoke']
  const labels = guided ? ['self-hosted', 'linux', 'x64', 'ticket-sdk'] : ['self-hosted', 'linux', 'ARM64', 'refund-sdk']
  const job = fields(root, 'the jobs map', [id], {
    hints: { jobs: 'The surrounding workflow already defines jobs. Start this fragment with the new job ID.' }
  })[id]
  const data = fields(job, 'the ' + id + ' job', ['needs', 'runs-on', 'steps'], {
    hints: {
      dependsOn: 'GitHub Actions uses needs to list the jobs that must succeed.',
      pool: 'Select the runner using runs-on in GitHub Actions.',
      if: 'The default success check is required here. List all prerequisites in needs.'
    }
  })
  unordered(data.needs, 'needs', prereqs, 'Every named check must succeed before the new job starts.')
  const runs = data['runs-on']
  const group = runs.fields ? fields(runs, 'runs-on', ['labels']).labels : runs
  const items = unordered(group, 'runs-on', labels,
    'The runner must match all the requested labels.', x => x.toLowerCase())
  if (items[0].value.toLowerCase() !== 'self-hosted') fail(items[0], 'List the self-hosted label first.')
  const [step] = sequence(data.steps, 'steps', 1, 'Only the marker belongs in the rehearsal.')
  marker(step, guided ? 'bundle-tickets' : 'seal-refunds', 'run')
}
function template(root, guided) {
  const { steps } = fields(root, 'the job fragment', ['steps'], {
    hints: { parameters: 'Pass the inputs inside the template step. The referenced file already declares them.' }
  })
  const [call] = sequence(steps, 'steps', 1, 'Insert just the requested step template.')
  const step = fields(call, 'the template step', ['template', 'parameters'], {
    first: 'template',
    hints: {
      with: 'Pass Azure template inputs using parameters. GitHub Actions uses with.',
      uses: 'An Azure step template reference starts with “template”.'
    }
  })
  const path = guided ? 'templates/test.yml' : 'templates/gate.yml'
  if (![path, './' + path].includes(step.template.value))
    fail(step.template, 'Use the requested path relative to the calling file.')
  inputs(step.parameters, guided ? { service: 'tickets', includeLoad: false } :
    { suite: 'refunds', enforce: true, attempts: 2 }, 'the template parameters')
}
function call(root, guided) {
  const id = guided ? 'inspect' : 'verify_refunds'
  const path = '.github/workflows/' + (guided ? 'inspect' : 'verify') + '.yml'
  const { jobs } = fields(root, 'the workflow fragment', ['jobs'], {
    hints: { steps: 'A reusable workflow is called by a job. A step-level call would invoke an action.' }
  })
  const job = fields(jobs, 'jobs', [id])[id]
  const data = fields(job, 'the calling job', ['uses', 'with'], {
    hints: {
      'runs-on': 'The reusable workflow chooses its own runners. The caller only invokes the workflow.',
      steps: 'Call this workflow directly from the job. The reusable workflow owns its steps.',
      secrets: 'This workflow takes ordinary inputs. It needs no secrets.',
      parameters: 'Pass declared workflow inputs under with on the calling job.'
    }
  })
  if (!['./' + path, '$/' + path].includes(data.uses.value))
    fail(data.uses, 'Use the local workflow path beginning with ./ or $/ and omit an @ref suffix.')
  inputs(data.with, guided ? { module: 'seats', extended: false } : { suite: 'refunds', shards: 3 }, 'the workflow inputs')
}
function groups(root, guided) {
  const { variables } = fields(root, 'the settings fragment', ['variables'])
  const names = guided ? ['TicketShared'] : ['RailShared', 'RefundShared']
  const list = sequence(variables, 'variables', names.length + 1, 'Give each group and the local setting separate list entries.')
  for (const [i, name] of names.entries()) {
    const entry = fields(list[i], 'group reference ' + (i + 1), ['group'], { first: 'group' })
    match(entry.group, name, 'Check the order of the groups. Reference “' + name + '” here.')
  }
  const setting = fields(list.at(-1), 'the local variable', ['name', 'value', 'readonly'], { first: 'name' })
  match(setting.name, guided ? 'releaseRing' : 'deployRegion', 'Use the requested local variable name.')
  match(setting.value, guided ? 'staff' : 'northeurope', 'Check the local setting’s value.')
  if (!/^(true|yes|y|on)$/i.test(String(setting.readonly.value)))
    fail(setting.readonly, 'Lock the local value against later changes with readonly set to true.')
}
function upstream(root, guided) {
  const { trigger, resources } = fields(root, 'the pipeline fragment', ['trigger', 'resources'])
  match(trigger, 'none', 'Disable direct push CI with the top-level trigger. Keep the completion trigger inside the resource.')
  const { pipelines } = fields(resources, 'resources', ['pipelines'])
  const [producer] = sequence(pipelines, 'pipelines', 1, 'This release follows one build pipeline.')
  const source = fields(producer, 'the pipeline resource', ['pipeline', 'source', 'trigger'], {
    first: 'pipeline',
    hints: {
      branch: 'A resource branch chooses a default version for manual or scheduled runs. Filter completion events under trigger.branches.',
      branches: 'The branch filters belong under the resource’s trigger.',
      version: 'Let the qualifying completion select the resource run. A default version is unnecessary here.'
    }
  })
  match(source.pipeline, guided ? 'ticketBuild' : 'refundBuild', 'Use the local resource alias in pipeline. The actual build name belongs in source.')
  match(source.source, guided ? 'Tickets-CI' : 'Refunds-CI', 'The source value must identify the build pipeline by name.')
  if (!source.trigger.fields) fail(source.trigger, 'Filter the resource trigger to qualifying branches. A value of true would accept every branch.')
  const event = fields(source.trigger, 'the resource trigger', ['branches'], { optional: ['enabled'] })
  if (event.enabled && !/^(true|yes|y|on)$/i.test(String(event.enabled.value)))
    fail(event.enabled, 'This completion trigger must stay enabled.')
  const branch = event.branches
  const filter = branch.items ? { include: branch } :
    fields(branch, 'the branch filter', ['include'], { optional: ['exclude'] })
  const refs = guided ? ['refs/heads/main'] : ['refs/heads/main', 'refs/heads/hotfix/*']
  unordered(filter.include, 'included branches', refs, 'Use the requested full refs, including each prefix and wildcard.')
  if (guided) {
    if (filter.exclude) sequence(filter.exclude, 'excluded branches', 0, 'No exclusion is required for the single branch.')
  } else {
    if (!filter.exclude) fail(atKey(branch), 'The wildcard also covers the demo branch. Add an exclusion for that exact ref.')
    unordered(filter.exclude, 'excluded branches', ['refs/heads/hotfix/demo'], 'Only the demo branch is exempt.')
  }
}
function download(root, guided) {
  const { steps } = fields(root, 'the job fragment', ['steps'])
  const items = sequence(steps, 'steps', guided ? 1 : 2, 'Use a separate download for each requested artifact.')
  const downloads = guided ? [['ticketBuild', 'contracts', '**/*.json']] :
    [['current', 'audit'], ['refundBuild', 'service', 'linux/**/*.zip']]
  for (const [i, [run, artifact, pattern]] of downloads.entries()) {
    const keys = pattern ? ['download', 'artifact', 'patterns'] : ['download', 'artifact']
    const data = fields(items[i], 'download step ' + (i + 1), keys, {
      first: 'download',
      hints: {
        task: 'Practise the download shortcut here. It selects a run by keyword or resource alias.',
        pattern: 'The shortcut uses “patterns” even for a single file pattern.',
        ...(!pattern && { patterns: 'Fetch the entire audit artifact. Leave the pattern off this step.' })
      }
    })
    match(data.download, run, run === 'current' ?
      'The first artifact belongs to this run. Select current for that download.' :
      'Use the triggering resource alias. The current keyword selects artifacts from this pipeline instead.')
    match(data.artifact, artifact, 'Choose the artifact named “' + artifact + '” from this run.')
    if (pattern && (typeof data.patterns.value !== 'string' || data.patterns.value.trim() !== pattern))
      fail(data.patterns, 'Match the literal glob in the task. The pattern starts inside the named artifact.')
  }
}
function environment(root, guided) {
  const { jobs } = fields(root, 'the stage fragment', ['jobs'])
  const [job] = sequence(jobs, 'jobs', 1, 'Use one deployment job here.')
  const data = fields(job, 'the deployment job', ['deployment', 'environment', 'strategy'], {
    first: 'deployment',
    hints: {
      job: 'Start a deployment job with “deployment” so it can target the protected environment.',
      steps: 'Place deployment steps inside a strategy and lifecycle hook.',
      runOnce: 'Nest runOnce under strategy in this job.'
    }
  })
  match(data.deployment, guided ? 'PreviewSeats' : 'ReleaseRefunds', 'Check the deployment job ID. Use the environment name in its separate field.')
  targetEnvironment(data.environment, guided ? 'seats-preview' : 'refunds-prod')
  const { runOnce } = fields(data.strategy, 'strategy', ['runOnce'])
  const { deploy } = fields(runOnce, 'runOnce', ['deploy'], {
    hints: { steps: 'Place the steps inside the deploy hook of runOnce.' }
  })
  const { steps } = fields(deploy, 'the deploy hook', ['steps'])
  const items = sequence(steps, 'deploy steps', guided ? 1 : 2, guided ?
    'Keep automatic downloads and include only the marker.' : 'First suppress automatic downloads, then print the marker.')
  if (!guided) {
    const first = fields(items[0], 'the first deploy step', ['download'], {
      first: 'download', hints: { script: 'Disable automatic downloads before the marker step.' }
    })
    match(first.download, 'none', 'Set download to none to suppress the automatic artifact transfer.')
  }
  marker(items.at(-1), guided ? 'preview-seats' : 'release-refunds')
}
function rolling(root, guided) {
  const { strategy } = fields(root, 'the deployment fragment', ['strategy'])
  const { rolling } = fields(strategy, 'strategy', ['rolling'], {
    hints: { runOnce: 'The VM targets need a rolling strategy so the deployment can advance in batches.' }
  })
  const hooks = fields(rolling, 'rolling', ['maxParallel', 'deploy', 'postRouteTraffic'], {
    hints: {
      routeTraffic: 'Use the hook after traffic moves. The routeTraffic hook is for the routing action itself.',
      steps: 'Each lifecycle hook has its own steps. Nest them under deploy or postRouteTraffic.'
    }
  })
  if (String(hooks.maxParallel.value) !== (guided ? '3' : '25%'))
    fail(hooks.maxParallel, guided ? 'Use an absolute cap of three VMs. Omit the percent sign.' :
      'Use the requested percentage. A plain number caps a fixed number of VMs and cannot scale with this fleet.')
  for (const [key, command] of [['deploy', 'update-'], ['postRouteTraffic', 'check-']]) {
    const hook = fields(hooks[key], 'the ' + key + ' hook', ['steps'])
    const [item] = sequence(hook.steps, key + ' steps', 1, 'Separate the update and the after-routing check.')
    marker(item, command + (guided ? 'seats' : 'refunds'))
  }
}
function token(root, guided) {
  const job = fields(root, 'the existing job', ['environment', 'permissions'], {
    hints: {
      jobs: 'The workflow and job already exist. Supply only the two job-level fields.',
      'id-token': 'Indent the OIDC grant inside the job’s permissions block.',
      secrets: 'This job uses federated sign-in. Keep credentials out of the editor.'
    }
  })
  targetEnvironment(job.environment, guided ? 'tickets-preview' : 'refunds-prod')
  if (!job.permissions.fields)
    fail(job.permissions, 'List the individual permissions needed by this job. Broad permission presets cannot express the requested access.')
  const required = guided ? ['id-token', 'packages'] : ['id-token', 'contents', 'packages']
  const grants = fields(job.permissions, 'the permissions block', required, { optional: permissions })
  for (const [name, node] of Object.entries(grants)) {
    if (name === 'id-token') match(node, 'write', 'The OIDC token request needs write on id-token. Azure roles still govern access to Azure.')
    else if (!required.includes(name)) match(node, 'none', 'The job needs no “' + name + '” grant. Omit that scope or explicitly disable it.')
    else match(node, 'read', name === 'contents' ?
      'The checkout needs read access to repository contents. No write operation is requested.' :
      'The image download needs read access to packages. No publication is requested.')
  }
}
const validators = { pool, 'gh-join': join, template, 'gh-call': call, groups, upstream, download, environment, rolling, 'gh-token': token }

const emptyField = {
  demands: 'Add a list under demands. One entry checks the value and the other checks for a tool.',
  parameters: 'Place the template input names and values under parameters.',
  runOnce: 'Add the deploy hook under runOnce before writing its steps.',
  steps: 'Add a list of steps here. Each step should occupy its own list item.',
  permissions: 'Put the job’s named grants under permissions.',
  branches: 'Give the completion trigger a list of branch filters.',
  with: 'List the reusable workflow’s input names and values under with.'
}
const rejected = (line, message) => ({ passed: false, errors: [{ line, message }] })
export function check(id, phase, text) {
  if (typeof id !== 'string' || !Object.hasOwn(validators, id) || !['guided', 'independent'].includes(phase))
    return rejected(1, 'Choose a writing task from this workshop.')
  if (typeof text === 'string' && text.length > 16000) return rejected(1, 'Keep this exercise within 16,000 characters.')
  if (typeof text !== 'string' || !text.trim())
    return rejected(1, 'Write your YAML fragment in the editor before checking it.')
  try {
    validators[id](readYaml(text), phase === 'guided')
    return { passed: true, errors: [] }
  } catch (error) {
    if (!(error instanceof InputError)) return rejected(1, 'This fragment could not be read. Use one short, plain YAML document.')
    const lines = text.split(/\r\n?|\n/)
    const line = Math.max(1, Math.min(error.line || 1, lines.length))
    if (id === 'download' && /patterns\s*:\s*\*/.test(lines[line - 1]))
      return rejected(line, 'Quote the file pattern. A leading star has a special meaning in YAML.')
    if (error.message === 'Enter a pipeline with jobs or stages.')
      return rejected(1, 'Add the requested YAML fields. Comments alone leave the fragment empty.')
    if (error.message.startsWith('A value is missing.')) {
      const key = lines[line - 1].match(/^\s*([A-Za-z]+)\s*:\s*(?:#.*)?$/)?.[1]
      if (key && Object.hasOwn(emptyField, key)) return rejected(line, emptyField[key])
    }
    return rejected(line, error.message)
  }
}
