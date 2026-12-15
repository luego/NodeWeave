import { expect, test } from 'vitest'
import { exportJSON, importJSON, readProgram, readWorkspace } from '../../src/features/persistence/document'
import { filename } from '../../src/features/persistence/files'
import { graphSVG } from '../../src/features/persistence/image'
import { initialWorkspace } from '../../src/features/workspace/programs'
import { node, wire } from '../graph-fixtures'

const workspace = initialWorkspace()
const base = workspace.programs[0]
const input = node('a', 'Number')
const result = node('b', 'Display Result')
const valid = { ...base, nodes: [input, result], edges: [wire('a', 'b')] }

test.each([
  [{ schemaVersion: 2 }, /schema version/],
  [{ name: '  ' }, /name/],
  [{ modifiedAt: 'soon' }, /modification time/],
  [{ viewport: { x: 0, y: 0, zoom: 0 } }, /Zoom/],
  [{ nodes: {} }, /arrays/],
  [{ nodes: [null] }, /node 1/],
  [{ nodes: [{ ...input, id: '"bad' }] }, /node 1 ID/],
  [{ nodes: [input, input] }, /Duplicate node/],
  [{ nodes: [{ ...input, position: { x: Infinity, y: 0 } }] }, /position.x/],
  [{ nodes: [{ ...input, data: { ...input.data, kind: 'constructor' } }] }, /Unknown node/],
  [{ nodes: [{ ...input, data: { ...input.data, value: '3' } }] }, /node 1 value/],
  [{ nodes: [{ ...input, data: { ...input.data, notes: 3 } }] }, /notes/],
  [{ edges: [wire('a', 'missing')] }, /endpoint/],
  [{ edges: [wire('a', 'b', 'bad')] }, /output/],
  [{ edges: [wire('a', 'b'), wire('a', 'b')] }, /Duplicate connection/],
  [{ edges: [wire('a', 'b'), { ...wire('a', 'b'), id: 'two' }] }, /Multiple connections/],
  [{ nodes: [input, node('b', 'NOT')] }, /Cannot connect/],
  [{ nodes: [node('a', 'Add')], edges: [wire('a', 'a', 'a')] }, /Circular dependency/],
] as const)('rejects bad program data %#', (change, error) => {
  expect(() => readProgram({ ...valid, ...change })).toThrow(error)
})

test('preserves incomplete drafts and excludes transient or unknown fields', () => {
  const draft = { ...base, nodes: [{ ...input, selected: true, data: { ...input.data, value: null } }, node('sum', 'Add')],
    run: { result: 'secret' } }
  const json = exportJSON(draft)
  expect(json).not.toMatch(/selected|secret/)
  expect(readProgram(JSON.parse(json)).nodes[0].data.value).toBeNull()
  expect(() => importJSON(workspace, '{')).toThrow(/Invalid JSON/)
  expect(() => readWorkspace({ ...workspace, tabs: [] })).toThrow(/references/)
  expect(readWorkspace(workspace)).toEqual(workspace)
})

test('uses readable filenames and a fallback for punctuation', () => {
  expect(filename('  Price / Qty: €  ', 'JSON')).toBe('Price - Qty- €.json')
  expect(filename('...', 'SVG')).toBe('NodeWeave.svg')
})

test('bounds include backward wires and negative coordinates and all text is escaped', () => {
  const program = structuredClone(valid)
  program.nodes[0].position = { x: 600, y: -300 }
  program.nodes[1].position = { x: -100, y: 50 }
  program.nodes[1].data.label = '<script>&'
  const { svg, width, height } = graphSVG(program)
  expect(width).toBeGreaterThan(888 + 64)
  expect(height).toBe(566)
  expect(svg).toContain('&lt;script&gt;&amp;')
  expect(svg).not.toContain('<script>')
  expect(() => graphSVG(base)).toThrow(/Add a node/)
})

test('routes same-row return wires below the cards and expands the image bounds', () => {
  const program = structuredClone(valid)
  program.nodes[0].position.x = 350
  const { svg, height } = graphSVG(program)
  expect(svg).toContain('176 H0')
  expect(height).toBe(240)
})

test('collision suffixes respect the name limit without splitting emoji', () => {
  const state = initialWorkspace()
  state.programs[0].name = 'a'.repeat(75) + '🌍'
  const copy = importJSON(state, exportJSON(state.programs[0])).programs[1]
  expect(copy.name).toBe('a'.repeat(75) + ' (2)')
  expect(readProgram(copy)).toEqual(copy)
})
