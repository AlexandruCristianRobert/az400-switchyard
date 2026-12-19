import { exercises as azureExercises } from './catalog.mjs'
import { actionExercises } from './actions-catalog.mjs'
import { compile, checkScope } from './plan.mjs'
import { describe, simulate } from './engine.mjs'
import * as actionsPlan from './actions-plan.mjs'
import * as actionsEngine from './actions-engine.mjs'
import { permissionDifference } from './actions-access.mjs'
import { explain } from './explain.mjs'
import { InputError } from './yaml.mjs'

const exercises = [...azureExercises, ...actionExercises]
const pipelines = { compile, checkScope, describe, simulate }
const actions = { ...actionsPlan, ...actionsEngine }
export const challenges = exercises.map(exercise => exercise.challenge)

function compare(actual, target, model) {
  if (actual.queued !== target.queued) {
    const requirement = target.queued ? 'A run should be queued.' : 'This event should not queue a run.'
    return [requirement, actual.cause].filter(Boolean).join(' ')
  }
  for (const expected of target.stages) {
    const stage = actual.stages.find(s => s.name === expected.name)
    if (stage.gate !== expected.gate) {
      const deployment = actual.jobs.find(job => job.stage === stage.name && job.environment)
      if (stage.gate) {
        return `${stage.name} requested approval unnecessarily. Check the stage condition before requesting the resource.`
      }
      if (stage.yes && deployment) {
        return `${deployment.name} targets ${deployment.environment}. Use ${model.protectedEnvironment} to request the required approval.`
      }
      return `${stage.name} missed the required approval on ${model.protectedEnvironment}. ${stage.detail}`
    }
    if (stage.yes !== expected.yes) {
      return `Stage ${stage.name} ${stage.yes ? 'started but should be skipped' : 'was skipped but should run'}. ${stage.detail}`
    }
    if (stage.yes && stage.start !== expected.start) {
      return `Stage ${stage.name} started at minute ${stage.start}. It should start at minute ${expected.start}. Check its dependencies.`
    }
  }
  for (const expected of target.jobs) {
    const job = actual.jobs.find(j => j.name === expected.name)
    if (job.permissions) {
      const difference = permissionDifference(job, expected)
      if (difference) return difference
    }
    if (job.gate !== expected.gate) return job.gate
      ? `${job.name} requested a review even though it should have been skipped. ${job.detail}`
      : `${job.name} missed the required review on ${model.protectedEnvironment}. ${job.detail}`
    if (job.environment !== expected.environment && job.status !== 'skipped') {
      return `${job.name} targeted ${job.environment ?? 'no environment'}. The required environment is ${expected.environment}.`
    }
    if ((job.status === 'skipped') !== (expected.status === 'skipped')) {
      const difference = job.status === 'skipped' ? 'was skipped but should run' : 'ran but should be skipped'
      return `${job.name} ${difference}. ${job.detail}`
    }
    if (expected.steps.length !== job.steps.length) {
      const extra = job.steps.find(step => !expected.steps.some(target => target.key === step.key))
      const missing = expected.steps.find(target => !job.steps.some(step => step.key === target.key))
      return extra ? `Remove ${extra.name} from the compiled plan for this input. A skipped step is still present.`
        : `The compiled plan is missing ${missing.name} for this input. Check the template condition.`
    }
    for (const [index, target] of expected.steps.entries()) {
      const step = job.steps[index]
      if (target.hook) {
        const actualStep = job.steps.find(item => item.key === target.key)
        if (actualStep?.hook !== target.hook) {
          return `${target.name} belongs in ${target.hook}. It is currently in ${actualStep?.hook ?? 'no hook'}.`
        }
      }
      if (step.key !== target.key) return `Expected ${target.name} at step ${index + 1} of ${job.name}.`
      if (target.effect === 'published' && step.effect !== 'published') {
        return `${job.name} should publish the JUnit report. ${step.name} returned ${step.result}. ${step.detail}`
      }
      if (step.result !== target.result) {
        return `${job.name} · ${step.name} returned ${step.result}. Expected ${target.result}. ${step.detail}`
      }
      if (step.outcome !== target.outcome) return `${step.name} had outcome ${step.outcome}. Expected ${target.outcome}.`
      if (step.effect !== target.effect) {
        if (target.effect === 'GITHUB_ENV') {
          return `${job.name} wrote to GITHUB_OUTPUT. Later steps in this job need an environment variable from GITHUB_ENV.`
        }
        if (target.effect === 'GITHUB_OUTPUT') {
          return `${job.name} wrote to GITHUB_ENV. Map a step output from GITHUB_OUTPUT to a job output for the next runner.`
        }
        return `${job.name} · ${step.name} produced ${step.effect ?? 'nothing'}. Expected ${target.effect ?? 'no effect'}.`
      }
    }
    if (job.result !== expected.result) {
      return `${job.name} returned ${job.result}. Expected ${expected.result}. ${job.detail}`
    }
    if (model.timed && actual.slots > 1 && job.status !== 'skipped' && job.start !== expected.start) {
      const missing = expected.needs.find(name => !job.needs.includes(name))
      const unnecessary = job.needs.find(name => !expected.needs.includes(name))
      const cue = unnecessary ? ` Check the extra wait for ${unnecessary}.`
        : missing ? ` Add the wait for ${missing}.` : ' Check which jobs could start together.'
      return `${job.name} started at minute ${job.start}. It should start at minute ${expected.start}.${cue}`
    }
  }
  return ''
}

function reject(line, message) {
  return { passed: false, errors: [{ line, message }], runs: [] }
}

export function assess(id, yamlText) {
  const model = exercises.find(item => item.challenge.id === id)
  if (!model) return reject(1, 'Choose an available pipeline exercise.')
  const engine = model.challenge.platform === 'GitHub Actions' ? actions : pipelines
  try {
    const plan = engine.compile(yamlText)
    const reference = engine.compile(model.challenge.solution)
    engine.checkScope(plan, reference, model)
    const runs = model.cases.map(event => {
      const actual = engine.simulate(plan, model, event)
      const target = engine.simulate(reference, model, event)
      const mismatch = compare(actual, target, model)
      return {
        label: event.label, passed: !mismatch, inputs: engine.describe(model, event),
        queued: actual.queued,
        reason: mismatch || explain(actual, target.jobs.at(-1), model),
        stages: actual.stages, jobs: actual.jobs
      }
    })
    return { passed: runs.every(run => run.passed), errors: [], runs }
  } catch (error) {
    if (error instanceof InputError) return reject(error.line, error.message)
    if (error instanceof RangeError) return reject(1, 'Reduce the nesting in this YAML document.')
    throw error
  }
}
