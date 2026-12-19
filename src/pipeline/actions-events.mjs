import { fail, list, mapping, string } from './yaml.mjs'
import { pathMatches } from './patterns.mjs'

export const eventNames = ['push', 'pull_request', 'workflow_dispatch']

function filter(node, ignore, key) {
  if (node && ignore) fail(ignore, `Choose either ${key} or ${key}-ignore for this event.`)
  if (!node && !ignore) return
  const globs = list(node ?? ignore, key).map(entry => {
    const raw = string(entry, key)
    const negative = raw.startsWith('!')
    const glob = negative ? raw.slice(1) : raw
    if ((ignore && negative) || !/^[a-z0-9_.*-][a-z0-9_.*/-]*$/i.test(glob) ||
        glob.split('/').some(s => !s || s === '..' || (s.includes('**') && s !== '**'))) {
      fail(entry, 'Use repository-relative patterns with * or a whole ** segment. Quote any leading ! or *.')
    }
    return { glob, negative: negative || Boolean(ignore) }
  })
  if (!ignore && globs.every(item => item.negative)) fail(node, `Include a positive pattern for ${key} or use ${key}-ignore.`)
  return { globs, start: Boolean(ignore) }
}

export function parseEvents(node) {
  const events = new Map()
  function register(name, config, line) {
    if (!eventNames.includes(name)) fail({ line }, 'This exercise supports push, pull_request and workflow_dispatch.')
    if (events.has(name)) fail({ line }, `Duplicate event ${name}.`)
    const filters = name === 'workflow_dispatch' ? [] : ['branches', 'branches-ignore', 'paths', 'paths-ignore']
    const data = config ? mapping(config, name, filters) : {}
    events.set(name, {
      branches: filter(data.branches, data['branches-ignore'], 'branches'),
      paths: filter(data.paths, data['paths-ignore'], 'paths')
    })
  }
  if (node.fields) {
    for (const [name, config] of node.fields) register(name, config, config.keyLine)
  } else {
    for (const entry of (node.items ? list(node, 'on') : [node])) register(string(entry, 'on'), null, entry.line)
  }
  if (!events.size) fail(node, 'List an event under on.')
  return events
}

export function githubContext(event) {
  const branch = event.branch ?? 'main'
  const pull = event.type === 'pull_request'
  const ref = pull ? 'refs/pull/42/merge' : event.tag ? 'refs/tags/' + event.tag : 'refs/heads/' + branch
  return {
    event_name: event.type ?? 'push', ref,
    ref_name: pull ? '42/merge' : event.tag ?? branch,
    ref_type: event.tag ? 'tag' : 'branch',
    base_ref: pull ? event.base : '', head_ref: pull ? branch : ''
  }
}

function matches(filter, value) {
  if (!filter) return true
  let selected = filter.start
  for (const { glob, negative } of filter.globs) {
    if (glob.endsWith('/**') && value === glob.slice(0, -3)) continue
    if (pathMatches(glob, value)) selected = !negative
  }
  return selected
}

export function eventDecision(events, github, event) {
  const rule = events.get(github.event_name)
  if (!rule) return { queued: false, cause: `The workflow does not subscribe to ${github.event_name}.` }
  const pull = github.event_name === 'pull_request'
  const branch = pull ? github.base_ref : github.ref_name
  if (event.tag && rule.branches) return { queued: false, cause: 'Only branch filters were supplied. This is a tag push.' }
  if (!matches(rule.branches, branch)) {
    return { queued: false, cause: `The ${pull ? 'PR target' : 'branch'} ${branch} did not match the branch filters.` }
  }
  if (event.tag || !event.files) return { queued: true }
  const match = event.files.find(path => matches(rule.paths, path))
  if (!match) return { queued: false, cause: 'No changed path matched after applying the patterns in order.' }
  return { queued: true, cause: `The ${pull ? 'PR target' : 'branch'} ${branch} and ${match} matched.` }
}
