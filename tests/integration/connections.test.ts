import { expect, test } from 'vitest'
import { createNode } from '../../src/features/graph-editor/edit'
import { connectionRules } from '../../src/engine/validation/connections'
import { withoutNodes, type GraphEdge } from '../../src/models/connection'

test('deleting a node removes incoming and outgoing edges and releases surviving inputs', () => {
  const nodes = (['Number', 'Add', 'Multiply'] as const).map(kind => createNode(kind, { x: 0, y: 0 }))
  const [number, add, multiply] = nodes
  const edges: GraphEdge[] = []
  for (const [from, to, input] of [[number, add, 'a'], [add, multiply, 'a'], [number, multiply, 'b']] as const) {
    const edge = { id: crypto.randomUUID(), source: from.id, sourceHandle: 'out', target: to.id, targetHandle: input }
    expect(connectionRules(nodes, edges).error(edge)).toBeNull()
    edges.push(edge)
  }
  expect(JSON.parse(JSON.stringify(edges))).toEqual(edges)
  const remaining = withoutNodes(edges, new Set([add.id]))
  expect(remaining).toEqual([edges[2]])
  const rules = connectionRules([number, multiply], remaining)
  expect(rules.error({ ...edges[2], targetHandle: 'a' })).toBeNull()
  expect(rules.error(edges[2])).toMatch(/already connected/)
  expect(withoutNodes(edges, new Set([number.id, multiply.id]))).toEqual([])
})
