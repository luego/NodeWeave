# NodeWeave MVP acceptance review

All 47 milestone criteria passed. **Linux Chromium verification passed** on Ubuntu 24.04 in [GitHub Actions run 1](https://github.com/luego/NodeWeave/actions/runs/49680705694) at commit `a3cfc62`. The same suites passed locally on macOS.

## Verification environment

The [Linux workflow](../.github/workflows/linux-chromium.yml) used Node.js 22.23.5 and npm 10.9.9. It ran `npm ci` and installed Playwright Chromium with its system dependencies. All five demos ran with the browser offline after the app loaded.

On macOS with Node.js 22.23.2 and npm 12.2.3, both `npm install --offline --no-audit --no-fund` and `npm ci --offline --no-audit --no-fund` succeeded from the local cache. npm skipped two optional macOS fsevents install scripts. The tracked lockfile was unchanged. No new dependencies were required.

| Check | Result on both platforms |
| --- | --- |
| npm run test | 110 unit and 21 integration tests passed |
| npm run check | 0 errors and 0 warnings |
| npm run build | Production assets generated |
| npm run test:e2e | 42 passed against Vite development server |
| NODEWEAVE_PREVIEW=1 npm run test:e2e | Same 42 passed against Vite preview |

The browser runs cover 42 distinct tests. The two runs verify the same behaviors in different builds. The [test suites](../tests) use generated local data. The browser checks include console errors, offscreen export pixels, reload recovery, offline execution after loading and viewports from 320 to 1440 pixels wide.

## H0 — Project initialization

| Criterion | Status | Evidence |
| --- | --- | --- |
| npm install | Passed | Offline installation and clean installation |
| Development server | Passed | Playwright starts npm run dev and loads the editor |
| Production build | Passed | Build and preview suite |
| Test runner | Passed | Vitest and Playwright |
| Console-clean startup | Passed | shell.spec.ts checks requests, page errors and console errors |
| Visual identity | Passed | Reviewed desktop and compact screenshots, CSS tokens, Lucide controls and error indicators |
| Committed lockfile | Passed | Git tracks package-lock.json |
| Implementation review | Passed | [Review findings and corrections](../TASKS.md) |

## H1 — Interactive graph editor

| Criterion | Status | Evidence |
| --- | --- | --- |
| Create and manipulate multiple nodes | Passed | editor.spec.ts covers search, configuration, drag, selection, duplication and removal |
| Stable positions during zoom | Passed | Pointer-centered zoom, pan, fit and reset checks |
| Serializable TypeScript data | Passed | editor.test.ts round-trips all node kinds without renderer fields |
| Editing independent of execution | Passed | Editor workflows run before execution and after errors |

## H2 — Ports and connections

| Criterion | Status | Evidence |
| --- | --- | --- |
| Interactive wiring | Passed | Drag and click, including output fan-out |
| Reject invalid connections | Passed | Wrong directions, mismatched types, occupied inputs and cycles |
| Attached wires during movement | Passed | Endpoint coordinates checked against both handles |
| Remove incident wires on deletion | Passed | Browser and integration checks preserve unrelated edges |
| Unit coverage | Passed | connections.test.ts covers primitives and shared type constraints |

## H3 — Basic execution engine

| Criterion | Status | Evidence |
| --- | --- | --- |
| Standalone engine | Passed | Node.js execution tests without Svelte or a DOM |
| Determinism | Passed | Repeated diamond graph runs compare results and call order |
| Understandable invalid graph errors | Passed | Malformed records, invalid ports, cycles and type conflicts |
| Missing input diagnostics | Passed | Planner identifies node and port, browser locates the node |
| Graph unchanged by execution | Passed | Snapshot comparisons and isolation from operation writes |
| Order and propagation tests | Passed | plan.test.ts and execute.test.ts check each dependency and one call per node |

## H4 — Initial node library

| Criterion | Status | Evidence |
| --- | --- | --- |
| Arithmetic | Passed | Split the bill returns 20, then 40 with two people |
| Boolean expressions | Passed | Guest list changes from true to false when the room fills |
| String transformations | Passed | Greeting builder returns "Hello, Ada!" and 11 |
| Conditional selection | Passed | What to wear returns Jacket at 18 °C and T-shirt at 20 °C |
| Division by zero | Passed | Runtime error, node location, reset and recovery |
| Operation tests | Passed | operations.test.ts checks the 17-kind catalog and operation cases |

## H5 — Multiple visual programs

| Criterion | Status | Evidence |
| --- | --- | --- |
| Manage programs | Passed | Create, open, rename, duplicate, close, reopen and confirm deletion |
| Switch without loss | Passed | User-created and imported programs retain edits after switching and reload |
| Independent nodes and wires | Passed | Connected copies run with different values |
| Independent viewport | Passed | Pan, zoom and compact fitted view survive reload |
| Independent session history | Passed | Undo and redo across tab closure, new history after reload |
| Edit isolation | Passed | Copy edits preserve original values and document identity |
| Clear and delete isolation | Passed | Confirmation, cancellation, undo and stale-window protection |

## H6 — Persistence, import and export

| Criterion | Status | Evidence |
| --- | --- | --- |
| JSON round trip | Passed | Compare graph, configuration, timestamps and viewport with independent program identity |
| Imported execution | Passed | Reopened numeric graph returns −23.75, all demos also round-trip |
| Invalid documents | Passed | Malformed JSON, schema errors, bad connections and protected recovery |
| Export preserves state | Passed | Compare JSON before and after download, retain selection and results |
| Complete images without editor UI | Passed | Decode SVG and PNG, check both offscreen cards and wire, inspect SVG contents |

## H7 — Testing and demonstration

| Criterion | Status | Evidence |
| --- | --- | --- |
| All tests pass | Passed | 173 distinct tests |
| TypeScript and Svelte checks | Passed | Zero diagnostics |
| Production build | Passed | Build and full browser suite against preview |
| Five working demos | Passed | Four examples above and Supply budget returning 76, then 80 after editing. All 20 nodes contribute |
| Multiple programs through export | Passed | workspace.spec.ts creates, runs, saves, reopens, exports, reimports and deletes programs |
| Functional application | Passed | Real UI interactions, IndexedDB persistence, generated files and execution results in Chromium |

## Additional requirements and limits

The repository uses the requested npm stack, MIT license, English UI and local assets. The engine has no Svelte or Svelte Flow imports. NodeWeave owns connection rules, planning and execution. Programs contain data only. Operations come from a fixed registry. No external APIs, remote fonts, backend, arbitrary code evaluation, cloud accounts, GPU setup or containers are required. The [roadmap](roadmap.md) documents deferred functionality.

The local static server must be reachable to open or reload the page. Workspace changes from different windows are not merged. History is session-only. When a window detects a newer save, export its unsaved programs before reloading. The zoom range is 5% to 200%, so unusually dispersed layouts can still require panning. Use SVG for very large graphs.
