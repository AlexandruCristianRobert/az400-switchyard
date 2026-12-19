import { fail, list, mapping, string } from './yaml.mjs'

export function pattern(node, label) {
  const value = string(node, label, 160)
  if (!/^[\w./*?-]+$/.test(value) || value.includes('//') || value.split('/').some(part =>
    part === '..' || (part.includes('**') && part !== '**'))) {
    fail(node, `Use a single repository path for ${label}. This exercise supports *, ? and ** as a whole path segment.`)
  }
  return value.replace(/^\.\//, '')
}

// Dynamic programming, with no user-supplied regular expressions. A ** path
// component consumes whole segments. A * within a component consumes letters.
function matches(pattern, value, wildcard, equal) {
  let prev = Array(value.length + 1).fill(false)
  prev[0] = true
  for (const token of pattern) {
    const next = [token === wildcard && prev[0]]
    for (let i = 0; i < value.length; i++) {
      next.push(token === wildcard ? prev[i + 1] || next[i] : prev[i] && equal(token, value[i]))
    }
    prev = next
  }
  return prev[value.length]
}

export function nameMatches(glob, name) {
  return matches(glob, name, '*', (char, actual) => char === '?' || char === actual)
}

export function pathMatches(glob, path) {
  return matches(glob.split('/'), path.split('/'), '**', nameMatches)
}

function filters(node, label) {
  const { include, exclude } = mapping(node, label, ['include', 'exclude'])
  if (!include && !exclude) fail(node, `Use include or exclude in ${label}.`)
  const patterns = part => list(part, label).map(item => pattern(item, label))
  return { include: include ? patterns(include) : null, exclude: exclude ? patterns(exclude) : [] }
}

export function trigger(node) {
  if (!node) return undefined
  if (node.value === 'none') return { disabled: true, line: node.line }
  if (node.items) return {
    branches: { include: list(node, 'trigger').map(item => pattern(item, 'branch')), exclude: [] },
    line: node.line
  }
  const fields = mapping(node, 'trigger', ['branches', 'paths'])
  if (!fields.branches && !fields.paths) fail(node, 'Set branches or paths, or use trigger: none.')
  return {
    branches: fields.branches && filters(fields.branches, 'branches'),
    paths: fields.paths && filters(fields.paths, 'paths'),
    line: node.line
  }
}

function accepts(filter, match) {
  return !filter || ((!filter.include || filter.include.some(match)) && !filter.exclude.some(match))
}

export function queue(trigger, event) {
  if (!event.files) return { queued: true }
  if (event.reason === 'PullRequest') return { queued: true, cause: 'The Azure Repos branch policy queued this validation.' }
  if (event.reason === 'Manual') return { queued: true, cause: 'A manual run bypasses push filters.' }
  if (!trigger) return { queued: true, cause: 'Implied continuous integration is enabled for all pushes here.' }
  if (trigger.disabled) return { queued: false, cause: 'trigger: none disables push runs.' }
  const branch = event.branch.replace(/^refs\/heads\//, '')
  if (!accepts(trigger.branches, glob => nameMatches(glob, branch))) {
    return { queued: false, cause: `The branch filter excludes ${branch}.` }
  }
  const matched = event.files.find(path => accepts(trigger.paths, glob => {
    const root = glob.replace(/^\/|\/$/g, '')
    if (!/[*?]/.test(root)) return root === '' || path === root || path.startsWith(root + '/')
    return pathMatches(root, path)
  }))
  return matched
    ? { queued: true, cause: `${branch} and ${matched} matched the push filters.` }
    : { queued: false, cause: 'No changed path survived the include and exclude filters.' }
}
