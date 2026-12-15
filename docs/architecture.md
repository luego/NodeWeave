# Architecture

Vite serves index.html. src/main.ts mounts App.svelte and loads the Tailwind and CSS token entry point. App owns transient panel visibility, menus and the native help dialog. Explorer filters the local catalog and dispatches creation requests. Pure functions in src/features/workspace/layout.ts choose responsive defaults and prevent overlapping drawers. Layout changes are session-only.

## Interactive editor

App binds the transient nodes, edges and viewport to Svelte Flow. The renderer manages pointer interactions, selection and measurements. NodeCard renders the category and configured text. ViewportTools uses the Flow context for viewport commands. Properties sends edits back by ID.

The NodeWeave model in src/models/node.ts contains the catalog and plain typed records for identity, graph coordinates, kind, label and notes. src/features/graph-editor/edit.ts creates and copies records without UI imports. Its toModel projection drops renderer state before copying. The editor converts the viewport center into graph space when inserting a node. Pan and zoom do not rewrite graph positions. The integration suite exercises JSON round trips without mounting Svelte or loading an engine.

## Ports and connections

The serializable GraphEdge model records an ID and the source and target node and port IDs. The UI adds selection state separately. Port definitions live in src/engine/nodes/ports.ts. NodeWeave validates each proposed connection during interaction and again before insertion. Flow passes same-direction attempts through so the editor can explain why they are invalid. Removing nodes filters both endpoints of every edge.

The validator in src/engine/validation/connections.ts indexes accepted edges. A candidate would close a cycle if its target can already reach its source. A separate undirected map links unresolved ports sharing a primitive type. Rebuilding that map on edits releases constraints after disconnection. The renderer reads inferred types from context without modifying node data. No runtime is involved.

## Standalone execution

The TypeScript planner in src/engine/graph/plan.ts validates the full graph and orders its dependencies. The runtime in src/engine/runtime/execute.ts checks operation availability, resolves inputs and collects per-node results. Operations are supplied separately by trusted application code. The H3 fixtures exercise this boundary directly in Node.js. The editor has no runtime dependency. See [execution behavior](execution-engine.md).

## Boundaries

- src/components holds shared views. src/features groups the workspace, graph editor, node library, properties, execution and persistence adapters. Svelte Flow is restricted to visual interactions, rendering and viewport management.
- src/models will describe versioned documents with identity, name, timestamps, viewport, configured nodes and port connections. Each document has independent session history. Stores coordinate UI state. Persistence will validate JSON and store documents in IndexedDB separately from ephemeral results.
- src/engine owns port definitions, validation, planning and evaluation without Svelte imports. Keep general helpers in src/utils only when shared.
- Vitest discovers tests/unit and tests/integration. Playwright owns tests/e2e. Empty directories reserve future boundaries without implementing later milestones.
