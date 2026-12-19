// The planner only needs this short index. Editor examples and grading stay lazy.
const azure = 'Azure Pipelines'
const github = 'GitHub Actions'

export const workshops = [
  { id: 'pool', topic: '3.3', title: 'Find an agent with the right tools', platform: azure, minutes: 9 },
  { id: 'gh-join', topic: '3.4', title: 'Wait for checks on a private runner', platform: github, minutes: 10 },
  { id: 'template', topic: '3.4', title: 'Pass typed values to a step template', platform: azure, minutes: 10 },
  { id: 'gh-call', topic: '3.4', title: 'Call a reusable workflow', platform: github, minutes: 10 },
  { id: 'groups', topic: '3.4', title: 'Load shared release settings', platform: azure, minutes: 9 },
  { id: 'upstream', topic: '3.4', title: 'Start a release when a build finishes', platform: azure, minutes: 13 },
  { id: 'download', topic: '3.1', title: 'Fetch the artifact from that run', platform: azure, minutes: 9 },
  { id: 'environment', topic: '3.6', title: 'Target a protected environment', platform: azure, minutes: 14 },
  { id: 'rolling', topic: '3.5', title: 'Limit a rolling update', platform: azure, minutes: 12 },
  { id: 'gh-token', topic: '4.2', title: 'Scope a deployment token', platform: github, minutes: 9 }
]
