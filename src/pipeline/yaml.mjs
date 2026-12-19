import { isAlias, isMap, isScalar, isSeq, LineCounter, parseDocument } from 'yaml'

// Keep source ranges alongside values. We never resolve an alias, dispatch
// a custom type, convert YAML to a JS object or look up a key on a prototype.
export class InputError extends Error {
  constructor(line, message) {
    super(message)
    this.line = line
  }
}
export function fail(node, message) {
  throw new InputError(node?.line || 1, message)
}

export function readYaml(text, { emptyMaps = [], tagHint } = {}) {
  if (typeof text !== 'string') fail(null, 'Enter a pipeline or restore the starter.')
  if (text.length > 16_000) fail(null, 'This exercise accepts up to 16,000 characters.')
  if (!text.trim()) fail(null, 'Enter a pipeline or restore the starter.')
  const lines = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split('\n')
  if (lines.length > 240) fail(null, 'Keep the pipeline within 240 lines.')
  for (const [index, line] of lines.entries()) {
    if (line.length > 1200) fail({ line: index + 1 }, 'Split this long line. The limit is 1,200 characters.')
    if (/^%/.test(line)) fail({ line: index + 1 }, 'Remove YAML directives from this exercise.')
    if (/^[ ]*\t/.test(line)) fail({ line: index + 1 }, 'Use spaces instead of tabs for indentation.')
  }

  const counter = new LineCounter()
  const document = parseDocument(lines.join('\n'), {
    lineCounter: counter, strict: true, uniqueKeys: true, prettyErrors: false,
    version: '1.2', schema: 'core', resolveKnownTags: false, merge: false
  })
  const at = pos => counter.linePos(pos ?? 0).line || 1
  const issue = document.errors[0] ?? document.warnings[0]
  if (issue) {
    let advice = issue.message.slice(0, 170)
    if (issue.code === 'DUPLICATE_KEY') advice = 'This key appears twice in the same mapping. Keep one value.'
    if (issue.code === 'MULTIPLE_DOCS') advice = 'Use one YAML document per exercise.'
    if (issue.code === 'TAG_RESOLVE_FAILED' && tagHint) advice = tagHint
    throw new InputError(at(issue.pos?.[0]), advice)
  }

  let count = 0
  function visit(node, depth, parentLine) {
    const line = node ? at(node.range?.[0]) : parentLine
    if (++count > 550 || depth > 16) fail({ line }, 'Simplify this pipeline. It exceeds the exercise size or nesting limit.')
    if (node?.tag || node?.anchor || isAlias(node)) fail({ line }, 'Use plain values. Tags, anchors and aliases are outside this exercise.')
    if (isMap(node)) {
      const fields = new Map()
      for (const pair of node.items) {
        const key = visit(pair.key, depth + 1, line)
        if (typeof key.value !== 'string' || !key.value.trim()) fail(key, 'Use a text key such as job or steps.')
        const empty = !pair.value || (isScalar(pair.value) && pair.value.value === null && !pair.value.source)
        const value = empty && emptyMaps.includes(key.value) && !pair.value?.tag && !pair.value?.anchor
          ? { fields: new Map(), line: key.line } : visit(pair.value, depth + 1, key.line)
        fields.set(key.value, { ...value, keyLine: key.line })
      }
      return { line, fields }
    }
    if (isSeq(node)) return { line, items: node.items.map(item => visit(item, depth + 1, line)) }
    if (!isScalar(node) || node.value === null) fail({ line }, 'A value is missing. Check the indentation below this key.')
    return { line, value: node.value }
  }
  if (!document.contents) fail(null, 'Enter a pipeline with jobs or stages.')
  return visit(document.contents, 0, 1)
}

export function mapping(node, label, keys, required = []) {
  if (!node?.fields) fail(node, `${label} needs a YAML mapping. Check the indentation.`)
  for (const [key, field] of node.fields) {
    if (!keys.includes(key)) {
      const hint = ['approval', 'approvals', 'reviewers'].includes(key)
        ? 'Configure approvals and required reviewers in the environment settings outside this YAML.'
        : `Use ${keys.join(', ')} here.`
      fail({ line: field.keyLine }, `Unsupported key “${key.slice(0, 52)}” in ${label}. ${hint}`)
    }
  }
  for (const key of required) if (!node.fields.has(key)) fail(node, `${label} needs ${key}.`)
  return Object.fromEntries(node.fields)
}

export function list(node, label, limit = 16, empty = false) {
  if (!node?.items || (!empty && !node.items.length)) fail(node, `${label} needs a list. Use a dash for each item.`)
  if (node.items.length > limit) fail(node, `Keep ${label} within ${limit} entries in this exercise.`)
  return node.items
}

export function string(node, label, limit = 160) {
  if (typeof node?.value !== 'string' || !node.value.trim()) fail(node, `${label} needs a text value.`)
  if (node.value.length > limit) fail(node, `Keep ${label} within ${limit} characters.`)
  return node.value
}

export function identifier(node, label) {
  const name = string(node, label, 64)
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) {
    fail(node, `Use letters, digits and underscores in ${label}. Start with a letter or underscore.`)
  }
  return name
}

export function plainLabel(node, key = 'displayName') {
  const label = string(node, key)
  if (/[\r\n]|\$(?:\{\{|\(|\[)/.test(label)) fail(node, `Use a single static line of text for ${key} in this exercise.`)
  return label
}

export function bool(node, label, fallback = false) {
  if (!node) return fallback
  if (!/^(true|false)$/i.test(String(node.value))) fail(node, `Use true or false for ${label}.`)
  return String(node.value).toLowerCase() === 'true'
}
