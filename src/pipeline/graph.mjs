import { fail } from './yaml.mjs'

// A dependency is local to one graph. Traverse before simulating so cycles
// and missing references are caught even in branches that will be skipped.
export function graph(nodes, label, property = 'dependsOn') {
  const byName = new Map()
  for (const node of nodes) {
    if (byName.has(node.name)) fail(node, `Duplicate ${label} name ${node.name}.`)
    byName.set(node.name, node)
  }
  const visiting = new Set()
  function ancestors(node) {
    if (node.parents) return node.parents
    if (visiting.has(node)) {
      const cycle = [...visiting, node].map(n => n.name).join(' → ')
      fail(node.edge, `Circular dependency. ${cycle}.`)
    }
    visiting.add(node)
    const parents = new Set()
    for (const name of node.needs) {
      const parent = byName.get(name)
      if (!parent) fail(node.edge, `Unknown ${label} ${name} in ${property}. Check its name and scope.`)
      parents.add(name)
      for (const transitive of ancestors(parent)) parents.add(transitive)
    }
    visiting.delete(node)
    node.parents = [...parents]
    return node.parents
  }
  for (const node of nodes) ancestors(node)
  return nodes
}
