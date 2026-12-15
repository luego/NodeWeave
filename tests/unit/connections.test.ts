import { expect, test } from 'vitest'
import { ports } from '../../src/engine/nodes/ports'
import { connectionRules } from '../../src/engine/validation/connections'
import type { GraphNode, Kind } from '../../src/models/node'
import type { Connection } from '../../src/models/connection'

function node(id: string, kind: Kind): GraphNode {
  return { id, data: { kind, label: kind, notes: '' }, position: { x: 0, y: 0 } }
}
const nodes = [
  node('n', 'Number'), node('s', 'String'), node('b', 'Boolean'),
  node('plus', 'Add'), node('minus', 'Subtract'), node('times', 'Multiply'),
  node('eq', 'Equal'), node('first', 'Select'), node('second', 'Select'),
  node('out', 'Display Result'), node('len', 'Length'), node('not', 'NOT'),
]
function wire(source: string, target: string, targetHandle = 'a', sourceHandle = 'out'): Connection {
  return { source, target, targetHandle, sourceHandle }
}

test('every kind defines unique port IDs and at least one port', () => {
  for (const { inputs, outputs } of Object.values(ports)) {
    const ids = [...inputs, ...outputs].map(p => p.id)
    expect(ids.length).toBeGreaterThan(0)
    expect(new Set(ids).size).toBe(ids.length)
  }
})

test.each([
  ['n', 'plus', 'a'], ['s', 'len', 'text'], ['b', 'not', 'value'],
  ['b', 'first', 'condition'], ['len', 'times', 'b'], ['eq', 'not', 'value'],
  ['n', 'out', 'value'], ['b', 'out', 'value'], ['s', 'out', 'value'],
])('accepts %s into %s.%s', (source, target, input) => {
  expect(connectionRules(nodes, []).error(wire(source, target, input))).toBeNull()
})

test('rejects missing endpoints, nonexistent ports and reversed directions', () => {
  const { error } = connectionRules(nodes, [])
  expect(error(wire('unknown', 'plus'))).toMatch(/endpoint/)
  expect(error(wire('n', 'unknown'))).toMatch(/endpoint/)
  for (const candidate of [
    wire('n', 'plus', 'missing'), wire('n', 'plus', 'a', 'bad'),
    wire('plus', 'minus', 'a', 'b'), wire('n', 'plus', 'out'), wire('out', 'n'),
  ]) expect(error(candidate)).toMatch(/output.*input/)
})

test('rejects incompatible primitives without coercion', () => {
  const { error } = connectionRules(nodes, [])
  expect(error(wire('s', 'plus'))).toMatch(/String.*Number/)
  expect(error(wire('n', 'first', 'condition'))).toMatch(/Number.*Boolean/)
  expect(error(wire('b', 'len', 'text'))).toMatch(/Boolean.*String/)
})

test('permits fan-out but rejects duplicates and replacement of an occupied input', () => {
  const { error } = connectionRules(nodes, [wire('n', 'plus')])
  expect(error(wire('n', 'plus', 'b'))).toBeNull()
  expect(error(wire('n', 'minus'))).toBeNull()
  expect(error(wire('n', 'plus'))).toMatch(/already connected/)
  expect(error(wire('minus', 'plus'))).toMatch(/already connected/)
})

test('rejects self-links and indirect cycles but permits converging paths', () => {
  const { error } = connectionRules(nodes, [wire('plus', 'minus'), wire('minus', 'times')])
  expect(error(wire('plus', 'plus'))).toMatch(/cycle/)
  expect(error(wire('times', 'plus'))).toMatch(/cycle/)
  expect(error(wire('plus', 'times', 'b'))).toBeNull()
})

test('Equal requires matching operands and its result remains Boolean', () => {
  const { error } = connectionRules(nodes, [wire('s', 'eq', 'b')])
  expect(error(wire('n', 'eq'))).toMatch(/Number.*String/)
  expect(error(wire('s', 'eq'))).toBeNull()
  expect(error(wire('eq', 'not', 'value'))).toBeNull()
})

test('Select respects downstream constraints across chains and independent Boolean conditions', () => {
  const chain = [wire('first', 'second', 'true'), wire('second', 'eq'), wire('n', 'eq', 'b')]
  const { error, resolve } = connectionRules(nodes, chain)
  expect(resolve('first', 'Any')).toBe('Number')
  expect(error(wire('s', 'first', 'false'))).toMatch(/String.*Number/)
  expect(error(wire('b', 'first', 'condition'))).toBeNull()
  expect(error(wire('first', 'len', 'text'))).toMatch(/Number.*String/)
  expect(connectionRules(nodes, chain.slice(0, 2)).resolve('first', 'Any')).toBe('Any')
})

test('rejects joining differently constrained Select groups in either direction', () => {
  const { error } = connectionRules(nodes, [wire('s', 'first', 'true'), wire('second', 'plus')])
  expect(error(wire('first', 'second', 'false'))).toMatch(/String.*Number/)
  expect(error(wire('second', 'first', 'false'))).toMatch(/Number.*String/)
})

test('the editor still prioritizes occupied inputs over type conflicts', () => {
  const { error } = connectionRules(nodes, [wire('n', 'plus')])
  expect(error(wire('s', 'plus'))).toMatch(/already connected/)
})
