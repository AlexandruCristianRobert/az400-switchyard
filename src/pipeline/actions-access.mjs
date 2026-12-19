import { fail, mapping, string } from './yaml.mjs'
import { checkout } from './actions-fixtures.mjs'

// A symbolic access model only. These are names of preconfigured bindings.
// The lab never looks up an environment variable or an identity.
export const login = 'azure/login@f5d393ae46f8fde4be8b75f32e3fc50e654ad0ca'
const scopes = ['contents', 'issues', 'actions', 'pull-requests', 'packages', 'id-token']
const bindings = new Map([
  ['client-id', 'AZURE_CLIENT_ID'], ['tenant-id', 'AZURE_TENANT_ID'], ['subscription-id', 'AZURE_SUBSCRIPTION_ID']
])

export function permissions(node, defaults = { contents: 'read', packages: 'read' }) {
  if (!node) return defaults
  if (node.value === 'read-all' || node.value === 'write-all') {
    const access = node.value === 'read-all' ? 'read' : 'write'
    const granted = scopes.filter(scope => access !== 'read' || scope !== 'id-token')
    return Object.fromEntries(granted.map(scope => [scope, access]))
  }
  const fields = mapping(node, 'permissions', scopes)
  const grants = []
  for (const [scope, setting] of Object.entries(fields)) {
    const levels = scope === 'id-token' ? ['none', 'write'] : ['none', 'read', 'write']
    if (!levels.includes(setting.value)) fail(setting, `Use ${levels.join(', ')} for ${scope}.`)
    if (setting.value !== 'none') grants.push([scope, setting.value])
  }
  return Object.fromEntries(grants)
}

export function permissionDifference(actual, expected) {
  const keys = new Set([...Object.keys(actual.permissions), ...Object.keys(expected.permissions)])
  for (const scope of keys) {
    const granted = actual.permissions[scope] ?? 'none'
    const wanted = expected.permissions[scope] ?? 'none'
    if (granted === wanted) continue
    return `${actual.name} grants ${scope} ${granted}. Expected ${scope} ${wanted}. Check the permissions effective for this job.`
  }
  return ''
}

export function loginInputs(node) {
  const keys = [...bindings.keys()]
  const fields = mapping(node, 'Azure Login inputs', keys, keys)
  return new Map(keys.map(key => {
    const value = string(fields[key], key).trim()
    const match = /^\$\{\{\s*vars\.(AZURE_(?:CLIENT|TENANT|SUBSCRIPTION)_ID)\s*\}\}$/.exec(value)
    if (!match) fail(fields[key], 'Reference one supplied configuration variable from vars. Keep credentials and literal identifiers out of the editor.')
    return [key, match[1]]
  }))
}

const deny = detail => ({ outcome: 'failure', detail })
const allow = detail => ({ outcome: 'success', detail })

export function authorize(step, state, job, event) {
  const grants = job.permissions
  if (step.key === checkout) {
    if (!grants.contents) return deny('Checkout needs contents read access to this private repository.')
    state.checkedOut = true
    return allow('The token permits checkout. Repository files are available to this job.')
  }
  if (step.key === login) {
    if (grants['id-token'] !== 'write') return deny('This job cannot request an OIDC token. Check its id-token permission.')
    for (const [key, expected] of bindings) {
      if (step.inputs.get(key) !== expected) return deny(`${key} does not match the configured ${expected} binding.`)
    }
    if (job.environment !== 'booking-prod' || event.trustMismatch) {
      return deny('The federated credential does not trust this workflow identity and environment.')
    }
    state.signedIn = true
    return allow('Azure trusts the simulated identity. Login succeeded. Resource permissions are checked separately.')
  }
  if (step.key.startsWith('gh issue comment ')) {
    if (!state.env.has('GH_TOKEN')) return deny('The CLI step has no GH_TOKEN binding.')
    if (grants.issues !== 'write') return deny('Commenting on this issue requires issues write permission.')
    return allow('The token authorizes this simulated issue comment.')
  }
  if (step.key.startsWith('node tools/') && !state.checkedOut) return deny('This runner has no checkout containing the supplied tool.')
  if (step.key === 'node tools/deploy.mjs') {
    if (!state.signedIn) return deny('Deployment needs a successful Azure Login step in this job.')
    if (event.roleMissing) return deny('The Azure identity can read the subscription but lacks a deployment role on the target resource.')
    return allow('The Azure role authorized the simulated booking deployment.')
  }
}
