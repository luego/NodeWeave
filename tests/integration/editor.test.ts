import { test, expect } from 'vitest'
import { createNode, duplicate, toModel } from '../../src/features/graph-editor/edit'
import { searchLibrary } from '../../src/models/node'

test('all library entries round-trip as plain data without renderer state or execution', () => {
  const kinds = searchLibrary('').flatMap(group => group.items)
  expect(kinds).toHaveLength(17)
  const models = kinds.map(kind => createNode(kind, { x: -10.5, y: 42 }))
  const rendered = models.map(n => ({ ...n, selected: true, measured: { width: 188 }, type: 'card' }))
  const restored = JSON.parse(JSON.stringify(rendered.map(toModel)))
  expect(restored).toEqual(models)
  expect(duplicate(restored).map(n => n.data)).toEqual(models.map(n => n.data))
})
