import { expect, test } from 'vitest'
import { operations } from '../../src/engine/nodes/operations'
import { configurationError, initialData } from '../../src/engine/nodes/configuration'
import { library, type Kind, type Value } from '../../src/models/node'
import type { Values } from '../../src/engine/runtime/execute'

test('the entire catalog has operations', () => {
  expect(Object.keys(operations).sort()).toEqual(Object.values(library).flat().sort())
})

test.each([
  ['Number', 0, -2.75], ['String', '', '  hello  '], ['Boolean', false, true],
] as const)('%s supplies its default and configured value', (kind, fallback, value) => {
  const data = initialData(kind)
  expect(operations[kind]({}, { id: 'input', data })).toEqual({ out: fallback })
  expect(operations[kind]({}, { id: 'input', data: { ...data, value } })).toEqual({ out: value })
})

test.each([
  ['Number', null], ['Number', NaN], ['Number', Infinity], ['String', false], ['Boolean', 'false'],
] as const)('rejects invalid %s configuration %s', (kind, value) => {
  expect(configurationError({ ...initialData(kind), value })).toBeTruthy()
})

const cases: [Kind, Values, Value][] = [
  ['Add', { a: -1, b: 0.5 }, -0.5],
  ['Subtract', { a: 3, b: 8 }, -5],
  ['Multiply', { a: -2, b: 3 }, -6],
  ['Divide', { a: 3, b: 2 }, 1.5],
  ['Equal', { a: 'abc', b: 'abc' }, true],
  ['Equal', { a: 0, b: 1 }, false],
  ['Equal', { a: false, b: false }, true],
  ['Greater Than', { a: 3, b: 2 }, true],
  ['Greater Than', { a: 3, b: 3 }, false],
  ['Less Than', { a: -2, b: -1 }, true],
  ['Less Than', { a: 1, b: 1 }, false],
  ['AND', { a: true, b: false }, false],
  ['AND', { a: true, b: true }, true],
  ['OR', { a: false, b: true }, true],
  ['OR', { a: false, b: false }, false],
  ['NOT', { value: false }, true],
  ['NOT', { value: true }, false],
  ['Concatenate', { a: 'one ', b: 'two' }, 'one two'],
  ['Length', { text: 'A🌱' }, 2],
  ['Length', { text: '' }, 0],
  ['Select', { condition: true, true: 0, false: 1 }, 0],
  ['Select', { condition: false, true: 'yes', false: '' }, ''],
  ['Select', { condition: true, true: false, false: true }, false],
]
test.each(cases)('%s evaluates %j', (kind, inputs, out) => {
  expect(operations[kind](inputs, { id: 'op', data: initialData(kind) })).toEqual({ out })
})

test('Divide reports zero denominators', () => {
  expect(() => operations.Divide({ a: 3, b: -0 }, { id: 'q', data: initialData('Divide') }))
    .toThrow(/division by zero/i)
})

test('Display Result is a sink with no outgoing values', () => {
  expect(operations['Display Result']({ value: 0 }, { id: 'sink', data: initialData('Display Result') })).toEqual({})
})
