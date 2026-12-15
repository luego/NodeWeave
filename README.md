# NodeWeave

NodeWeave is an offline-first visual programming environment under development. H1 provides one temporary graph editor. **Reloading clears the canvas.** Programs, persistence, ports, connections, input values and execution are outside this milestone.

## Editing

- Search the library by name or category. Click an item to add and select it. The editor locates space near the center and fits the view when necessary.
- Drag nodes to move them. Drag the background to pan and scroll to zoom at the pointer. Use the canvas toolbar or View menu for zoom, fit, reset and grid visibility.
- Click to select. Use Ctrl-click on Linux or Command-click on macOS to select multiple nodes. Shift-drag on the background to select a rectangle. Drag the selection to move it together.
- Edit a single node's label, notes and X/Y coordinates in Properties. The label does not change its kind. Use Edit or Properties to duplicate or delete a selection.
- Ctrl or Command with A selects all and with D duplicates. Delete and Backspace remove selected nodes. Text fields keep their native shortcuts. Press **?** for the shortcut list.

## Local setup

Use npm and Node.js 22.12+ (tested with 22.23.2). Install dependencies once with network access. The app uses only local assets and system fonts. It needs a static file server, without an application backend or external service.

| Command | Purpose |
| --- | --- |
| `npm install` | Install dependencies and update the lockfile when needed |
| `npm ci` | Reproduce the locked installation from a clean dependency tree |
| `npm run dev` | Start Vite and open the printed URL manually |
| `npm run check` | Check strict TypeScript and Svelte components |
| `npm run test` | Run Vitest unit and integration suites once |
| `npm run test:e2e` | Run Chromium tests with a temporary Vite server on 127.0.0.1 port 4173 |
| `npm run build` | Build static assets in dist |
| `npm run preview` | Serve the production build locally |

For browser testing, install the matching Chromium binary once with `npm exec -- playwright install chromium`. On Linux, use `npm exec -- playwright install --with-deps chromium` if system dependencies are missing. Stop any server on port 4173 before running the suite.

See [architecture](docs/architecture.md), [engine design](docs/execution-engine.md), [design system](docs/design-system.md), [roadmap](docs/roadmap.md) and [task status](TASKS.md). Contributions follow [AGENTS.md](AGENTS.md). MIT licensed.
