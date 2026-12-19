import { fail, string } from './yaml.mjs'

const functions = new Map([
  ['and', [2, 32]], ['or', [2, 32]], ['not', [1, 1]], ['xor', [2, 2]],
  ['eq', [2, 2]], ['ne', [2, 2]], ['in', [2, 32]], ['notin', [2, 32]],
  ['startswith', [2, 2]], ['endswith', [2, 2]], ['contains', [2, 2]],
  ['succeeded', [0, 16]], ['succeededorfailed', [0, 16]], ['failed', [0, 16]],
  ['always', [0, 0]], ['canceled', [0, 0]]
])
const statuses = new Set(['succeeded', 'succeededorfailed', 'failed', 'canceled', 'always'])
const roots = new Set(['variables', 'dependencies', 'parameters'])
const variableNames = new Set(['build.sourcebranch', 'build.sourcebranchname', 'build.reason'])
const lower = value => String(value ?? '').toLowerCase()

// A bounded recursive descent parser. Source text never leaves this module
// as instructions. Function and lookup names are validated before any run,
// including both sides of a short-circuited boolean expression.
export function condition(node) {
  const text = node == null ? 'succeeded()' : typeof node.value === 'boolean'
    ? String(node.value) : string(node, 'condition', 1024).trim()
  let cursor = 0
  let nodes = 0
  const space = () => { while (/\s/.test(text[cursor] || '')) cursor++ }
  const bad = message => fail(node, `${message} Check character ${cursor + 1} of the expression.`)
  function take(symbol) {
    space()
    if (!text.startsWith(symbol, cursor)) return false
    cursor += symbol.length
    return true
  }
  function word() {
    space()
    const token = /^[a-z_][a-z0-9_]*/i.exec(text.slice(cursor))?.[0]
    if (!token) bad("Use a function, a variable, true, false or a string in single quotes.")
    cursor += token.length
    return token
  }
  function literal() {
    if (!take("'")) bad('Put the key in single quotes.')
    let value = ''
    while (cursor < text.length) {
      const current = text[cursor++]
      if (current !== "'") value += current
      else if (text[cursor] === "'") { value += "'"; cursor++ }
      else return value
    }
    bad('Close the string with a single quote.')
  }
  function parse(depth = 0) {
    space()
    const start = cursor
    if (depth > 16 || ++nodes > 96) bad('Reduce the nesting or number of terms.')
    if (text[cursor] === "'") return { literal: literal() }
    if (text[cursor] === '"') bad('Use single quotes inside a pipeline expression.')
    if (take('${{')) {
      const template = parse(depth + 1)
      if (!take('}}')) bad('Close the template expression with }}.')
      return { template }
    }
    if (text[cursor] === '$') bad('Write a runtime condition directly. Leave out macro and runtime expression wrappers.')
    const name = word().toLowerCase()
    if (name === 'true' || name === 'false') return { literal: name === 'true' }
    if (roots.has(name)) {
      const keys = []
      while (take('.') || take('[')) {
        if (text[cursor - 1] === '.') keys.push(word())
        else {
          keys.push(literal())
          if (!take(']')) bad('Close this lookup with ].')
        }
        if (keys.length > 4) bad("Use brackets for dotted keys, as in variables['Build.Reason'].")
      }
      return { root: name, keys, text: text.slice(start, cursor).trim() }
    }
    const arity = functions.get(name)
    if (!arity) bad(`Unknown function “${name.slice(0, 40)}” in this exercise.`)
    if (!take('(')) bad(`Add parentheses after ${name}.`)
    const args = []
    if (!take(')')) {
      do { args.push(parse(depth + 1)) } while (take(','))
      if (!take(')')) bad('Separate arguments with commas, then close the function with ).')
    }
    if (args.length < arity[0] || args.length > arity[1]) {
      const count = arity[0] === arity[1] ? arity[0] : `${arity[0]} to ${arity[1]}`
      bad(`${name}() needs ${count} argument${count === 1 ? '' : 's'}.`)
    }
    return { name, args, text: text.slice(start, cursor) }
  }
  const tree = parse()
  space()
  if (cursor !== text.length) bad('Use a single expression. Replace infix operators with functions.')
  if (!tree.name && !tree.template && tree.root !== 'parameters' && typeof tree.literal !== 'boolean') {
    fail(node, 'Use a Boolean comparison here, such as eq().')
  }
  return { tree, text, line: node?.line, implicit: !node }
}

