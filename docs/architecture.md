# Architecture

Vite serves index.html. src/main.ts mounts App.svelte and loads the Tailwind and CSS token entry point. App owns transient panel visibility, menus and the native help dialog. The Explorer component renders a read-only reference to planned categories. Pure functions in src/features/workspace/layout.ts choose responsive defaults and prevent overlapping drawers. Layout changes are session-only.

## Planned boundaries

- src/components holds shared views. src/features groups the workspace, graph editor, node library, properties, execution and persistence adapters. Svelte Flow is installed for H1 and will own visual interactions and viewport handling only.
- src/models will describe versioned documents with identity, name, timestamps, viewport, configured nodes and port connections. Each document has independent session history. Stores coordinate UI state. Persistence will validate JSON and store documents in IndexedDB separately from ephemeral results.
- src/engine will own graph operations, validation, node definitions and evaluation without Svelte imports. Keep general helpers in src/utils only when shared.
- Vitest discovers tests/unit and tests/integration. Playwright owns tests/e2e. Empty directories reserve future boundaries without implementing later milestones.
