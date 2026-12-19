import { fail, string } from './yaml.mjs'

const statusNames = new Set(['success', 'failure', 'cancelled', 'always'])
const predicates = new Set(['startswith', 'endswith', 'contains'])
const fields = new Set(['event_name', 'ref', 'ref_name', 'ref_type', 'base_ref', 'head_ref'])
const lower = value => String(value ?? '').toLowerCase()

// The grammar and implicit success rule belong to GitHub Actions. In
// particular, an expression that names a branch does not remove success().
export function parseIf(node, { needs = [], prior = null } = {}) {
  const raw = node == null ? 'success()' : typeof node.value === 'boolean'
    ? String(node.value) : string(node, 'if', 1024).trim()
  const wrapped = raw.startsWith('${{')
  if (wrapped && !raw.endsWith('}}')) fail(node, 'Close the GitHub expression with }}.')
  const source = wrapped ? raw.slice(3, -2).trim() : raw
  let cursor = 0
  let count = 0
  let status = false
  function problem(message) {
    fail(node, `${message} Check character ${cursor + 1} of the expression.`)
  }
  function skip() {
    while (/\s/.test(source[cursor] || '')) cursor++
  }
  function take(symbol) {
    skip()
    if (!source.startsWith(symbol, cursor)) return false
    cursor += symbol.length
    return true
  }
  function word() {
    skip()
    const token = /^[a-z_][a-z0-9_-]*/i.exec(source.slice(cursor))?.[0]
    if (!token) problem('Expected a context, Boolean, function or single-quoted string.')
    cursor += token.length
    return token
  }
  function literal() {
    if (!take("'")) problem('Use single quotes inside the expression.')
    let result = ''
    while (cursor < source.length) {
      const current = source[cursor++]
      if (current !== "'") result += current
      else if (source[cursor] === "'") { result += "'"; cursor++ }
      else return result
    }
    problem('Close the string.')
  }
  function reference(root, start) {
    const path = []
    while (take('.') || take('[')) {
      if (source[cursor - 1] === '.') path.push(word())
      else {
        path.push(literal())
        if (!take(']')) problem('Close this context lookup with ].')
      }
      if (path.length > 3) problem('This context reference is too deep.')
    }
    const [key, property, output] = path
    if (root === 'github') {
      if (path.length !== 1 || !fields.has(key)) problem('Use a public event or ref field in the github context.')
    } else if (root === 'needs' || root === 'steps') {
      if (root === 'needs' && !needs.includes(key)) problem('Use a direct dependency from needs in this expression.')
      if (root === 'steps' && !prior?.includes(key)) problem('Reference the id of an earlier step in this job.')
      const available = root === 'steps' ? ['outcome', 'conclusion'] : ['result']
      const input = available.includes(property) && path.length === 2
      const value = property === 'outputs' && path.length === 3 && /^[a-z_][a-z0-9_-]*$/i.test(output)
      if (!input && !value) problem(`Read ${available.join(', ')} or a named output from ${root}.`)
    } else if (root === 'env') {
      if (!prior || path.length !== 1 || !['TARGET', 'TRACK', 'DECISION'].includes(key)) {
        problem('Only step conditions can read the supplied environment values here.')
      }
    } else problem(`Unknown context “${root.slice(0, 40)}”.`)
    return { root, path, text: source.slice(start, cursor).trim() }
  }
  function term(depth) {
    if (depth > 16 || ++count > 96) problem('Reduce the nesting or number of terms.')
    skip()
    const start = cursor
    if (take('!')) return { operator: '!', left: term(depth + 1) }
    if (take('(')) {
      const result = or(depth + 1)
      if (!take(')')) problem('Close the parenthesized expression.')
      return result
    }
    if (source[cursor] === "'") return { literal: literal() }
    const name = word().toLowerCase()
    if (name === 'true' || name === 'false') return { literal: name === 'true' }
    if (!take('(')) return reference(name, start)
    const args = []
    if (!take(')')) {
      do { args.push(or(depth + 1)) } while (take(','))
      if (!take(')')) problem('Close the function call or separate its arguments with commas.')
    }
    if (statusNames.has(name)) {
      if (args.length) problem(`${name}() takes no arguments.`)
      status = true
    } else if (!predicates.has(name)) problem(`Unknown GitHub Actions function “${name.slice(0, 40)}”.`)
    else if (args.length !== 2) problem(`${name}() needs two arguments.`)
    return { name, args, text: source.slice(start, cursor) }
  }
  function compare(depth) {
    const left = term(depth)
    const operator = take('==') ? '==' : take('!=') ? '!=' : null
    return operator ? { operator, left, right: term(depth) } : left
  }
  function and(depth) {
    let value = compare(depth)
    while (take('&&')) value = { operator: '&&', left: value, right: compare(depth) }
    return value
  }
  function or(depth) {
    let value = and(depth)
    while (take('||')) value = { operator: '||', left: value, right: and(depth) }
    return value
  }
  const tree = or(0)
  skip()
  if (cursor !== source.length) problem('Use ==, !=, && or || between complete terms.')
  return { tree, source, status, implicit: !node, line: node?.line }
}

function same(left, right) {
  if (typeof left !== typeof right) return Number(left) === Number(right)
  return typeof left === 'string' ? lower(left) === lower(right) : left === right
}

export function evaluateIf(expression, state) {
  const checks = []
  function note(expression, value) {
    if (checks.length < 24) checks.push({ expression, value })
    return value
  }
  function lookup({ root, path }) {
    const [key, property, output] = path
    if (root === 'github') return state.github[key] ?? ''
    if (root === 'env') return state.env.get(key) ?? ''
    const item = (root === 'needs' ? state.needs : state.steps).get(key)
    if (property === 'outputs') return item?.outputs && Object.hasOwn(item.outputs, output) ? item.outputs[output] : ''
    return item?.[property] ?? ''
  }
  function visit(term) {
    if ('literal' in term) return term.literal
    if (term.root) return note(term.text, lookup(term))
    if (term.name) {
      if (statusNames.has(term.name)) return note(term.text, term.name === 'always' || state[term.name])
      const [left, right] = term.args.map(arg => lower(visit(arg)))
      return note(term.text, term.name === 'contains' ? left.includes(right)
        : term.name === 'startswith' ? left.startsWith(right) : left.endsWith(right))
    }
    const left = visit(term.left)
    if (term.operator === '!') return !left
    if (term.operator === '&&') return left && visit(term.right)
    if (term.operator === '||') return left || visit(term.right)
    return same(left, visit(term.right)) === (term.operator === '==')
  }
  if (!expression.status && !note('success() [implicit]', state.success)) {
    return { yes: false, checks, detail: 'Implicit success() is false. GitHub skips this if expression.' }
  }
  const yes = Boolean(visit(expression.tree))
  const label = expression.source.length < 72 ? expression.source.replace(/\s+/g, ' ') : 'The if expression'
  const facts = checks.filter(c => typeof c.value === 'string')
    .map(c => `${c.expression} = ${c.value || 'empty'}`).slice(0, 2)
  const detail = `${label} is ${yes}.` + (facts.length ? ' ' + facts.join(' · ') : '')
  return { yes, detail, checks }
}
