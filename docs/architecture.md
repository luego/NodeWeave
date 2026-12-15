# Architecture

Vite serves index.html. src/main.ts mounts App.svelte and loads the Tailwind and CSS token entry point. App owns transient panel visibility, menus and the native help dialog. Explorer filters the local catalog and dispatches creation requests. Pure functions in src/features/workspace/layout.ts choose responsive defaults and prevent overlapping drawers. Layout changes are session-only.

## Interactive editor

App binds the transient node list and viewport to Svelte Flow. The renderer manages pointer interactions, selection and measurements. NodeCard renders the category and configured text. ViewportTools uses the Flow context for viewport commands. Properties sends edits back by ID. Connections are disabled.

The NodeWeave model in src/models/node.ts contains the catalog and plain typed records for identity, graph coordinates, kind, label and notes. src/features/graph-editor/edit.ts creates and copies records without UI imports. Its toModel projection drops renderer state before copying. The editor converts the viewport center into graph space when inserting a node. Pan and zoom do not rewrite graph positions. The integration suite exercises JSON round trips without mounting Svelte or loading an engine.

## Boundaries

- src/components holds shared views. src/features groups the workspace, graph editor, node library, properties, execution and persistence adapters. Svelte Flow is restricted to visual interactions, rendering and viewport management.
- src/models will describe versioned documents with identity, name, timestamps, viewport, configured nodes and port connections. Each document has independent session history. Stores coordinate UI state. Persistence will validate JSON and store documents in IndexedDB separately from ephemeral results.
- src/engine will own graph operations, validation, node definitions and evaluation without Svelte imports. Keep general helpers in src/utils only when shared.
- Vitest discovers tests/unit and tests/integration. Playwright owns tests/e2e. Empty directories reserve future boundaries without implementing later milestones.
