# Task 1 — public routes and engineering closeout

Branch codex/phase1-public-routes in .worktrees/task1, based on 8a5900c. The Task 1 commit is the commit containing this checkpoint. Use git log -1 for its hash. Read AGENTS.md and DECISIONS.md before resuming. The approved plan is in the original checkout under docs/superpowers/plans/2027-01-01-bandlords-phase-1.md, lines 97–111.

Explore replaces Discover and Archives with 307 redirects and query forwarding. Public pages exclude preview profiles and actions. Deferred pages and handlers live in private folders. Express no longer serves merchandise. Library and collections retain merchandise titles without links. Saved gigs still refresh. NUL slugs are rejected before catalogue requests.

Closeout added the supplied engineering instructions after both Next blocks, updated README.md against Master PRD v2.0, added app/favicon.ico using the existing crown and separated HTTP tests from npm test. tests/legacy-library.browser.js verifies hydration in a fresh Playwright context.

## Verification

- Baseline production failed 19 of 40 route checks. The favicon regression reproduced 404 before the fix. Missing BANDLORDS_ROUTE_TEST_URL correctly failed the integration command.
- npm run typecheck, npm run build and diff whitespace checks passed. npm test passed 31 tests. npm run test:integration passed 40 tests each with Next dev and next start, zero skipped. Development used api/server.ts --demo and production used createApp(demoCatalogue, false). No live PostgreSQL access or migrations. Servers stopped.
- Playwright passed hydrated Library and collection checks in both modes. Injected merchandise link and missing gig summary controls failed as expected. Production redirects, keyboard search and band save passed. Ten routes fit 360 px. Chrome DevTools showed favicon HTTP 200 and no console errors on Explore.
- Codebase Memory indexed the active worktree as Bandlords-task1 with index_worktree enabled. Fast mode excludes test files. Check those directly. Context7 and the installed Next 16.5.1 guides confirmed redirects and private folders.

- Independent review of the staged Task 1 diff found no blocking issues. Corrected the README description of gig listings and added the standalone demo API command.

## Next action

Await approval for Task 2. External consumers of the removed merchandise API remain unknown. Confirm compatibility before deployment. If Task 2 is approved, obtain a read-only schema and migration inventory and prove the migration contract on disposable fixtures. No merge or push.
