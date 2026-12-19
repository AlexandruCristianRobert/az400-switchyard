// A matching case can still include a failed job or a rejected deployment.
// Keep the observed outcome visible instead of describing every pass as success.
export function explain(run, expected, model) {
  if (run.cause) return run.cause
  const job = run.jobs.find(item => item.name === expected.name)
  const { name, status, steps } = job
  const stage = run.stages.find(stage => stage.name === job.stage)
  const gate = stage?.gate ?? job.gate
  if (gate && gate !== 'approved') {
    const outcome = status === 'skipped' ? 'was skipped' : 'failed before any step ran'
    return `${name} ${outcome}. The ${job.environment} review ${gate === 'rejected' ? 'was rejected' : gate}.`
  }
  if (status === 'skipped') {
    const issue = run.jobs.find(j => j.status === 'failed' || j.status === 'canceled' || j.result === 'SucceededWithIssues')
    if (issue) return `${name} was skipped. ${issue.name} returned ${issue.result}.`
    if (model.protectedEnvironment) return `${name} was skipped before requesting a ${model.protectedEnvironment} review.`
    const skipped = run.jobs.find(j => job.needs.includes(j.name) && j.status === 'skipped')
    if (skipped) return `${name} was skipped because ${skipped.name} did not run.`
    return `${name} was skipped. The eligibility condition was false.`
  }

  const report = steps.find(step => step.key === 'PublishTestResults@2')
  if (report) {
    if (report.effect === 'missing') return `${name} failed because the expected JUnit report was missing.`
    if (report.effect === 'published') return `${name} published the JUnit report. The job ${status}.`
    return `${name} was canceled. The publisher skipped the incomplete test run.`
  }
  const problem = steps.find(step => step.status === 'failed' || step.status === 'canceled')
  const last = steps.findLast(step => step.status !== 'skipped')
  if (problem && last.hook === 'on.failure') {
    return `${name} failed in ${problem.hook}. Restoration ${last.status}. The deployment still shows the original failure.`
  }
  if (problem && last !== problem) {
    return `${name} ${status === 'canceled' ? 'was canceled' : status}. The final step ${last.key} ${last.status}.`
  }
  if (problem && model.access && status === 'failed') {
    return `${name} failed at ${problem.name}. ${problem.detail}`
  }
  if (gate === 'approved' && status === 'succeeded') {
    return `${name} started at minute ${job.start} after approval for ${job.environment}. The deployment succeeded.`
  }
  if (model.timed && status === 'succeeded') {
    return `${name} started at minute ${job.start} and finished at minute ${job.end}.`
  }
  if (model.env?.includes('TRACK') && status === 'succeeded') {
    return `${name} saw the public target. TRACK stayed in the preview job.`
  }
  if (steps.some(step => step.outcome === 'failure' && step.conclusion === 'success')) {
    return `${name} kept the failed test outcome visible, published the report and failed at the final step.`
  }
  return `${name} returned ${job.result} as required.`
}
