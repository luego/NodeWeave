import { planGraph } from '../../engine/graph/plan'
import { ports } from '../../engine/nodes/ports'
import type { GraphNode, Kind, NodeData } from '../../models/node'
import type { GraphEdge } from '../../models/connection'
import { openProgram, schemaVersion, type Program, type Workspace } from '../workspace/programs'

function record(value: unknown, field: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(`Expected an object for ${field}.`)
  return value as Record<string, unknown>
}

function text(value: unknown, field: string, limit?: number) {
  if (typeof value !== 'string') throw new Error(`Expected text for ${field}.`)
  if (limit && value.length > limit) throw new Error(`${field} exceeds ${limit} characters.`)
  return value
}

function identifier(value: unknown, field: string) {
  const id = text(value, field)
  if (!/^[a-zA-Z0-9_./:-]+$/.test(id)) throw new Error(`Invalid ${field}.`)
  return id
}

function finite(value: unknown, field: string) {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error(`Expected a finite number for ${field}.`)
  return value
}

function point(value: unknown, field: string) {
  const position = record(value, field)
  return { x: finite(position.x, field + '.x'), y: finite(position.y, field + '.y') }
}

function readNode(value: unknown, index: number): GraphNode {
  const field = 'node ' + (index + 1)
  const node = record(value, field)
  const raw = record(node.data, field + ' data')
  if (typeof raw.kind !== 'string' || !Object.hasOwn(ports, raw.kind)) throw new Error(`Unknown node kind at ${field}.`)
  const kind = raw.kind as Kind
  const data: NodeData = { kind, label: text(raw.label, field + ' label', 80), notes: text(raw.notes, field + ' notes', 500) }
  if (kind === 'Number') data.value = raw.value === null ? null : finite(raw.value, field + ' value')
  else if (kind === 'String') data.value = text(raw.value, field + ' value')
  else if (kind === 'Boolean') {
    if (typeof raw.value !== 'boolean') throw new Error(`Expected true or false at ${field}.`)
    data.value = raw.value
  } else if ('value' in raw) throw new Error(`${kind} cannot store a configured value at ${field}.`)
  return { id: identifier(node.id, field + ' ID'), position: point(node.position, field + ' position'), data }
}

function readEdge(value: unknown, index: number): GraphEdge {
  const field = 'connection ' + (index + 1)
  const edge = record(value, field)
  return {
    id: identifier(edge.id, field + ' ID'),
    source: identifier(edge.source, field + ' source'), sourceHandle: identifier(edge.sourceHandle, field + ' output'),
    target: identifier(edge.target, field + ' target'), targetHandle: identifier(edge.targetHandle, field + ' input'),
  }
}

// Rebuild only supported fields. Never pass arbitrary JSON properties into Flow or the runtime.
export function readProgram(value: unknown): Program {
  const raw = record(value, 'program')
  if (raw.schemaVersion !== schemaVersion) throw new Error(`Expected NodeWeave schema version ${schemaVersion}.`)
  const name = text(raw.name, 'program name', 80).trim()
  if (!name) throw new Error('A program name is required.')
  const viewport = record(raw.viewport, 'viewport')
  const zoom = finite(viewport.zoom, 'zoom')
  if (zoom < 0.2 || zoom > 2) throw new Error('Zoom must be between 0.2 and 2.')
  if (!Array.isArray(raw.nodes) || !Array.isArray(raw.edges)) throw new Error('Expected nodes and edges arrays.')
  const graph = { nodes: raw.nodes.map(readNode), edges: raw.edges.map(readEdge) }
  const plan = planGraph(graph, 'draft')
  if (!plan.ok) {
    const { edgeId, message } = plan.error
    throw new Error(edgeId ? `Connection ${edgeId}. ${message}` : message)
  }
  return {
    id: identifier(raw.id, 'program ID'), name, schemaVersion,
    createdAt: finite(raw.createdAt, 'creation time'), modifiedAt: finite(raw.modifiedAt, 'modification time'),
    viewport: { ...point(viewport, 'viewport'), zoom }, ...graph,
  }
}

export function exportJSON(program: Program) {
  return JSON.stringify(readProgram(program), null, 2)
}

export function importJSON(state: Workspace, contents: string): Workspace {
  let raw: unknown
  try { raw = JSON.parse(contents) }
  catch { throw new Error('Invalid JSON. Choose a JSON file exported by NodeWeave.') }
  const program = readProgram(raw)
  program.id = crypto.randomUUID()
  const names = new Set(state.programs.map(p => p.name.toLowerCase()))
  const original = program.name
  for (let i = 2; names.has(program.name.toLowerCase()); i++) {
    const suffix = ' (' + i + ')'
    program.name = original.slice(0, 80 - suffix.length).replace(/[\ud800-\udbff]$/, '').trimEnd() + suffix
  }
  return openProgram({ ...state, programs: [...state.programs, program] }, program.id)
}

export function readWorkspace(value: unknown): Workspace {
  const raw = record(value, 'workspace')
  if (!Array.isArray(raw.programs) || !Array.isArray(raw.tabs)) throw new Error('Missing programs or tabs.')
  const programs = raw.programs.map(readProgram)
  const ids = new Set(programs.map(p => p.id))
  const names = new Set(programs.map(p => p.name.toLowerCase()))
  if (names.size !== programs.length) throw new Error('Duplicate program names.')
  const tabs = raw.tabs.map(id => identifier(id, 'tab ID'))
  const active = raw.active === null ? null : identifier(raw.active, 'active program')
  if (ids.size !== programs.length || new Set(tabs).size !== tabs.length ||
    tabs.some(id => !ids.has(id)) || (active === null ? tabs.length !== 0 : !tabs.includes(active))) {
    throw new Error('Invalid workspace references.')
  }
  return { programs, tabs, active }
}
