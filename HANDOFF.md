# Task 2 — migration contract

[PR #2](https://github.com/shriharikn17/BandLords/pull/2) is at the approval checkpoint. Worktree .worktrees/task2 on codex/phase1-migration-contract, based on df3f9d1. The original proof is bed12c1. Use git log -1 for the closeout commit. The main checkout retains its uncommitted Task 1 handoff. The two untracked Markdown copies in this worktree are outside the PR.

Read AGENTS.md, DECISIONS.md and db/README.md before resuming. The original local Phase 1 plan records the rehearsal in Task 2. Codebase Memory project Bandlords-task2 was refreshed. Verify SQL directly.

## Closeout

Migration 006 rejects blank aliases, preserves slug ownership during concurrent writes and prevents cue reassignment. The disposable test suite now checks both outcomes of a competing rename and a lock timeout during migration. It compares the original snapshot only after PostgreSQL releases the migration lock. Public readers and the application stack are unchanged.

The independent reviewers found blank aliases and mutable reviewed cues. Both new assertions failed against bed12c1, then passed after the fixes. The final reviewer flagged the lack of a history-preserving cue correction path. See db/README.md. The PR records the three simplification passes and their tradeoffs.

## Verification

- npm run test:postgres on PostgreSQL 17.7 passed 10 tests, zero skipped. Fresh and legacy replay added zero duplicate rows. The 20 seeded profiles and 18 legacy rows survived, including large IDs, split credits, placements and historical gig data. Old readers and Express responses matched. No candidate became playable automatically.
- Backup restore passed. A blocked foreign key, a forced statement error and a disconnected session each left the legacy schema and rows intact.
- npm test passed 31 tests. BANDLORDS_ROUTE_TEST_URL=http://127.0.0.1:4314 npm run test:integration passed 40 tests with the development demo. The same command on port 4313 passed 40 with next start and the Express fixture. Zero skipped. Servers stopped.
- npm run typecheck, npm run build and git diff --check passed. No UI behavior changed, so browser checks were outside the closeout.

## Next action

Await approval for PR #2 and separate authorization for Task 3. Operator inventory, mapping sign-off, external API consumers and deployed backup recovery remain unverified. No production SQL, merge or deployment.
