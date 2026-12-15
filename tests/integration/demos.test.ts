import { expect, test } from 'vitest'
import { executeGraph } from '../../src/engine/runtime/execute'
import { operations } from '../../src/engine/nodes/operations'
import { exportJSON, importJSON, readWorkspace } from '../../src/features/persistence/document'
import { demos, openDemo } from '../../src/features/workspace/demos'
import { initialWorkspace, type Program } from '../../src/features/workspace/programs'

function outputs(program: Program) {
  const execution = executeGraph(program, operations)
  if (!execution.ok) throw new Error(execution.error.message)
  expect(execution.results.size).toBe(program.nodes.length)
  const displays = program.nodes.filter(node => node.data.kind === 'Display Result')
  return displays.map(node => execution.results.get(node.id)!.inputs.value)
}

test.each([
  { name: 'Split the bill', expected: [20], input: 'People', value: 2, changed: [40] },
  { name: 'Guest list', expected: [true], input: 'Room full', value: true, changed: [false] },
  { name: 'Greeting builder', expected: ['Hello, Ada!', 11], input: 'Recipient', value: '🌍', changed: ['Hello, 🌍', 8] },
  { name: 'What to wear', expected: ['Jacket'], input: 'Temperature (°C)', value: 20, changed: ['T-shirt'] },
  { name: 'Supply budget', expected: [76], input: 'Pens quantity', value: 8, changed: [80] },
])('$name runs before and after storage, edits and JSON exchange', ({ name, expected, input, value, changed }) => {
  const demo = demos.find(item => item.name === name)!
  const state = openDemo(initialWorkspace(), demo)
  const original = state.programs[1]
  expect(outputs(original)).toEqual(expected)
  const restored = readWorkspace(structuredClone(state))
  const copy = importJSON(restored, exportJSON(restored.programs[1])).programs[2]
  expect(outputs(copy)).toEqual(expected)
  copy.nodes.find(n => n.data.label === input)!.data.value = value
  expect(outputs(copy)).toEqual(changed)
  expect(outputs(restored.programs[1])).toEqual(expected)
})
