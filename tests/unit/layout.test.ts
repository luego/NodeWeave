import { expect, test } from 'vitest'
import { initialLayout, toggle } from '../../src/features/workspace/layout'

test('desktop panels can be hidden independently and restored', () => {
  const original = initialLayout(1280)
  const hidden = toggle(original, 'Explorer', 1280)
  expect(hidden).toEqual({ Explorer: false, Output: true, Properties: true })
  expect(toggle(hidden, 'Explorer', 1280)).toEqual(original)
})

test('narrow windows never open two overlapping side panels', () => {
  const layout = initialLayout(390)
  expect(layout).toEqual({ Explorer: false, Output: true, Properties: false })
  const visible = toggle(toggle(layout, 'Explorer', 390), 'Properties', 390)
  expect(visible).toEqual({ Explorer: false, Output: true, Properties: true })
})
