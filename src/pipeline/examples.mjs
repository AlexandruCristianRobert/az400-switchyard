// Only challenge metadata is exposed by the UI. The inputs below each
// exercise describe external events instead of matching a required edit.
export function source(label, path, view = 'azure-devops') {
  return { label, url: `https://learn.microsoft.com/en-us/azure/devops/pipelines/${path}?view=${view}` }
}

export const jobs = source('Jobs and dependencies', 'process/phases')
export const conditions = source('Pipeline conditions', 'process/conditions')
export const expressions = source('Expressions and status checks', 'process/expressions')
export const variables = source('Predefined build variables', 'build/variables')
export const logging = source('Logging commands', 'scripts/logging-commands')
export const outputs = source('Output variables', 'process/variables')
export const main = 'refs/heads/main'
export const release = 'refs/heads/releases/winter'

export function exercise(meta, solution, mistakes, cases, model = {}) {
  let starter = solution
  for (const [correct, broken] of mistakes) {
    if (!starter.includes(correct)) throw new Error(`Missing edit in ${meta.id}`)
    starter = starter.replace(correct, () => broken)
  }
  return {
    challenge: { platform: 'Azure Pipelines', ...meta, cases: cases.length, starter, solution },
    cases,
    ...model
  }
}

export const scenario = (label, data = {}) => ({ label, ...data })

export const classifierCases = [
  scenario('Eligible bundle', { decision: 'yes' }),
  scenario('Withheld bundle', { decision: 'no' }),
  scenario('Pending review', { decision: 'pending' }),
  scenario('Integrity failure', { decision: 'yes', fail: 'npm run verify:bundle' }),
  scenario('Canceled inspection', { decision: 'yes', cancel: 'npm run verify:bundle' }),
  scenario('Classifier fails', { decision: 'yes', fail: 'npm run classify' })
]
