import type { Graph } from '../../engine/graph/plan'
import { executeGraph, type ExecutionResult } from '../../engine/runtime/execute'
import { operations } from '../../engine/nodes/operations'
import type { Value } from '../../models/node'

export type Run = { result: ExecutionResult; duration: number }

export function runProgram(graph: Graph): Run {
  const start = performance.now()
  const result = executeGraph(graph, operations)
  return { result, duration: performance.now() - start }
}

export function formatValue(value: Value): string {
  return typeof value === 'string' ? JSON.stringify(value) : String(value)
}
