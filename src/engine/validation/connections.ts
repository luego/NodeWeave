import type { Connection } from '../../models/connection'
import type { GraphNode } from '../../models/node'
import { ports, type DataType, type PortType } from '../nodes/ports'

function link(map: Map<string, string[]>, from: string, to: string) {
  const neighbors = map.get(from)
  if (neighbors) neighbors.push(to)
  else map.set(from, [to])
}

function reachable(links: Map<string, string[]>, start: string) {
  const seen = new Set([start])
  for (const id of seen) {
    for (const neighbor of links.get(id) ?? []) seen.add(neighbor)
  }
  return seen
}

// Resolve constraints once per graph. The editor checks a new candidate with error(),
// while the planner checks each existing edge with edgeError() and indexes inputs itself.
export function connectionRules(nodes: readonly GraphNode[], edges: readonly Connection[]) {
  const definitions = new Map(nodes.map(n => [n.id, ports[n.data.kind]]))
  const output = (id: string, handle: string) => definitions.get(id)?.outputs.find(p => p.id === handle)
  const input = (id: string, handle: string) => definitions.get(id)?.inputs.find(p => p.id === handle)
  const downstream = new Map<string, string[]>()
  const shared = new Map<string, string[]>()
  const inferred = new Map<string, DataType>()

  // All Any ports on a node share a single type. Links between these ports
  // carry constraints in either direction, independently of data flow.
  for (const { source, sourceHandle, target, targetHandle } of edges) {
    const from = output(source, sourceHandle)
    const to = input(target, targetHandle)
    if (!from || !to) continue
    link(downstream, source, target)
    if (from.type === 'Any') {
      if (to.type === 'Any') {
        link(shared, source, target)
        link(shared, target, source)
      } else inferred.set(source, to.type)
    } else if (to.type === 'Any') inferred.set(target, from.type)
  }
  const visited = new Set<string>()
  for (const [id, type] of inferred) {
    if (visited.has(id)) continue
    for (const member of reachable(shared, id)) {
      inferred.set(member, type)
      visited.add(member)
    }
  }

  function resolve(id: string, type: PortType): PortType {
    return type === 'Any' ? inferred.get(id) ?? 'Any' : type
  }

  function check({ source, sourceHandle, target, targetHandle }: Connection, inserting: boolean) {
    if (!definitions.has(source) || !definitions.has(target)) {
      return { nodeId: definitions.has(source) ? target : source, message: 'A connection endpoint no longer exists.' }
    }
    const from = output(source, sourceHandle)
    const to = input(target, targetHandle)
    const direction = 'Connect an output on the right to an input on the left.'
    if (!from) return { nodeId: source, portId: sourceHandle, message: direction }
    if (!to) return { nodeId: target, portId: targetHandle, message: direction }

    // Existing edges already occupy their own inputs. Whole-graph planning
    // checks multiplicity and cycles in one pass over the dependency index.
    if (inserting) {
      if (edges.some(e => e.target === target && e.targetHandle === targetHandle)) {
        return { nodeId: target, portId: targetHandle, message: 'This input is already connected. Delete its wire first.' }
      }
      if (reachable(downstream, target).has(source)) {
        return { nodeId: target, message: 'This connection would create a cycle.' }
      }
    }
    const a = resolve(source, from.type)
    const b = resolve(target, to.type)
    if (a !== 'Any' && b !== 'Any' && a !== b) {
      return { nodeId: target, portId: targetHandle, message: `Cannot connect a ${a} output to a ${b} input.` }
    }
    return null
  }

  return {
    resolve,
    error: (candidate: Connection) => check(candidate, true)?.message ?? null,
    edgeError: (edge: Connection) => check(edge, false),
  }
}
