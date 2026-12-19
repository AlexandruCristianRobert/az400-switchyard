// Shared by backup validation and the interactive editor. This module has no
// parser imports. A problem points at an array index and, for links, a needs
// index so the YAML reader can show the exact source line.
const reserved = new Set([
  'deploy', 'deployment', 'true', 'false', 'null', 'yes', 'no', 'on', 'off',
  'prototype', ...Object.getOwnPropertyNames(Object.prototype).map(key => key.toLowerCase())
])
const idPattern = /^[A-Za-z][A-Za-z0-9_]{0,17}$/
const own = (value, key) => Object.getOwnPropertyDescriptor(value, key)?.value
const list = (value, max) => Array.isArray(value) && value.length <= max &&
  Object.getPrototypeOf(value) === Array.prototype && Reflect.ownKeys(value).length === value.length + 1
const problem = (error, row, edge) => ({ ok: false, error, row, edge })

function nameIssue(id) {
  if (typeof id !== 'string' || !idPattern.test(id)) {
    return 'Use 1–18 characters. Start with an ASCII letter and use only letters, digits and underscores.'
  }
  if (reserved.has(id.toLowerCase())) return '“' + id + '” is reserved in this editor. Try Build, Check or Release.'
}

export function analyzeJobs(jobs) {
  if (!list(jobs, 8) || !jobs.length) {
    return problem('Include between 1 and 8 jobs.', 8)
  }
  const names = new Map()
  const byId = new Map()
  for (let i = 0; i < jobs.length; i++) {
    const item = own(jobs, i)
    if (!item || typeof item !== 'object' || ![null, Object.prototype].includes(Object.getPrototypeOf(item)) ||
        Reflect.ownKeys(item).length !== 3) {
      return problem('Give each job an ID, a list of prerequisites and an always flag.', i)
    }
    const id = own(item, 'id')
    const invalid = nameIssue(id)
    if (invalid) return problem('Check job ' + (i + 1) + '. ' + invalid, i)
    const previous = names.get(id.toLowerCase())
    if (previous) {
      return problem('Duplicate job ID “' + id + '”. Choose a name distinct from “' + previous + '” even when case is ignored.', i)
    }
    const needs = own(item, 'needs')
    if (!list(needs, 7)) {
      return problem('Give ' + id + ' a list of at most 7 other jobs as prerequisites.', i, 7)
    }
    if (typeof own(item, 'always') !== 'boolean') return problem('Use true or false for the always flag on ' + id + '.', i)
    names.set(id.toLowerCase(), id)
    byId.set(id, i)
  }

  for (let i = 0; i < jobs.length; i++) {
    const { id, needs } = jobs[i]
    const seen = new Set()
    for (let j = 0; j < needs.length; j++) {
      const parent = own(needs, j)
      const invalid = nameIssue(parent)
      if (invalid) return problem('Check a dependency of ' + id + '. ' + invalid, i, j)
      if (!byId.has(parent)) {
        const match = names.get(parent.toLowerCase())
        const hint = match ? 'Match the spelling of “' + match + '” exactly.' : 'Add it as a job or remove the link.'
        return problem(id + ' has an unknown dependency “' + parent + '”. ' + hint, i, j)
      }
      if (parent === id) return problem(id + ' cannot depend on itself. Remove this link.', i, j)
      if (seen.has(parent)) return problem(id + ' lists ' + parent + ' twice. Keep one link.', i, j)
      seen.add(parent)
    }
  }

  // Follow prerequisites in their written order. Reverse a detected cycle
  // so the reported arrows point from prerequisite to consumer on the canvas.
  const path = []
  const ancestors = new Map()
  function visit(id) {
    if (ancestors.has(id)) return
    const row = byId.get(id)
    const { needs } = jobs[row]
    const all = new Set()
    path.push(id)
    for (const [j, parent] of needs.entries()) {
      const from = path.indexOf(parent)
      if (from >= 0) {
        const cycle = [...path.slice(from), parent].reverse().join(' → ')
        return problem('Dependency cycle (' + cycle + '). Remove one of those links.', row, j)
      }
      const issue = visit(parent)
      if (issue) return issue
      all.add(parent)
      for (const earlier of ancestors.get(parent)) all.add(earlier)
    }
    path.pop()
    ancestors.set(id, all)
  }
  for (const id of byId.keys()) {
    const issue = visit(id)
    if (issue) return issue
  }
  return { ok: true, ancestors }
}

export function inspectJobs(jobs) {
  const result = analyzeJobs(jobs)
  return result.ok ? { ok: true } : { ok: false, error: result.error }
}
