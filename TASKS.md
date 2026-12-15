# Milestone tracker

## H0 — Project initialization

- [x] Initialize Git, npm lockfile, MIT license, directories and documentation.
- [x] Configure Svelte 5, strict TypeScript, Vite, Tailwind, Svelte Flow, Lucide, Vitest and Playwright.
- [x] Build the responsive shell, design tokens, local artwork, panel controls and help.
- [x] Perform a separate diff and browser review, correct findings and rerun checks.

### Review record

The initial compiler version was unsupported by svelte-check. Selected TypeScript 6 and verified the dependency tree and clean install. Review found that hiding Explorer reset category disclosures and keyboard dismissal could lose menu focus. Preserve the mounted explorer and restore focus to the menu trigger. Added Chromium coverage for both and checked that dialog keystrokes do not toggle the output. Reviewed the corrected diff and removed redundant directory markers.

Verified npm install, npm ci, Vite startup through Playwright, two unit tests, four Chromium tests, strict Svelte and TypeScript checks and the production build. Checked idle, disabled and empty states, local requests, console errors, panel behavior, help and responsive layout. No integration suite yet. Browser verification ran on macOS, Linux was not exercised.

## H1 — Interactive graph editor

- [x] Create, select, reposition, configure, duplicate and delete individual nodes and groups.
- [x] Verify stable graph coordinates during pointer zoom, panning and viewport commands.
- [x] Verify serializable TypeScript records for all 17 library entries.
- [x] Verify editing without an execution engine.

### Review record

Reviewed the Git diff, model boundary, actual Chromium workflows, screenshots, keyboard interactions and failure cases. Corrected drag displacement by starting drag tracking at pointer down. Disabled Flow's built-in delete binding with an empty list to avoid duplicate handling and invalid shortcut warnings. Used the platform selection modifier in the Chromium test. Replaced repeated overlapping insertion positions on crowded canvases with free space and automatic fit. Verified full node bounds against the canvas rectangle to avoid fractional browser intersection rounding.

Regression coverage includes text-field shortcuts, empty search, group moves, duplicate isolation, menu actions, grid visibility, pointer-centered zoom, insertion after pan and zoom, and narrow screens. Rechecked the corrected changes. Six unit tests, one integration test and ten Chromium tests passed. Strict checks and production build passed. Chromium ran on macOS. Linux remains untested. The canvas is temporary.

## H2 — Ports and connections

- [x] Connect typed ports interactively by drag or two clicks.
- [x] Reject incompatible directions, types, occupied inputs and cycles with feedback.
- [x] Verify wire endpoints remain attached when nodes move.
- [x] Select and delete wires, and remove associated wires on node deletion.
- [x] Cover connection validation with standalone unit tests.

### Review record

Reviewed the Git diff, renderer callbacks, typed port definitions, validation, deletion, tests and Chromium screenshots. The initial strict Flow mode rejected same-direction gestures before the editor could show an explanation. Routed those attempts through NodeWeave validation and retained the pre-insertion check. Added a pending port outline, Escape cancellation and cleanup when starting another gesture or removing nodes. Added Chromium regression tests for wrong directions and cancellation. Updated H1 placement expectations for taller cards and wider wire spacing.

Rechecked the corrections. Verification covered primitive mismatches, shared Equal and Select constraints, fan-out, duplicate inputs, self-links, indirect cycles, edge selection, node moves and deletion. The editor remains temporary. No execution engine is included. Chromium ran on macOS, with Linux untested.

## H3 — Standalone execution engine

- [x] Execute typed graphs in Node.js without the graphical editor.
- [x] Produce deterministic results and evaluate each node once per run.
- [x] Reject invalid graphs before evaluation and identify responsible nodes, including cycle members.
- [x] Report missing required inputs by node and port.
- [x] Keep the supplied graph unchanged and isolate run results.
- [x] Automate dependency ordering, value propagation and failure checks.

### Review record

The separate diff review identified malformed records that could throw, incorrect attribution of invalid source handles, unsafe formatting of non-Error exceptions and a changed H2 error priority. Seven new cases reproduced these issues. Added validation guards, endpoint-specific diagnostics, safe exception formatting and the original editor priority. Replaced an ES2023 test helper with an ES2022-compatible copy and reverse. Reviewed the corrected diff and reran checks.

Passed 44 unit, 13 integration and 15 Chromium regression tests. Standalone TypeScript compilation, strict Svelte checks and production build passed. Chromium was exercised on macOS, Linux was not tested. All graph components participate. Test-only operations verify the engine without enabling H4 node operations or controls.

## Pending explicit approval

- [ ] H4 — Node operations and execution controls
- [ ] H5 — Multiple visual programs
- [ ] H6 — Persistence, import and export
- [ ] H7 — Full verification and local demonstration programs
