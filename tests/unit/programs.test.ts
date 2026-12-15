import { expect, test } from 'vitest'
import { closeTab, createProgram, deleteProgram, editActive, EditHistory, graphOf, initialWorkspace, openProgram } from '../../src/features/workspace/programs'
import { createNode } from '../../src/features/graph-editor/edit'

test('closing tabs picks a neighbor, preserves documents and never opens a missing id', () => {
  const first = initialWorkspace()
  const second = createProgram(first, 'Two')
  const third = createProgram(second, 'Three')
  const [a, b, c] = third.tabs
  const middle = openProgram(third, b)
  expect(middle.tabs).toEqual([a, b, c])
  expect(closeTab(middle, b).active).toBe(c)
  expect(closeTab(middle, c).active).toBe(b)
  expect(closeTab(third, c).programs).toEqual(third.programs)
  const deleted = deleteProgram(closeTab(third, b), b)
  expect(deleted.programs.map(p => p.id)).toEqual([a, c])
  expect(openProgram(deleted, b)).toBe(deleted)
})

test('a copy owns its node data, edges and viewport and excludes renderer fields', () => {
  const node = { ...createNode('Number', { x: 3, y: 5 }), selected: true }
  const display = createNode('Display Result', { x: 210, y: 5 })
  const edge = { id: 'wire', source: node.id, sourceHandle: 'out', target: display.id, targetHandle: 'value', selected: true }
  const source = editActive(initialWorkspace(), graphOf({ nodes: [node, display], edges: [edge] }))
  const [a, b] = createProgram(source, 'Copy', source.programs[0]).programs
  expect(b.id).not.toBe(a.id)
  expect(b.schemaVersion).toBe(1)
  expect(b.createdAt).toBe(b.modifiedAt)
  expect(b.nodes[0]).not.toHaveProperty('selected')
  expect(b.edges[0]).not.toHaveProperty('selected')
  expect(b.edges[0].target).toBe(b.nodes[1].id)
  b.nodes[0].position.x = 44
  b.nodes[0].data.value = 90
  b.edges[0].id = 'new'
  b.viewport.zoom = 2
  expect(a.nodes[0].position.x).toBe(3)
  expect(a.nodes[0].data.value).toBe(0)
  expect(a.edges[0].id).toBe('wire')
  expect(a.viewport.zoom).toBe(1)
})

test('history restores snapshots and discards redo after branching', () => {
  const history = new EditHistory()
  const graph = { nodes: [createNode('String', { x: 0, y: 0 })], edges: [] }
  history.record(graph)
  graph.nodes[0].data.value = 'new'
  const previous = history.step('undo', graph)!
  expect(previous.nodes[0].data.value).toBe('')
  expect(history.step('redo', previous)).toEqual(graph)
  history.step('undo', graph)
  history.record(previous)
  expect(history.available('redo')).toBe(false)
})
