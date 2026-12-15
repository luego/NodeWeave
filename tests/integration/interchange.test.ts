import { expect, test } from 'vitest'
import { exportJSON, importJSON, readWorkspace } from '../../src/features/persistence/document'
import { initialWorkspace } from '../../src/features/workspace/programs'
import { runProgram } from '../../src/features/execution/run'
import { node, wire } from '../graph-fixtures'

test('JSON round trip and workspace restore preserve graph semantics and independent identities', () => {
  const original = initialWorkspace()
  const program = original.programs[0]
  program.viewport = { x: -50.25, y: 7, zoom: 0.4 }
  program.nodes = [node('left', 'String'), node('right', 'String'), node('join', 'Concatenate'), node('end', 'Display Result')]
  program.nodes[0].data.value = '🌎'
  program.nodes[1].data.value = '!'
  program.nodes[2].position = { x: -412.5, y: 700 }
  program.nodes[2].data.notes = 'A & B\nwith notes'
  program.edges = [wire('left', 'join', 'a'), wire('right', 'join', 'b'), wire('join', 'end')]
  const before = structuredClone(original)
  const json = exportJSON(program)
  const restored = readWorkspace(importJSON(importJSON(original, json), json))
  const [source, copy, other] = restored.programs
  expect(original).toEqual(before)
  expect(new Set(restored.tabs).size).toBe(3)
  expect(restored.active).toBe(other.id)
  expect(other.name).toBe('Untitled (3)')
  expect(copy).toEqual({ ...source, id: copy.id, name: 'Untitled (2)' })
  const { result } = runProgram(copy)
  expect(result.ok && result.results.get('end')?.inputs.value).toBe('🌎!')
  copy.nodes[0].data.value = 'changed'
  expect(source.nodes[0].data.value).toBe('🌎')
})
