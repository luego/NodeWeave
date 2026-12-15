import { expect, test } from 'vitest'
import { planGraph } from '../../src/engine/graph/plan'
import { size } from '../../src/features/graph-editor/edit'
import { demos, openDemo } from '../../src/features/workspace/demos'
import { initialWorkspace } from '../../src/features/workspace/programs'

test.each(demos)('$name opens as distinct editable copies with non-overlapping cards', demo => {
  const first = openDemo(initialWorkspace(), demo)
  const second = openDemo(first, demo)
  const [, a, b] = second.programs
  expect(first.tabs).toEqual([first.programs[0].id, a.id])
  expect(second.active).toBe(b.id)
  expect(b.id).not.toBe(a.id)
  expect(b.name).toBe(a.name + ' (2)')
  expect(planGraph(b).ok).toBe(true)
  for (const [index, { position }] of b.nodes.entries()) {
    for (const other of b.nodes.slice(0, index)) {
      expect(Math.abs(position.x - other.position.x) >= size.width ||
        Math.abs(position.y - other.position.y) >= size.height).toBe(true)
    }
  }
  a.nodes[0].data.label = 'Changed'
  expect(b.nodes[0].data.label).not.toBe('Changed')
})

test('every stage of the large graph contributes to the final display', () => {
  const demo = demos.find(item => item.name === 'Supply budget')!
  const { nodes, edges } = openDemo(initialWorkspace(), demo).programs[1]
  expect(nodes.length).toBeGreaterThanOrEqual(20)
  const needed = new Set(nodes.filter(node => node.data.kind === 'Display Result').map(node => node.id))
  expect(needed.size).toBe(1)
  for (const id of needed) {
    for (const edge of edges) if (edge.target === id) needed.add(edge.source)
  }
  expect(needed.size).toBe(nodes.length)
})
