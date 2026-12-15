import { expect, test } from 'vitest'
import { operations } from '../../src/engine/nodes/operations'
import { executeGraph } from '../../src/engine/runtime/execute'
import { node, wire } from '../graph-fixtures'

test('string, comparison and conditional operations feed multiple displays without mutating the graph', () => {
  const left = node('left', 'String')
  left.data.value = 'Hi'
  const right = node('right', 'String')
  right.data.value = '!'
  const graph = {
    nodes: [left, right, node('greeting', 'Concatenate'), node('length', 'Length'), node('zero', 'Number'),
      node('condition', 'Greater Than'), node('pick', 'Select'), node('text', 'Display Result'), node('count', 'Display Result')],
    edges: [wire('left', 'greeting', 'a'), wire('right', 'greeting', 'b'), wire('greeting', 'length', 'text'),
      wire('length', 'condition', 'a'), wire('zero', 'condition', 'b'), wire('condition', 'pick', 'condition'),
      wire('greeting', 'pick', 'true'), wire('right', 'pick', 'false'), wire('pick', 'text'), wire('length', 'count')],
  }
  const before = structuredClone(graph)
  const result = executeGraph(graph, operations)
  expect(result.ok && result.results.get('text')?.inputs.value).toBe('Hi!')
  expect(result.ok && result.results.get('count')?.inputs.value).toBe(3)
  expect(graph).toEqual(before)
})

test('distinguishes invalid values from division failures and recovers after editing', () => {
  const a = node('a', 'Number')
  a.data.value = 10
  const b = node('b', 'Number')
  const graph = { nodes: [a, b, node('quotient', 'Divide')], edges: [wire('a', 'quotient', 'a'), wire('b', 'quotient', 'b')] }
  expect(executeGraph(graph, operations)).toMatchObject({
    ok: false, phase: 'execution', error: { nodeId: 'quotient', message: expect.stringMatching(/division by zero/i) },
  })
  b.data.value = null
  expect(executeGraph(graph, operations)).toMatchObject({ ok: false, phase: 'validation', error: { nodeId: 'b' } })
  b.data.value = 4
  const result = executeGraph(graph, operations)
  expect(result.ok && result.results.get('quotient')?.outputs.out).toBe(2.5)
})
