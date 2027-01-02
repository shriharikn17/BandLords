# Phase 1, Task 3 — reviewed catalogue and minimal curator controls

Founder approved Supabase Auth. Branch `codex/phase1-reviewed-catalogue` in `.bandlords-local/task3` starts at `cce82a7096c78b7c10dc526ba0c49031240a2af7`. Use `git log -1` for the current head. [CI PR #3](https://github.com/shriharikn17/BandLords/pull/3) merged with approval and [both jobs passed on main](https://github.com/shriharikn17/BandLords/actions/runs/53278316326). Root main was fast-forwarded. Its prior local handoff is in a named stash.

## Scope and checks

- `curator/`, `app/admin`, `app/submit` and their POST routes implement moderator checks, private reports, drafts, publication, review, corrections, withdrawal and audit. `db/migrations/007_curator.sql` and `api/postgres-catalogue.ts` preserve review history and filter retired links. See [setup](db/README.md) and [reference review](db/references.md).
- Local Node 22.14 passed `npm run typecheck`, `npm test` (35), `npm run test:postgres` (20 on disposable PostgreSQL 17.7), `bash tests/http.sh dev` (41), `npm run build` and `bash tests/http.sh start` (41 HTTP and 2 Chromium at 360 px). Zero skips. Playwright MCP verified report prefilling. DevTools recorded HTTP 200 and no admin console errors or warnings.
- The initial missing routes, modules and migration failed as expected. The first nested PostgreSQL test stalled by scheduling a child on its parent. Using the active child context fixed it. Two disposable clusters were stopped. Independent review identified replay, withdrawn link and direct grant risks. Added failing regressions and verified fixes, including equivalent provider links and backup restore.

## Ponytail review

- Architecture. The planned host supports Supabase Auth without a second identity store or custom password handling. Clerk requires owned DNS. Both free tiers retain operational logs for one day. The [Supabase session check](https://supabase.com/docs/guides/auth/sessions) requires database access. Verified with fixture sessions and simulated provider responses.
- Implementation. Keep the existing Express read contract and one SQL availability view. This preserves untouched legacy links and withdraws reviewed links across all readers. The added schema lookup costs one query per track read. Tests cover old schemas, expiry, replay, concurrent edits, audit rollback and guest parity.
- Maintenance. Use the existing CI jobs and disposable cluster instead of a second test stack. This covers real database transactions and browser regressions. Remote provider configuration and real permissions still require an authorised test project.

## Pending

Three metadata-reviewed artists have six matches. Two event leads await confirmation. No playable references are approved. Verify official versions, embedding rights and any cues before publication. Confirm operator inventory, grants, contact retention and external consumers. No production migration was applied.

Next action is to verify both PR jobs at the pushed head, record the run in the PR and stop for founder approval. Keep Task 4 gated.

# CI closeout


Local Node 22.14 and PostgreSQL 17.7 passed type checking, 31 unit tests, 10 PostgreSQL tests, 40 HTTP tests per mode, the build and one Chromium regression. Missing PostgreSQL tools, URL or Chromium, an occupied port and a configured database each produced a failure.

[PR #3](https://github.com/shriharikn17/BandLords/pull/3) passed [CI on 91f51e7](https://github.com/shriharikn17/BandLords/actions/runs/53275870926) in 51 seconds on Node 22.23.5 and PostgreSQL 16.16. Both jobs passed all 122 tests with zero skips. Independent review found no blockers and prompted an explicit Node 22.13 minimum.

The [reviewed workflow run](https://github.com/shriharikn17/BandLords/actions/runs/53276071436) on `e047904` passed all 122 tests with zero skips in 5m 19s. Ubuntu package downloads dominated the Chromium installation. The reviewer cleared the workflow.


# Task 2 — migration contract

Task 2 is complete. [PR #2](https://github.com/shriharikn17/BandLords/pull/2) merged into main with founder approval on 2027-01-02. Local main and origin/main match at a53c9d87c86e1883d094043426c93d27828cf29c. The feature worktree .worktrees/task2 retains codex/phase1-migration-contract at reviewed head 1f08815726946072a8cfaf8e3f7476ae80c6f677.

Read AGENTS.md, DECISIONS.md and db/README.md before resuming. The original local Phase 1 plan records Task 2 completion and the pending deployment gates. Verify SQL directly.

## Closeout

Migration 006 rejects blank aliases, preserves slug ownership during concurrent writes and prevents cue reassignment. The disposable test suite now checks both outcomes of a competing rename and a lock timeout during migration. It compares the original snapshot only after PostgreSQL releases the migration lock. Public readers and the application stack are unchanged.

The independent reviewers found blank aliases and mutable reviewed cues. Both new assertions failed against bed12c1, then passed after the fixes. The final reviewer flagged the lack of a history-preserving cue correction path. See db/README.md. The PR records the three simplification passes and their tradeoffs.

## Verification

- GitHub reported a mergeable PR, successful Vercel status and no blocking reviews. The fetched merge has parents df3f9d1 and 1f08815. Its tree matches the approved head exactly. Local main was fast-forwarded. The checks below are the closeout results for that tree.
- npm run test:postgres on PostgreSQL 17.7 passed 10 tests, zero skipped. Fresh and legacy replay added zero duplicate rows. The 20 seeded profiles and 18 legacy rows survived, including large IDs, split credits, placements and historical gig data. Old readers and Express responses matched. No candidate became playable automatically.
- Backup restore passed. A blocked foreign key, a forced statement error and a disconnected session each left the legacy schema and rows intact.
- npm test passed 31 tests. BANDLORDS_ROUTE_TEST_URL=http://127.0.0.1:4314 npm run test:integration passed 40 tests with the development demo. The same command on port 4313 passed 40 with next start and the Express fixture. Zero skipped. Servers stopped.
- npm run typecheck, npm run build and git diff --check passed. No UI behavior changed, so browser checks were outside the closeout.

## Prior checkpoint

Task 1 merged via [PR #1](https://github.com/shriharikn17/BandLords/pull/1) on 2027-01-01 at df3f9d1f5b48f634af2acf42421947fbbfe9c4a5. The original feature worktree .worktrees/task1 contains implementation commit 50aff196 and Git policy commit f4f71e5. The Vercel status passed and the merged tree matched the reviewed feature tree. The complete local Task 1 handoff was preserved in a dedicated Git stash before the Task 2 fast-forward.
