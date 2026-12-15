export type Connection = {
  source: string
  sourceHandle: string
  target: string
  targetHandle: string
}

export type GraphEdge = Connection & { id: string }

export function withoutNodes<T extends Connection>(edges: T[], removed: Set<string>): T[] {
  return edges.filter(edge => !removed.has(edge.source) && !removed.has(edge.target))
}
