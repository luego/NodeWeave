import { expect, test } from 'vitest'
import { planGraph } from '../../src/engine/graph/plan'
import { node, wire } from '../graph-fixtures'

const nodes = [node('source', 'Number'), node('result', 'Display Result')]
const edge = wire('source', 'result')

test('orders ready nodes by document order and counts two wires from a single producer', () => {
  const nodes = [node('sink', 'Display Result'), node('join', 'Add'), node('z', 'Number'), node('a', 'String')]
  const edges = [wire('join', 'sink'), wire('z', 'join', 'a'), wire('z', 'join', 'b')]
  for (const connections of [edges, [...edges].reverse()]) {
    const plan = planGraph({ nodes, edges: connections })
    expect(plan.ok && plan.steps.map(step => step.node.id)).toEqual(['z', 'a', 'join', 'sink'])
  }
})

test.each([
  ['empty node ID', [node(' ', 'Number')], [], /node needs an ID/],
  ['duplicate node ID', [...nodes, nodes[0]], [edge], /duplicate node/i],
  ['empty wire ID', nodes, [{ ...edge, id: '' }], /connection needs an ID/],
  ['duplicate wire ID', nodes, [edge, edge], /duplicate connection/i],
  ['missing source', nodes, [wire('ghost', 'result')], /endpoint/],
  ['missing target', nodes, [wire('source', 'ghost')], /endpoint/],
  ['unknown output', nodes, [{ ...edge, sourceHandle: 'no' }], /output/],
  ['unknown input', nodes, [wire('source', 'result', 'no')], /input/],
  ['two incoming wires', nodes, [edge, { ...edge, id: 'another' }], /multiple connections/i],
  ['incompatible types', [node('source', 'Number'), node('result', 'NOT')], [edge], /Number.*Boolean/],
] as const)('rejects %s', (_, nodes, edges, message) => {
  const plan = planGraph({ nodes, edges })
  expect(plan).toMatchObject({ ok: false, error: { message: expect.stringMatching(message) } })
})

test('reports the missing input on the responsible node', () => {
  const plan = planGraph({
    nodes: [node('source', 'Number'), node('join', 'Add')],
    edges: [wire('source', 'join', 'a')],
  })
  expect(plan).toMatchObject({
    ok: false, error: { nodeId: 'join', portId: 'b', message: expect.stringMatching(/required input "B"/) },
  })
})

test('reports self-links and genuine cycle members instead of a downstream sink', () => {
  const nodes = [node('sink', 'Display Result'), node('x', 'NOT'), node('y', 'NOT')]
  for (const edges of [
    [wire('x', 'sink'), wire('x', 'x'), wire('x', 'y')],
    [wire('x', 'sink'), wire('x', 'y'), wire('y', 'x')],
  ]) {
    const plan = planGraph({ nodes, edges })
    expect(plan).toMatchObject({
      ok: false, error: { nodeId: expect.stringMatching(/^[xy]$/), message: expect.stringMatching(/circular/i) },
    })
  }
})

test('detects conflicting type constraints in complete graphs regardless of wire order', () => {
  const nodes = [node('s', 'String'), node('b', 'Boolean'), node('pick', 'Select'), node('sum', 'Add')]
  const edges = [wire('s', 'pick', 'true'), wire('s', 'pick', 'false'), wire('b', 'pick', 'condition'),
    wire('pick', 'sum', 'a'), wire('pick', 'sum', 'b')]
  for (const connections of [edges, [...edges].reverse()]) {
    expect(planGraph({ nodes, edges: connections })).toMatchObject({
      ok: false, error: { edgeId: expect.any(String), message: expect.stringMatching(/String.*Number/) },
    })
  }
})

test('invalid output diagnostics point to the producer and its own port', () => {
  const plan = planGraph({ nodes, edges: [{ ...edge, sourceHandle: 'unknown' }] })
  expect(plan).toMatchObject({ ok: false, error: { nodeId: 'source', edgeId: edge.id, portId: 'unknown' } })
})

test.each([
  { nodes: [{ id: 12 }], edges: [] },
  { nodes: [{ id: 'bad' }], edges: [] },
  { nodes: [{ id: 'bad', data: { kind: 'constructor' } }], edges: [] },
  { nodes, edges: [null] },
  { nodes, edges: [{ ...edge, id: 123 }] },
])('returns a diagnostic for malformed execution records %#', malformed => {
  const plan = planGraph(malformed as unknown as Parameters<typeof planGraph>[0])
  expect(plan).toMatchObject({ ok: false, error: { message: expect.any(String) } })
})
