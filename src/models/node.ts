export const library = {
  Input: ['Number', 'String', 'Boolean'],
  Math: ['Add', 'Subtract', 'Multiply', 'Divide'],
  Comparison: ['Equal', 'Greater Than', 'Less Than'],
  Logic: ['AND', 'OR', 'NOT'],
  String: ['Concatenate', 'Length'],
  Conditional: ['Select'],
  Output: ['Display Result'],
} as const

export type Category = keyof typeof library
export type Kind = typeof library[Category][number]
export type Point = { x: number; y: number }
export type Value = number | string | boolean
export type NodeData = { kind: Kind; label: string; notes: string; value?: Value | null }
export type GraphNode = { id: string; position: Point; data: NodeData }

export const categories = Object.keys(library) as Category[]
export function categoryOf(kind: Kind): Category {
  return categories.find(category => library[category].some(item => item === kind))!
}

export function searchLibrary(query: string) {
  const term = query.trim().toLowerCase()
  return categories.map(category => ({
    category,
    items: library[category].filter(kind => (category + ' ' + kind).toLowerCase().includes(term)),
  })).filter(group => group.items.length)
}
