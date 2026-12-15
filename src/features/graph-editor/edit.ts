import type { GraphNode, Kind, Point } from '../../models/node'
import { initialData } from '../../engine/nodes/configuration'

export const size = { width: 188, height: 152 }

export function createNode(kind: Kind, position: Point): GraphNode {
  return { id: crypto.randomUUID(), position, data: initialData(kind) }
}

// Keep Flow measurements, selection, and dragging flags out of the model.
export function toModel({ id, position, data }: GraphNode): GraphNode {
  return { id, position: { ...position }, data: { ...data } }
}

export function duplicate(nodes: GraphNode[]): GraphNode[] {
  return nodes.map(node => ({
    ...toModel(node),
    id: crypto.randomUUID(),
    position: { x: node.position.x + 36, y: node.position.y + 36 },
  }))
}

export function insertionPoint(nodes: GraphNode[], center: Point, width: number, height: number): Point {
  const origin = { x: Math.round(center.x - size.width / 2), y: Math.round(center.y - size.height / 2) }
  const dx = size.width + 64
  const dy = size.height + 24
  const cols = Math.max(0, Math.floor((width - size.width) / (2 * dx)))
  const rows = Math.max(0, Math.floor((height - size.height) / (2 * dy)))
  const offsets = (count: number) => [0, ...Array.from({ length: count }, (_, i) => [i + 1, -i - 1]).flat()]
  for (const y of offsets(rows)) {
    for (const x of offsets(cols)) {
      const point = { x: origin.x + x * dx, y: origin.y + y * dy }
      if (nodes.every(n => Math.abs(point.x - n.position.x) >= size.width ||
        Math.abs(point.y - n.position.y) >= size.height)) return point
    }
  }
  // Expand beside the visible rows when the current view has no free slot.
  let x = origin.x + (cols + 1) * dx
  for (const { position } of nodes) {
    if (Math.abs(position.y - origin.y) < size.height) x = Math.max(x, position.x + dx)
  }
  return { x, y: origin.y }
}

export function portY(index: number, count: number) {
  return 111 + (index - (count - 1) / 2) * 24
}
