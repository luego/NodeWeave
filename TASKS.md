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

## Pending explicit approval

- [ ] H2 — Ports and connections
- [ ] H3 — Standalone execution engine
- [ ] H4 — Node operations and execution controls
- [ ] H5 — Multiple visual programs
- [ ] H6 — Persistence, import and export
- [ ] H7 — Full verification and local demonstration programs
