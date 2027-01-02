# Task 2 — migration contract

Branch codex/phase1-migration-contract in .worktrees/task2, based on df3f9d1f5b48f634af2acf42421947fbbfe9c4a5. The local uncommitted Task 1 handoff remains in the main checkout. Read AGENTS.md, DECISIONS.md and db/README.md before resuming. The approved plan is in the original checkout under docs/superpowers/plans/2027-01-01-bandlords-phase-1.md, lines 75–84 and 112–121.

The proposed migration is db/migrations/006_identity_review.sql. It reserves historical and canonical band slugs, requires explicit scene evidence and keeps unverified sources outside playable_recordings. No changes to public readers. The PostgreSQL fixture and rollback checks live in tests/fixtures/legacy-catalogue.sql, tests/postgres.integration.ts and tests/migration-rollback.ts.

## Evidence

- npm run test:postgres passed 9 tests with PostgreSQL 17.7 on a private Unix socket. Fresh, legacy and restored databases were disposable. The original 18 fixture rows, two split credits, four placements, historical gig credit, unlinked opener and bigint identities survived replay. Old reader and Express responses matched. The seeded catalogue retained 20 profiles. No imported source was automatically playable. A separate canonical rename retained the old slug through band_routes.
- A pg_dump backup restored successfully. Forced SQL failure and disconnection rolled back the migration. Repeated backfills preserved candidate counts and explicit reviews. No deployment was accessed.
- npm run typecheck and npm run build passed. npm test passed 31 tests. npm run test:integration passed 40 HTTP cases each with development and production-mode fixture servers. No skipped tests. Servers stopped.
- Codebase Memory indexed the active worktree as Bandlords-task2. Verify SQL and tests directly.

- Independent review identified a possible transfer of evidence to a different URL. The added regression reproduced it, and the migration now prevents updates to review identity fields. The canonical rename and conflict tests also passed. Final review identified whitespace-only evidence, reviewer and version fields. Regression checks now reject tabs and newlines without meaningful text.

## Approval checkpoint

Await review of the mapping and separate approval before Task 3. M0 operator inventory, real backup verification, external API consumers and sanitized deployment evidence are pending. Do not apply migrations to production or deploy. The removed merchandise endpoints remain an unresolved compatibility risk.
