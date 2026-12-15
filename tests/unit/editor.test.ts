import { expect, test } from 'vitest'
import { createNode, duplicate, insertionPoint } from '../../src/features/graph-editor/edit'
import { categoryOf, searchLibrary } from '../../src/models/node'

test('library matches names and categories, ignoring case and whitespace', () => {
  expect(searchLibrary('  MATH ')[0].items).toEqual(['Add', 'Subtract', 'Multiply', 'Divide'])
  expect(searchLibrary('LEss')).toEqual([{ category: 'Comparison', items: ['Less Than'] }])
  expect(searchLibrary('unknown')).toEqual([])
  for (const { category, items } of searchLibrary('')) {
    for (const kind of items) expect(categoryOf(kind)).toBe(category)
  }
})

test('copies have independent identities and preserve group spacing and configuration', () => {
  const a = createNode('Number', { x: -30.5, y: 90 })
  const b = createNode('Add', { x: 50, y: 90 })
  a.data.notes = 'first'
  const [c, d] = duplicate([a, b])
  expect(new Set([a.id, b.id, c.id, d.id]).size).toBe(4)
  expect(c.data).toEqual(a.data)
  expect(d.position.x - c.position.x).toBe(80.5)
  c.data.notes = 'changed'
  expect(a.data.notes).toBe('first')
})

test('adds a second node clear of the first at the viewport center', () => {
  const center = { x: 42, y: -64 }
  const first = createNode('String', insertionPoint([], center, 800, 500))
  expect(first.position).toEqual({ x: -52, y: -140 })
  expect(insertionPoint([first], center, 800, 500).x).toBeGreaterThan(136)
})

test('crowded canvases expand without reusing an occupied position', () => {
  const nodes = Array.from({ length: 7 }, (_, i) => createNode('Number', { x: i * 252, y: 0 }))
  expect(insertionPoint(nodes, { x: 94, y: 76 }, 190, 152)).toEqual({ x: 1764, y: 0 })
})
