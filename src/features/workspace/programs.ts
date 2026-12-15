import type { GraphNode, Point } from '../../models/node'
import type { GraphEdge } from '../../models/connection'
import { toModel } from '../graph-editor/edit'

export const schemaVersion = 1
export const minZoom = 0.05
export const maxZoom = 2
export type Graph = { nodes: GraphNode[]; edges: GraphEdge[] }
export type Program = Graph & {
  id: string
  name: string
  schemaVersion: number
  createdAt: number
  modifiedAt: number
  viewport: Point & { zoom: number }
}
export type Workspace = { programs: Program[]; tabs: string[]; active: string | null }

export function graphOf({ nodes, edges }: Graph): Graph {
  return {
    nodes: nodes.map(toModel),
    edges: edges.map(({ id, source, sourceHandle, target, targetHandle }) =>
      ({ id, source, sourceHandle, target, targetHandle })),
  }
}

export function openProgram(state: Workspace, id: string): Workspace {
  if (state.active === id || !state.programs.some(p => p.id === id)) return state
  return { ...state, active: id, tabs: state.tabs.includes(id) ? state.tabs : [...state.tabs, id] }
}

export function closeTab(state: Workspace, id: string): Workspace {
  const tabs = state.tabs.filter(tab => tab !== id)
  const next = tabs[state.tabs.indexOf(id)] ?? tabs.at(-1) ?? null
  return { ...state, tabs, active: state.active === id ? next : state.active }
}

export function deleteProgram(state: Workspace, id: string): Workspace {
  return { ...closeTab(state, id), programs: state.programs.filter(p => p.id !== id) }
}

export function withSuffix(original: string, suffix: string) {
  return original.slice(0, 80 - suffix.length).replace(/[\ud800-\udbff]$/, '').trimEnd() + suffix
}

export function availableName(state: Workspace, original: string) {
  const names = new Set(state.programs.map(p => p.name.toLowerCase()))
  let name = original
  for (let i = 2; names.has(name.toLowerCase()); i++) {
    name = withSuffix(original, ' (' + i + ')')
  }
  return name
}

export function createProgram(state: Workspace, name: string, source?: Graph & { viewport?: Program['viewport'] }): Workspace {
  const now = Date.now()
  const program: Program = {
    id: crypto.randomUUID(), name: name.trim(), createdAt: now, modifiedAt: now, schemaVersion,
    viewport: source?.viewport ? { ...source.viewport } : { x: 0, y: 0, zoom: 1 },
    ...(source ? graphOf(source) : { nodes: [], edges: [] }),
  }
  return openProgram({ ...state, programs: [...state.programs, program] }, program.id)
}

export function initialWorkspace() {
  return createProgram({ programs: [], tabs: [], active: null }, 'Untitled')
}

export function editActive(state: Workspace, change: Partial<Pick<Program, 'name' | 'viewport'>> | Graph): Workspace {
  return { ...state, programs: state.programs.map(program => program.id === state.active
    ? { ...program, ...change, modifiedAt: Date.now() } : program) }
}

export class EditHistory {
  private undo: Graph[] = []
  private redo: Graph[] = []

  available(direction: 'undo' | 'redo') { return this[direction].length > 0 }

  record(previous: Graph) {
    this.undo.push(graphOf(previous))
    if (this.undo.length > 100) this.undo.shift()
    this.redo = []
  }

  step(direction: 'undo' | 'redo', current: Graph) {
    const graph = this[direction].pop()
    if (graph) this[direction === 'undo' ? 'redo' : 'undo'].push(graphOf(current))
    return graph
  }
}
