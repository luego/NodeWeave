# NodeWeave

An offline-first visual programming environment under development. H0 provides the Svelte application shell. Open **Workspace guide** for a tour, expand library categories to browse planned nodes, or use **View** to arrange panels. Press **?** for shortcuts. File, Edit, search, creation and execution are disabled. There is no graph editing, storage or runtime yet.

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
