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

## H4 — Initial node library and execution controls

- [x] Build and run mathematical expressions with configured inputs.
- [x] Evaluate Boolean expressions and comparisons.
- [x] Concatenate strings and measure their length.
- [x] Select compatible values using a Boolean condition.
- [x] Report division by zero with the responsible node and allow recovery.
- [x] Cover all 17 operations with unit tests.
- [x] Verify Run, Reset, timing, output values, validation and runtime diagnostics.

### Review record

Reviewed the Git diff, operations, configuration, separation of run state, input editing, error handling and Chromium screenshots. Sequential typing revealed that the controlled number field discarded a leading minus sign. Kept the native editing buffer while validating the numeric value. Prevented elevated wires from covering input values and reserved space for the toolbar when fitting results. Corrected the Boolean test to use the accessible combobox and reused the geometric wire selection helper for horizontal wires.

Regression coverage includes signed decimals, empty text, false, zero, multiple outputs, errors and recovery, locating a failing node, preserving results during layout changes, clearing stale results after edits, narrow screens and reset without graph changes. Rechecked the corrected diff. Passed 78 unit tests, 15 integration tests, 22 Chromium tests, strict checks and the production build. Chromium ran on macOS. Linux was not tested. The single canvas is temporary.

## H5 — Multiple visual programs

- [x] Create, open, rename, duplicate, delete and switch programs from the File menu, manager and tabs.
- [x] Preserve changes when switching, closing and reopening tabs and reloading the workspace.
- [x] Keep configured nodes and connections independent, including in duplicates.
- [x] Restore pan and zoom per program.
- [x] Keep undo and redo per program during the session.
- [x] Edit a copy without modifying the original.
- [x] Confirm clearing and deletion, undo clearing and preserve other programs.

### Review record

Reviewed staged and new files, editor bindings, model boundaries, storage transactions, history, tests and Chromium screenshots. Fixed capitalization-only renames and corrected Open Program focus. An 80-character tab name pushed the toolbar off a narrow screen. Constrained overflow to the tab strip and tested keyboard switching at 390px. Guarded startup read failures and closed unused database connections. Verified that a failed read cannot replace saved work and that the next edit retries a failed write. Rechecked the corrected diff.

Passed 81 unit tests, 15 integration tests, 30 Chromium tests, strict checks with zero diagnostics and the production build. Browser checks ran on macOS. Linux remains unverified. Autosave covers one workspace per origin with a single editing window. History and results are session-only.

## H6 — Persistence, import and export

- [x] Verify local autosave and recovery from IndexedDB without runtime results.
- [x] Round-trip versioned JSON with supported graph properties and independent identity.
- [x] Execute an imported program after reload.
- [x] Explain invalid documents without changing existing programs.
- [x] Preserve document state, selection, viewport and results during export.
- [x] Download named SVG and PNG images of the complete graph without editor UI.

### Review record

Reviewed the staged diff, planner and editor boundaries, document validation, download cleanup, error handling, generated PNG and Chromium screenshots. Corrected same-row return wires that could hide behind cards and name truncation that could split emoji. Added a specific recovery message for invalid saved workspaces and confirmed that temporary edits leave the original record intact. Reviewed the corrected diff and repeated affected checks.

Verified 104 unit tests, 16 integration tests, 35 Chromium tests, zero strict check diagnostics and a successful production build. Chromium decoded both downloads and checked pixels on offscreen cards and their wire. Tested malformed JSON, unsupported schemas, empty workspaces, blank drafts, independent imports and execution after reload. Browser checks ran on macOS. Linux remains unverified. Concurrent editing windows still share one local record.

## H7 — Testing and demonstration

- [x] Verify the full unit, integration and Playwright suites.
- [x] Pass strict TypeScript and Svelte checks.
- [x] Build and exercise the production application.
- [x] Verify five local demos and edited variants, including a connected 20-node graph.
- [x] Create, configure, connect, execute, clear, undo, reopen, export, import and delete programs.
- [x] Verify the working application through its real UI and document behavior and limitations.

### Review record

Inspected the staged diff, existing test coverage, graph and workspace code, browser console and desktop and narrow screenshots. Existing suites cover model edits, definitions, port compatibility, validation, ordering, cycles, propagation, error paths, all operations, independent documents, recovery and file exchange. Added tests for fresh demo identities, layout, dependency coverage, offline execution after loading, changed inputs, JSON round trips and a continuous two-program workflow.

The original budget layout fit at only 21% on a 1280 × 720 screen. Staggering the price and quantity columns raised the fitted zoom to 33% and kept all 20 nodes above the controls. Removed the builder's reliance on the last inserted node. Reviewed the corrected diff and verified the rendered layout. The welcome screen offers Open Demo. Keyboard shortcuts remain available through Help and the question mark key.

Verified outputs of 20, true, "Hello, Ada!" with length 11, "Jacket" and 76. Passed 110 unit tests, 21 integration tests and 38 Chromium tests. The same browser suite passed against both development and production servers. Strict checks reported zero diagnostics and the production build succeeded. Chromium ran on macOS. Linux was not exercised. The local server is required on reload, and simultaneous editing windows can overwrite one another.

## Final MVP review

Rechecked the original requirements and all 47 milestone acceptance criteria. The [acceptance matrix](docs/mvp-review.md) records evidence and platform limitations. The review supersedes previous notes about concurrent writes.

- Reproduced a stale window reporting a successful save after a newer window deleted a program. Added an atomic IndexedDB revision check. Verified that stale edits remain exportable, deleted programs stay deleted and newer inputs survive reload.
- Reproduced clipping in the 20-node graph at 320 × 568. Shared the 5% to 200% zoom limits across Fit View, controls and document validation. The graph fits at 16% and stays visible after reload.
- A pending JSON read could change the active program during a confirmation. Made reads modal and cancelable. Tested a delayed result arriving during deletion.
- Duplicating a long name could split an emoji. Reused the Unicode-safe suffix logic from import and tested the suggested name.

Reviewed the implementation diff and surrounding code, corrected the import cancellation path to release controls immediately, inspected the revised diff and ran the full suites again. No dependency changes. Offline npm installation and clean installation, 110 unit tests, 21 integration tests, 42 Chromium tests on each server, strict checks and the production build passed. Linux Chromium remains unverified on the macOS host.

## Linux Chromium verification

Reviewed the workflow against the npm scripts, lockfile, Playwright configuration and acceptance matrix. Both browser modes bind port 4173, so they run sequentially with separate managed servers. The job uses read-only repository access, discards checkout credentials and installs Chromium with its Linux dependencies. CI rejects focused tests and uses two workers. No test assertions or runtime dependencies changed.

Parsed the workflow and checked both browser commands and the preview environment. The local macOS run passed a clean offline install, strict checks, 110 unit tests, 21 integration tests, the production build and 42 Chromium tests per server with CI settings. Hosted results are tracked in the [acceptance review](docs/mvp-review.md).

[GitHub Actions run 1](https://github.com/luego/NodeWeave/actions/runs/49680705694) passed on Ubuntu 24.04 at `a3cfc62`. Reviewed the job steps and logs and confirmed zero diagnostics, 131 passing Vitest tests, a successful build and 42 passing Chromium tests on each server. This resolves the outstanding Linux verification gap. No application fixes were needed.