export function validate(expr, { kind, names, parameters = [] }) {
  function check(item, template = kind === 'template') {
    if (item.template) {
      if (template) fail(expr, 'Use one template wrapper around the compile-time condition.')
      return check(item.template, true)
    }
    if (template && (statuses.has(item.name) || (item.root && item.root !== 'parameters'))) {
      fail(expr, 'This exercise allows only parameter values and Boolean tests during template expansion.')
    }
    if (item.root === 'parameters') {
      if (!template || item.keys.length !== 1 || !parameters.includes(item.keys[0])) {
        fail(expr, 'Use a declared parameter inside a template expression.')
      }
    }
    if (item.root === 'variables') {
      const [variable] = item.keys
      if (item.keys.length !== 1) fail(expr, "Use variables['Build.SourceBranch'] for a key containing dots.")
      const key = lower(variable)
      if (!variableNames.has(key) && !(kind === 'step' && key === 'agent.jobstatus')) {
        fail(expr, `Unknown variable “${variable.slice(0, 48)}”. This exercise provides Build.SourceBranch and Build.Reason.`)
      }
    }
    if (item.root === 'dependencies') {
      if (kind === 'step') fail(expr, 'Read job dependencies in the job condition. A step checks its own job status.')
      const [dependency, key] = item.keys
      if (!names.includes(dependency)) fail(expr, 'Check the referenced dependency name and scope.')
      const result = item.keys.length === 2 && lower(key) === 'result'
      const output = item.keys.length === 3 && lower(key) === 'outputs' && /^[a-z0-9_.-]+$/i.test(item.keys[2])
      if (!result && !output) {
        fail(expr, "Read dependencies.Name.result or dependencies.Name.outputs['step.variable'].")
      }
    }
    if (statuses.has(item.name) && item.args.length) {
      if (kind !== 'job' || item.args.some(arg => !names.includes(arg.literal))) {
        fail(expr, 'Use names of earlier jobs in single quotes, or leave these parentheses empty.')
      }
    }
    for (const arg of item.args || []) check(arg, template)
  }
  check(expr.tree)
}

export const success = result => result === 'Succeeded' || result === 'SucceededWithIssues'

function status(name, args, state) {
  const results = state.jobStatus ? [state.jobStatus] : args.length
    ? args.map(arg => state.parents.get(arg.literal)?.result)
    : [...state.parents.values()].map(item => item.result)
  const canceled = state.canceled || results.includes('Canceled') ||
    [...state.parents.values()].some(parent => parent.result === 'Canceled')
  switch (name) {
    case 'always': return true
    case 'canceled': return !!canceled
    case 'failed': return results.includes('Failed')
    case 'succeeded': return !canceled && results.every(success)
    case 'succeededorfailed': return !canceled && results.every(value => success(value) || value === 'Failed')
  }
}

// Pipeline equality converts the right operand to the type of the left.
// A nonempty string, including the text "false", casts to Boolean true.
function equal(left, right) {
  return typeof left === 'boolean' ? left === Boolean(right) : lower(left) === lower(right)
}

export function decide(expr, state) {
  const checks = []
  const outOfScope = new Set()
  function read(item) {
    const [key, property, output] = item.keys
    if (item.root === 'parameters') return state.parameters.get(key)
    if (item.root === 'variables') return lower(key) === 'agent.jobstatus'
      ? state.jobStatus : state.variables.get(lower(key))
    const dependency = state.direct.get(key)
    if (!dependency) {
      outOfScope.add(key)
      return undefined
    }
    if (lower(property) === 'outputs') {
      const outputs = dependency.outputs
      return outputs && Object.hasOwn(outputs, lower(output)) ? outputs[lower(output)] : undefined
    }
    return dependency.result
  }
  function visit(item) {
    if ('literal' in item) return item.literal
    if (item.template) return visit(item.template)
    const { name, args } = item
    const value = item.root ? read(item) : statuses.has(name) ? status(name, args, state) : compute(name, args)
    if (checks.length < 24) checks.push({ expression: item.text, value: value ?? null })
    return value
  }
  function compute(name, args) {
    const first = visit(args[0])
    switch (name) {
      case 'not': return !first
      case 'and': return Boolean(first) && args.slice(1).every(visit)
      case 'or': return Boolean(first) || args.slice(1).some(visit)
      case 'xor': return Boolean(first) !== Boolean(visit(args[1]))
      case 'eq': return equal(first, visit(args[1]))
      case 'ne': return !equal(first, visit(args[1]))
      case 'in':
      case 'notin': return args.slice(1).some(arg => equal(first, visit(arg))) === (name === 'in')
      case 'startswith': return lower(first).startsWith(lower(visit(args[1])))
      case 'endswith': return lower(first).endsWith(lower(visit(args[1])))
      case 'contains': return lower(first).includes(lower(visit(args[1])))
    }
  }
  const yes = Boolean(visit(expr.tree))
  const parents = [...state.parents.values()]
  const why = state.jobStatus ? `Job so far — ${state.jobStatus}.`
    : parents.length ? parents.map(j => `${j.name} ${j.result}`).join(', ') + '.' : 'No dependencies.'
  const reads = checks.filter(check => typeof check.value !== 'boolean')
    .map(check => `${check.expression} = ${check.value ?? 'missing'}`).slice(0, 2)
  const label = expr.text.length < 72 ? expr.text.replace(/\s+/g, ' ') : `${expr.tree.name ?? 'Condition'}(…)`
  const history = !reads.length || state.jobStatus || parents.some(parent => parent.result !== 'Succeeded') ? why : ''
  const scope = outOfScope.size
    ? `Name ${[...outOfScope].join(', ')} in dependsOn to read results or outputs.` : ''
  const detail = [`${label} is ${yes}.`, history, scope, reads.join(' · ')].filter(Boolean).join(' ')
  return { yes, detail, checks }
}
