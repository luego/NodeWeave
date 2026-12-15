# NodeWeave development rules

Work on the explicitly requested milestone only. Stop after reporting it and await instructions. Before each milestone, feature, fix or significant change, inspect the implementation, requirements and acceptance criteria. Identify affected components and possible regressions. Implement the smallest complete change and add or update relevant tests.

Use npm exclusively. Commit package-lock.json. Keep source, comments, interface and documentation in English. Use strict TypeScript, Svelte 5, Vite, Tailwind, Lucide and local assets. Target offline Chromium on Linux. Avoid remote services, external fonts, CDNs, authentication, AI, commercial assets, GPU or Docker requirements. Generate fixtures locally. Never evaluate arbitrary JavaScript. Restrict Svelte Flow to rendering and graphical interactions. Keep NodeWeave graph rules, definitions and runtime independent of the UI and third-party execution engines. Keep runtime data separate from serializable documents. Use IndexedDB for future storage.

## Mandatory implementation review

After every implementation, switch to a separate reviewer pass before declaring completion. Read the actual Git diff, including staged and new files, and relevant surrounding source. Passing tests or compilation alone is insufficient.

- Check every requested behavior and criterion, real workflows, edge cases, error reporting, omissions and regressions.
- Review correctness, strict types, naming, separation of responsibilities, maintainability, complexity, duplication, dead code, unused imports and dependencies, resource cleanup, leaks and performance.
- Check architectural boundaries, graph and runtime separation, scope and dependency necessity.
- For UI changes open the app in a browser. Exercise controls, menus and workflows, inspect console errors, relevant empty, loading, error and disabled states, contrast, consistency, overflow and usability. Use Playwright where appropriate.
- Review tests for requirement coverage, meaningful failure cases, determinism and observable behavior. Never weaken or remove tests to hide regressions or ignore critical failures.
- Record findings in TASKS.md. Fix defects, add regression coverage, inspect the corrected diff again and repeat affected checks until criteria pass or a genuine blocker remains.

Run relevant tests, npm run check, npm run build and applicable browser verification. Verify every acceptance criterion. Update TASKS.md and relevant docs. Commit only verified changes. Never mark work complete with missing requirements, unresolved blockers or missing verification.

Report implementation, main files and decisions, review findings and fixes, outstanding risks and unverified work, unit, integration, end-to-end, type, build and browser results, and the commit hash if created. Mark each criterion Passed, Failed, Not verified or Blocked. Use Completed only after all requirements and checks pass. Otherwise use Partially verified, Blocked or Incomplete.
