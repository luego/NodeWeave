# Architecture

Vite serves index.html. src/main.ts mounts App.svelte and loads the Tailwind and CSS token entry point. App owns transient panel visibility, menus and the native help dialog. Explorer filters the local catalog and dispatches creation requests. Pure functions in src/features/workspace/layout.ts choose responsive defaults and prevent overlapping drawers. Layout changes are session-only.

## Interactive editor

The [local demo builders](../src/features/workspace/demos.ts) create ordinary program documents on demand. Each builder uses the same node defaults and port definitions as the editor. Opening a demo allocates fresh IDs and resolves name collisions using the same rule as JSON import. The editor fits the new graph after mounting it. Execution, undo, persistence and export use the existing program paths.

App binds the transient nodes, edges and viewport to Svelte Flow. The renderer manages pointer interactions, selection and measurements. NodeCard renders the category and configured text. ViewportTools uses the Flow context for viewport commands. Properties sends edits back by ID.

The NodeWeave model in src/models/node.ts contains the catalog and plain typed records for identity, graph coordinates, kind, label, notes and configured input value. src/features/graph-editor/edit.ts creates and copies records without UI imports. Its toModel projection drops renderer state before copying. The editor converts the viewport center into graph space when inserting a node. Pan and zoom do not rewrite graph positions. The integration suite exercises JSON round trips without mounting Svelte.

## Ports and connections

The serializable GraphEdge model records an ID and the source and target node and port IDs. The UI adds selection state separately. Port definitions live in src/engine/nodes/ports.ts. NodeWeave validates each proposed connection during interaction and again before insertion. Flow passes same-direction attempts through so the editor can explain why they are invalid. Removing nodes filters both endpoints of every edge.

The validator in src/engine/validation/connections.ts indexes accepted edges. A candidate would close a cycle if its target can already reach its source. A separate undirected map links unresolved ports sharing a primitive type. Rebuilding that map on edits releases constraints after disconnection. The renderer reads inferred types from context without modifying node data. No runtime is involved.

## Standalone execution

The TypeScript planner in src/engine/graph/plan.ts validates the full graph and orders its dependencies. The runtime in src/engine/runtime/execute.ts checks operation availability, resolves inputs and collects per-node results. Operations are supplied separately by trusted application code. The built-in registry and configuration rules live in src/engine/nodes. Both the editor and Node.js tests use the same operations.

The editor adapter in src/features/execution/run.ts measures the synchronous run. App holds its transient result separately from the node and edge arrays. Output and NodeCard read the run without adding runtime fields to the document. Value changes, additions, deletions and new connections invalidate the run. Moving or renaming nodes preserves it. See [execution behavior](execution-engine.md).

## Boundaries

- src/components holds shared views. src/features groups the workspace, graph editor, node library, properties, execution and persistence adapters. Svelte Flow is restricted to visual interactions, rendering and viewport management.
- src/features/workspace/programs.ts defines versioned documents, tab operations and per-program graph history. Each document owns an ID, name, timestamps, viewport, configured nodes and connections. Node and edge IDs are local to their document.
- src/engine owns port definitions, validation, planning and evaluation without Svelte imports. Keep general helpers in src/utils only when shared.
- Vitest discovers tests/unit and tests/integration. Playwright owns tests/e2e. Empty directories reserve future boundaries without implementing later milestones.

## Workspace recovery

The editor mounts after the local IndexedDB read. A new workspace starts with Untitled. A saved workspace can have zero documents or zero open tabs. The adapter in src/features/workspace/local.ts writes a single workspace snapshot per transaction so that the tab IDs and documents stay consistent. The adapter reads a separate revision key alongside the workspace. Each write compares that key with the last revision this window loaded or committed, then replaces both records in one read-write transaction. Existing workspaces acquire a revision on their next save. A mismatch stops autosave and leaves local changes available for JSON export. Ordinary failures keep the previous revision for retry. A failed initial read leaves the saved record untouched and launches a temporary workspace.

The active document ID keys the Flow instance. Switching programs clears selection, pending connections and execution results. Each session history stores up to 100 graph snapshots, excluding viewport changes, selection, measurements and intermediate drag positions. Closing a tab retains its history. Deletion releases it. Undo and redo restore graph data without moving the viewport.

## Program files and images

The [document reader](../src/features/persistence/document.ts) rebuilds supported fields from untrusted JSON and IndexedDB records. Version 1 stores one program with its ID, name, creation and modification times in milliseconds, viewport (x, y, zoom), nodes and edges. The reader checks field types and limits, then validates graph structure through the planner. Unknown fields are discarded. Workspace restoration additionally checks identity, names, tab references and the active program. Invalid saved data disables writes for that session.

Import preserves node and connection IDs, timestamps, configuration, labels, notes, layout and viewport. It assigns a new program ID and resolves name collisions before opening the tab. Selection, measured dimensions, editing history and execution data stay outside the file.

The [image renderer](../src/features/persistence/image.ts) uses graph coordinates, shared card dimensions, port geometry and resolved types. It escapes user text and fits the SVG viewBox around every card and wire with 32 units of padding. PNG uses the same standalone SVG and a detached canvas. Raster size targets 2× with a 16,384 pixel side limit and a roughly 16 megapixel budget. Neither format changes the editor viewport.
