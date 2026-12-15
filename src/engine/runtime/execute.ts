import type { Kind, NodeData, Value } from '../../models/node'
import { planGraph, type Graph, type GraphError } from '../graph/plan'
import { ports, type PortType } from '../nodes/ports'

export type { Value } from '../../models/node'
export type Values = Readonly<Record<string, Value>>
export type Operation = (inputs: Values, node: Readonly<{ id: string; data: Readonly<NodeData> }>) => Values
export type Operations = Readonly<Partial<Record<Kind, Operation>>>
export type NodeResult = { inputs: Values; outputs: Values }
export type ExecutionResult =
  | { ok: true; results: ReadonlyMap<string, NodeResult> }
  | { ok: false; phase: 'validation' | 'execution'; error: GraphError }

function matches(value: unknown, type: PortType) {
  if (typeof value === 'number') return Number.isFinite(value) && (type === 'Number' || type === 'Any')
  if (typeof value === 'boolean') return type === 'Boolean' || type === 'Any'
  return typeof value === 'string' && (type === 'String' || type === 'Any')
}

export function executeGraph(graph: Graph, operations: Operations): ExecutionResult {
  const plan = planGraph(graph)
  if (!plan.ok) return { ok: false, phase: 'validation', error: plan.error }

  for (const { node } of plan.steps) {
    if (typeof operations[node.data.kind] !== 'function') {
      return {
        ok: false, phase: 'validation',
        error: { nodeId: node.id, message: `No operation registered for ${node.data.kind}.` },
      }
    }
  }

  const results = new Map<string, NodeResult>()
  for (const { node: { id, data }, incoming } of plan.steps) {
    const definition = ports[data.kind]
    const inputs: Record<string, Value> = {}
    for (const port of definition.inputs) {
      const edge = incoming.get(port.id)!
      inputs[port.id] = results.get(edge.source)!.outputs[edge.sourceHandle]
    }
    try {
      const operation = operations[data.kind]!
      const returned = operation(Object.freeze(inputs), { id, data: { ...data } })
      if (!returned || typeof returned !== 'object' || Array.isArray(returned) || 'then' in returned) {
        throw new Error('Expected a synchronous record of output values.')
      }
      const outputs: Record<string, Value> = {}
      for (const port of definition.outputs) {
        const type = plan.resolve(id, port.type)
        const value = returned[port.id]
        if (!Object.hasOwn(returned, port.id) || !matches(value, type)) {
          return {
            ok: false, phase: 'execution',
            error: { nodeId: id, portId: port.id, message: `Expected ${type} at output "${port.id}" on ${data.kind}.` },
          }
        }
        outputs[port.id] = value
      }
      if (Object.keys(returned).length !== definition.outputs.length) {
        throw new Error('Operation returned an undeclared output.')
      }
      results.set(id, { inputs, outputs })
    } catch (cause) {
      const detail = cause instanceof Error ? cause.message
        : typeof cause === 'string' ? cause : 'Unknown operation failure.'
      return { ok: false, phase: 'execution', error: { nodeId: id, message: `${data.kind} failed: ${detail}` } }
    }
  }
  return { ok: true, results }
}
