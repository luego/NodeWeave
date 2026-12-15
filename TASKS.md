# Milestone tracker

## H0 — Project initialization

- [x] Initialize Git, npm lockfile, MIT license, directories and documentation.
- [x] Configure Svelte 5, strict TypeScript, Vite, Tailwind, Svelte Flow, Lucide, Vitest and Playwright.
- [x] Build the responsive shell, design tokens, local artwork, panel controls and help.
- [x] Perform a separate diff and browser review, correct findings and rerun checks.

### Review record

The initial compiler version was unsupported by svelte-check. Selected TypeScript 6 and verified the dependency tree and clean install. Review found that hiding Explorer reset category disclosures and keyboard dismissal could lose menu focus. Preserve the mounted explorer and restore focus to the menu trigger. Added Chromium coverage for both and checked that dialog keystrokes do not toggle the output. Reviewed the corrected diff and removed redundant directory markers.

Verified npm install, npm ci, Vite startup through Playwright, two unit tests, four Chromium tests, strict Svelte and TypeScript checks and the production build. Checked idle, disabled and empty states, local requests, console errors, panel behavior, help and responsive layout. No integration suite yet. Browser verification ran on macOS, Linux was not exercised.

## Pending explicit approval

- [ ] H1 — Interactive graph editor
- [ ] H2 — Ports and connections
- [ ] H3 — Standalone execution engine
- [ ] H4 — Node operations and execution controls
- [ ] H5 — Multiple visual programs
- [ ] H6 — Persistence, import and export
- [ ] H7 — Full verification and local demonstration programs
