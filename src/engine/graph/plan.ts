import type { GraphNode } from '../../models/node'
import type { GraphEdge } from '../../models/connection'
import { configurationError } from '../nodes/configuration'
import { ports } from '../nodes/ports'
import { connectionRules } from '../validation/connections'

export type Graph = {
  nodes: readonly GraphNode[]
  edges: readonly GraphEdge[]
}

export type GraphError = {
  message: string
  nodeId?: string
  edgeId?: string
  portId?: string
}

type Step = {
  node: GraphNode
  incoming: Map<string, GraphEdge>
  dependents: Step[]
  waiting: number
}

type Plan =
  | { ok: false; error: GraphError }
  | { ok: true; steps: Step[]; resolve: ReturnType<typeof connectionRules>['resolve'] }

function invalid(message: string, nodeId?: string, edgeId?: string, portId?: string): Plan {
  return { ok: false, error: { message, nodeId, edgeId, portId } }
}

// A blocked node can be downstream of a cycle. Follow blocked predecessors
// until we revisit a node so the diagnostic identifies an actual cycle member.
function cycleMember(start: Step, steps: Map<string, Step>): string {
  const seen = new Set<Step>()
  let current = start
  while (!seen.has(current)) {
    seen.add(current)
    const edge = [...current.incoming.values()].find(e => steps.get(e.source)!.waiting > 0)!
    current = steps.get(edge.source)!
  }
  return current.node.id
}

// A saved draft can have unwired inputs and an explicitly blank Number.
export function planGraph(graph: Graph, mode: 'execute' | 'draft' = 'execute'): Plan {
  if (!Array.isArray(graph?.nodes) || !Array.isArray(graph.edges)) {
    return invalid('A graph needs node and connection arrays.')
  }
  const { nodes, edges } = graph
  const steps = new Map<string, Step>()
  for (const node of nodes) {
    if (typeof node?.id !== 'string' || !node.id.trim()) return invalid('Each node needs an ID.')
    if (steps.has(node.id)) return invalid(`Duplicate node ID "${node.id}".`, node.id)
    if (typeof node.data?.kind !== 'string') return invalid('A node kind is required.', node.id)
    if (!Object.hasOwn(ports, node.data.kind)) return invalid(`Unknown node kind "${node.data.kind}".`, node.id)
    const problem = configurationError(node.data)
    const blank = mode === 'draft' && node.data.kind === 'Number' && node.data.value === null
    if (problem && !blank) return invalid(problem, node.id)
    steps.set(node.id, { node, incoming: new Map(), dependents: [], waiting: 0 })
  }

  const ids = new Set<string>()
  for (const edge of edges) {
    if (typeof edge?.id !== 'string' || !edge.id.trim()) return invalid('Each connection needs an ID.')
    if (ids.has(edge.id)) return invalid(`Duplicate connection ID "${edge.id}".`, edge.target, edge.id)
    ids.add(edge.id)
  }

  const rules = connectionRules(nodes, edges)
  for (const edge of edges) {
    const { id, target, targetHandle } = edge
    const problem = rules.edgeError(edge)
    if (problem) return { ok: false, error: { ...problem, edgeId: id } }
    const step = steps.get(target)!
    if (step.incoming.has(targetHandle)) {
      return invalid(`Multiple connections to input "${targetHandle}".`, target, id, targetHandle)
    }
    step.incoming.set(targetHandle, edge)
  }

  // Build adjacency in document order, independent of the order of wire creation.
  const ready: Step[] = []
  for (const step of steps.values()) {
    step.waiting = step.incoming.size
    if (!step.waiting) ready.push(step)
    for (const edge of step.incoming.values()) steps.get(edge.source)!.dependents.push(step)
  }
  for (const step of ready) {
    for (const dependent of step.dependents) {
      if (--dependent.waiting === 0) ready.push(dependent)
    }
  }
  if (ready.length !== steps.size) {
    const blocked = [...steps.values()].find(step => step.waiting > 0)!
    const id = cycleMember(blocked, steps)
    return invalid(`Circular dependency involving node "${id}".`, id)
  }

  if (mode === 'draft') return { ok: true, steps: ready, resolve: rules.resolve }
  for (const { node, incoming } of ready) {
    for (const port of ports[node.data.kind].inputs) {
      if (!incoming.has(port.id)) {
        return invalid(`Missing required input "${port.label}" on ${node.data.kind}.`, node.id, undefined, port.id)
      }
    }
  }
  return { ok: true, steps: ready, resolve: rules.resolve }
}
