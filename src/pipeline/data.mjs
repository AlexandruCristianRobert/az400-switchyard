import { fail, string } from './yaml.mjs'

// Only this single, declarative logging command is interpreted. There is
// no command substitution, shell expansion or execution of the echo text.
export function scriptAction(node) {
  const command = string(node, 'script', 240).trim()
  if (!command.includes('##vso')) return { kind: 'script', key: command }
  const match = /^echo[ \t]+(["'])##vso\[task\.setvariable ([^\]\n]+)\]\$\(decision\)\1$/.exec(command)
  if (!match) fail(node, 'Keep a single quoted task.setvariable command with the supplied $(decision) value.')
  if (/\s/.test(match[2])) fail(node, 'Remove extra spaces around the properties. Write isOutput=true immediately after the separator.')
  const props = new Map()
  for (const part of match[2].replace(/;$/, '').split(';')) {
    const pair = /^(variable|isoutput)=([a-z0-9_.]+)$/i.exec(part)
    const key = pair?.[1].toLowerCase()
    if (!pair || props.has(key)) fail(node, 'Use variable and, optionally, isOutput once each in the logging command.')
    props.set(key, pair[2])
  }
  if (!props.has('variable')) fail(node, 'Give the output a variable name.')
  const variable = string({ value: props.get('variable'), line: node.line }, 'variable', 64)
  if (/^(endpoint|input|secret|path|securefile)/i.test(variable)) {
    fail(node, 'Use a variable name without a reserved prefix. Azure reserves endpoint, input, secret, path and securefile.')
  }
  const flag = props.get('isoutput')?.toLowerCase() ?? 'false'
  if (flag !== 'true' && flag !== 'false') fail(node, 'Set isOutput to true or false.')
  return { kind: 'output', key: 'task.setvariable', variable, exported: flag === 'true' }
}

export function artifactAction(kind, data) {
  const location = string(data[kind], kind)
  if (kind === 'download' && location !== 'current') fail(data[kind], 'This lab downloads only from the current run.')
  if (kind === 'publish' && !/^(?:\.\/|\$\((?:Build\.SourcesDirectory|System\.DefaultWorkingDirectory)\)\/)?[\w-]+\/?$/i.test(location)) {
    fail(data[kind], 'Use the supplied build folder relative to the repository root.')
  }
  if (!data.artifact) fail(data[kind], 'Specify one named artifact for this exercise.')
  const artifact = string(data.artifact, 'artifact')
  if (!/^(?:[\w.-]|\$\(Build\.BuildId\))+$/i.test(artifact)) {
    fail(data.artifact, 'Use an artifact name with letters, digits, dots, hyphens, underscores or $(Build.BuildId).')
  }
  return { kind, key: kind, location, artifact }
}

export function emitOutput(step, state) {
  const value = state.variables.get('decision')
  if (value == null) return { result: 'Failed', detail: 'The classifier has not produced a decision.' }
  if (!step.exported || !step.ref) {
    return {
      result: 'Succeeded',
      detail: !step.exported ? 'The value stays local. isOutput is false.' : 'The output has no named step for the consumer to reference.'
    }
  }
  const name = step.ref + '.' + step.variable
  state.outputs.set(name.toLowerCase(), value)
  return { result: 'Succeeded', detail: `Exported ${name} = ${value}.` }
}

export function transfer(step, state, event) {
  const artifact = step.artifact.replace(/\$\(Build\.BuildId\)/gi, String(event.buildId))
  if (step.kind === 'publish') {
    const folder = step.location.replace(/\/$/, '').replace(/^.*\//, '')
    if (!state.built || folder !== 'dist') return {
      result: 'Failed', detail: `No build output at ${step.location}. This build writes to dist/.`
    }
    state.artifact = artifact
    return { result: 'Succeeded', effect: artifact, detail: `Published dist/ as ${artifact} in this run.` }
  }
  if (!state.upstream.some(job => job.artifact === artifact)) {
    return { result: 'Failed', detail: `No dependency published ${artifact} in this run.` }
  }
  state.downloaded = artifact
  return { result: 'Succeeded', effect: artifact, detail: `Downloaded ${artifact} to this job’s workspace.` }
}
