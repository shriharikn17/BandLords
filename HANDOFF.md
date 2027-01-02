# Continuous integration before Task 3

Branch `codex/continuous-integration` in `.worktrees/ci` starts at merged main `a53c9d8`. Use `git log -1` for the current commit. The [workflow](.github/workflows/ci.yml) runs the existing test scripts with [demo servers](tests/http.sh) and the [Library regression](tests/browser.integration.js). See [verification](README.md#verification) for local commands.

Local Node 22.14 and PostgreSQL 17.7 passed type checking, 31 unit tests, 10 PostgreSQL tests, 40 HTTP tests per mode, the build and one Chromium regression. Missing PostgreSQL tools, URL or Chromium, an occupied port and a configured database each produced a failure.

[PR #3](https://github.com/shriharikn17/BandLords/pull/3) passed [CI on 91f51e7](https://github.com/shriharikn17/BandLords/actions/runs/53275870926) in 51 seconds on Node 22.23.5 and PostgreSQL 16.16. Both jobs passed all 122 tests with zero skips. Independent review found no blockers and prompted an explicit Node 22.13 minimum.

The [reviewed workflow run](https://github.com/shriharikn17/BandLords/actions/runs/53276071436) on `e047904` passed all 122 tests with zero skips in 5m 19s. Ubuntu package downloads dominated the Chromium installation. The reviewer cleared the workflow.

Branch protection is configured. The latest commit adds the permanent token policy in AGENTS.md §7. Check the [PR results](https://github.com/shriharikn17/BandLords/pull/3/checks) against the head and await merge approval. After an approved merge, verify the main push run. Task 3 awaits separate authorization.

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

## Next action

Stop pending separate authorization for Task 3. Migration 006 remains unapplied to production. No deployment was initiated. Operator inventory, mapping sign-off, external API consumers and deployed backup recovery remain unverified. Follow the full preflight and recovery requirements in db/README.md before any separately authorized production work.
