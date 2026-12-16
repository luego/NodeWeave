# NodeWeave

NodeWeave is an offline-first visual programming environment. Build and run multiple independent programs with 17 built-in nodes.

## Try a demo

Run `npm ci` and `npm run dev` from the repository root. Open the local URL printed by Vite in Chromium. Choose **Open Demo** on the welcome screen or **File → Open Demo** from any program. Pick an example and press **Run**. Each example opens as a new editable program and saves locally. Opening it again gives you a fresh copy.

| Demo | What it computes | Initial output | Change an input and run again |
| --- | --- | --- | --- |
| Split the bill | (12 × 8 − 16) ÷ 4 | 20 | Set People to 2 for 40 |
| Guest list | (Member OR Invited) AND NOT Room full | true | Set Room full to true for false |
| Greeting builder | Join the greeting and recipient, then measure the result | "Hello, Ada!" and 11 | Set Recipient to 🌍 for "Hello, 🌍" and 8 |
| What to wear | Choose a jacket below 20 °C | "Jacket" | Set Temperature to 20 for "T-shirt" |
| Supply budget | Multiply five prices by quantities and add the costs across 20 nodes | 76 | Set Pens quantity to 8 for 80 |

Click an input card and edit **Value** in Properties. Zoom in to inspect individual stages of the budget. To try error recovery, set People to 0 in Split the bill and run it. Click the error in Output to locate the Divide node, then restore a nonzero divisor and run again.

## Execution and limitations

Run validates the whole graph and evaluates each node once in dependency order. A missing input, cycle or incompatible wire prevents execution. Select evaluates both upstream branches, so an error on either branch stops the run. String length counts Unicode code points. Editing a value or wire clears stale results. See [execution behavior](docs/execution-engine.md).

The MVP supports synchronous, acyclic programs with numbers, strings and Booleans. Loops, custom node code and live execution are outside the MVP. All examples and assets are local. Keep the local server running to open or reload the page. IndexedDB is scoped to the browser profile and origin, so changing the hostname or port opens a different workspace.

## Manage programs

- Start in **Untitled**. Use **File** to create, open, rename, duplicate or delete programs. Choose a distinct name of up to 80 characters. A duplicate starts with a copy of the graph and viewport and its own empty history.
- Switch by clicking a tab or pressing the left and right arrow keys on a focused tab. Close a tab with its × and reopen it from **Programs** in Explorer. Closing keeps the program and its history.
- **Edit → Clear Canvas** asks before removing the active graph. Undo with Ctrl/⌘+Z and redo with Ctrl/⌘+Shift+Z. Each program keeps up to 100 graph edits during the session. **Delete Program** asks for confirmation and permanently removes that program.
- Wait for **Saved locally** before reloading. This browser restores programs, open tabs, the active tab and each view on the same origin. Reloading clears history and execution results. Clearing site data removes local programs.
- Use one browser window for editing. If another window saves first, autosave stops in the older window. Export each program you changed there as JSON before reloading. Import those files to recover your edits as independent copies. Concurrent changes are never merged automatically.
- If local storage is unavailable, editing remains temporary. A failed write is retried with the next change.

## Import and export

Use **File → Export JSON** to download the active program, including unfinished work. **Import JSON** opens a new independent tab with its own ID. If the name is taken, NodeWeave adds a number such as `(2)`. Cancel a pending read with Escape or Cancel. An invalid file leaves the workspace unchanged. You can also import from the welcome screen when all tabs are closed.

**Export SVG** and **Export PNG** include all nodes and wires, even outside the visible canvas. Both omit editor controls, selection and execution results. Choose SVG for scalable output. PNG normally renders at twice the graph resolution and scales down for very large layouts. Image export requires at least one node.

Only JSON can be reopened for editing. Keep a downloaded copy before clearing site data. If a saved workspace fails validation, NodeWeave leaves the stored data intact and opens a temporary workspace. Export any temporary work before reloading.

## Run a calculation

1. Add two Number nodes. Select each and set **Value** in Properties to 12.5 and −2 respectively.
2. Add Multiply. Connect the two Number outputs to A and B, then connect Multiply to Display Result.
3. Click **Run**. The display and Output panel show −25. Click a result or error label to locate the corresponding node.
4. Change an input and run again. **Reset Execution** clears results, errors and duration and keeps your graph intact.

Run checks all nodes, including disconnected branches. Output lists every Display Result. When there are none, it shows the values of nodes with no outgoing wires. Strings appear quoted so empty text and whitespace are visible. See the [operation reference](docs/execution-engine.md#built-in-operations) for details.

## Editing

- Search the library by name or category. Click an item to add and select it. The editor locates space near the center and fits the view when necessary.
- Drag nodes to move them. Drag the background to pan and scroll to zoom at the pointer. Use the canvas toolbar or View menu for zoom, fit, reset and grid visibility.
- Click to select. Use Ctrl-click on Linux or Command-click on macOS to select multiple nodes. Shift-drag on the background to select a rectangle. Drag the selection to move it together.
- Edit a single node's label, notes and X/Y coordinates in Properties. The label does not change its kind. Use Edit or Properties to duplicate or delete a selection.
- Ctrl or Command with A selects all and with D duplicates. Delete and Backspace remove selected nodes. Text fields keep their native shortcuts. Press **?** for the shortcut list.

## Connections

Drag a filled output on the right to a hollow input on the left, or click the ports in sequence. Escape cancels a pending click. Each input accepts one wire. An output can feed multiple inputs. Select a wire and use Delete, Backspace, Properties or Edit to remove it. Deleting nodes removes their attached wires. Duplicate copies node configurations only.

Number, String and Boolean must match without conversion. **Any** marks a port awaiting one of those types. Equal compares matching types. Select requires a Boolean condition and matching choices and result. Display Result accepts any one type. Removing a wire releases constraints that no other wire imposes. The editor explains rejected connections, including cycles, without changing the graph.

## Standalone execution

Run `npm run test -- tests/integration/library.test.ts` to execute local graph fixtures without a browser. The [engine API](docs/execution-engine.md) accepts graph data and trusted synchronous operations. It validates the entire graph first and returns per-node results in dependency order or a structured error. Use the [built-in operation table](src/engine/nodes/operations.ts) for the same behavior as the editor.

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
| `NODEWEAVE_PREVIEW=1 npm run test:e2e` | Run the Chromium suite against the latest production build after running `npm run build` |

For browser testing, install the matching Chromium binary once with `npm exec -- playwright install chromium`. On Linux, use `npm exec -- playwright install --with-deps chromium` if system dependencies are missing. Stop any server on port 4173 before running the suite.

The [Linux Chromium workflow](.github/workflows/linux-chromium.yml) runs on pushes and pull requests. It uses Ubuntu 24.04 and Node.js 22, installs locked dependencies and Chromium, checks types, runs Vitest, builds the app and runs Playwright against both servers in sequence. CI limits Playwright to two workers and rejects focused tests. Once the workflow is on the default branch, you can also run it manually from the Actions tab.

See the [MVP acceptance review](docs/mvp-review.md), [architecture](docs/architecture.md), [engine design](docs/execution-engine.md), [design system](docs/design-system.md), [roadmap](docs/roadmap.md) and [task status](TASKS.md). Contributions follow [AGENTS.md](AGENTS.md). MIT licensed.
