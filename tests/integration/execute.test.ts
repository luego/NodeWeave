import { expect, test, vi } from 'vitest'
import type { Kind } from '../../src/models/node'
import { executeGraph, type Operation, type Operations, type Values } from '../../src/engine/runtime/execute'
import type { Graph } from '../../src/engine/graph/plan'
import { node, wire } from '../graph-fixtures'

// These operations belong to the test fixture. Graph documents contain no code.
const graph: Graph = {
  nodes: [
    node('final', 'Display Result'), node('join', 'Subtract'), node('left', 'Add'),
    node('right', 'Multiply'), node('seed', 'Number'), node('factor', 'Number'),
  ],
  edges: [
    wire('join', 'final'), wire('right', 'join', 'b'), wire('left', 'join', 'a'),
    wire('seed', 'right', 'a'), wire('factor', 'left', 'b'),
    wire('seed', 'left', 'a'), wire('factor', 'right', 'b'),
  ],
}
const operations: Operations = {
  Number: (_, { id }) => ({ out: id === 'seed' ? 5 : 2 }),
  Add: ({ a, b }) => ({ out: Number(a) + Number(b) }),
  Multiply: ({ a, b }) => ({ out: Number(a) * Number(b) }),
  Subtract: ({ a, b }) => ({ out: Number(a) - Number(b) }),
  'Display Result': () => ({}),
}

test('runs a diamond exactly once per node, propagates by handle and repeats deterministically', () => {
  const original = structuredClone(graph)
  const calls: string[] = []
  const wrapped: Partial<Record<Kind, Operation>> = {}
  for (const { data: { kind } } of graph.nodes) {
    wrapped[kind] = (inputs, node) => {
      calls.push(node.id)
      return operations[kind]!(inputs, node)
    }
  }
  const first = executeGraph(graph, wrapped)
  const second = executeGraph(graph, wrapped)
  const order = ['seed', 'factor', 'left', 'right', 'join', 'final']
  expect(calls).toEqual([...order, ...order])
  expect(first).toEqual(second)
  expect(graph).toEqual(original)
  if (!first.ok || !second.ok) throw new Error('Expected both runs to succeed')
  expect(first.results).not.toBe(second.results)
  expect([...first.results.keys()]).toEqual(order)
  expect(first.results.get('join')).toEqual({ inputs: { a: 7, b: 10 }, outputs: { out: -3 } })
  expect(first.results.get('final')?.inputs.value).toBe(-3)
})

test('empty graphs succeed and disconnected branches preserve falsy primitive values', () => {
  expect(executeGraph({ nodes: [], edges: [] }, {})).toEqual({ ok: true, results: new Map() })
  const nodes = [node('s', 'String'), node('b', 'Boolean'), node('n', 'Number')]
  const sinks = nodes.map(n => node(n.id + '-sink', 'Display Result'))
  const edges = nodes.map((n, i) => wire(n.id, sinks[i].id))
  const run = executeGraph({ nodes: [...nodes, ...sinks], edges }, {
    String: () => ({ out: '' }), Boolean: () => ({ out: false }), Number: () => ({ out: 0 }),
    'Display Result': () => ({}),
  })
  expect(run.ok && sinks.map(n => run.results.get(n.id)?.inputs.value)).toEqual(['', false, 0])
})

test('invalid branches and missing operations block all evaluation', () => {
  const source = vi.fn(() => ({ out: 5 }))
  const registry = { ...operations, Number: source }
  const extra = node('bad', 'NOT')
  for (const edges of [graph.edges, [...graph.edges, wire('bad', 'bad')]]) {
    expect(executeGraph({ nodes: [...graph.nodes, extra], edges }, registry)).toMatchObject({
      ok: false, phase: 'validation', error: { nodeId: 'bad' },
    })
  }
  expect(executeGraph(graph, { ...registry, Subtract: undefined })).toMatchObject({
    ok: false, phase: 'validation', error: { nodeId: 'join', message: expect.stringMatching(/operation/) },
  })
  expect(source).not.toHaveBeenCalled()
})

test('isolates graph metadata from operation writes and snapshots returned values', () => {
  const returned = { out: 1 }
  const run = executeGraph(graph, {
    ...operations,
    Number: (_, node) => {
      Object.assign(node.data, { label: 'modified' })
      returned.out++
      return returned
    },
  })
  expect(graph.nodes.at(-1)?.data.label).toBe('Number')
  expect(run.ok && run.results.get('left')?.inputs).toEqual({ a: 2, b: 3 })
})

test('stops at the failing node, identifies it and isolates the next run', () => {
  const sink = vi.fn(() => ({}))
  const run = executeGraph(graph, {
    ...operations, Subtract: () => { throw new Error('fixture error') }, 'Display Result': sink,
  })
  expect(run).toMatchObject({
    ok: false, phase: 'execution', error: { nodeId: 'join', message: 'Subtract failed: fixture error' },
  })
  expect(sink).not.toHaveBeenCalled()
  expect(executeGraph(graph, operations).ok).toBe(true)
})

test.each([{}, { out: '5' }, { out: Infinity }, { out: NaN }, { out: 1, extra: 2 }])(
  'rejects invalid outputs %j', output => {
    const run = executeGraph(graph, { ...operations, Number: () => output as Values })
    expect(run).toMatchObject({ ok: false, phase: 'execution', error: { nodeId: 'seed' } })
  },
)

test('reports non-Error exceptions without trying to stringify arbitrary objects', () => {
  const result = executeGraph(graph, { ...operations, Number: () => { throw Object.create(null) } })
  expect(result).toMatchObject({ ok: false, phase: 'execution', error: { nodeId: 'seed' } })
})
