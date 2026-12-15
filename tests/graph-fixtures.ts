import { initialData } from '../src/engine/nodes/configuration'
import type { GraphNode, Kind } from '../src/models/node'
import type { GraphEdge } from '../src/models/connection'

export function node(id: string, kind: Kind): GraphNode {
  return { id, position: { x: 0, y: 0 }, data: initialData(kind) }
}

export function wire(source: string, target: string, targetHandle = 'value'): GraphEdge {
  return { id: [source, target, targetHandle].join('/'), source, sourceHandle: 'out', target, targetHandle }
}
