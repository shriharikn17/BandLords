<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# BandLords — Engineering Agent Instructions

## 1. Product identity and source of truth

BandLords is an Indian rock and metal discovery and archival ecosystem.

The latest approved Master PRD v2.0 is the authoritative product specification.

Follow this order of precedence:

1. Explicit founder instructions.
2. Latest approved Master PRD.
3. Approved decisions in DECISIONS.md.
4. Approved implementation plans.
5. Existing implementation and historical documentation.

Do not treat outdated planning documents as current product requirements.

Implement only the currently approved phase and task.

## 2. Session initialization

At the beginning of every development session:

- Read AGENTS.md, DECISIONS.md and HANDOFF.md.
- Identify the currently approved task.
- Check the active Git branch, worktree and working tree status.
- Confirm that the Codebase Memory index represents the relevant implementation.
- Recover relevant context through targeted queries.
- Read the applicable PRD sections and acceptance criteria.
- Verify required MCP and skill availability.

Do not repeatedly scan the entire repository when sufficient indexed context exists.

Do not begin an unapproved task.

## 3. Engineering principles

- Prefer simplicity, maintainability and correctness.
- Reuse existing working implementations.
- Avoid speculative abstractions and premature optimization.
- Do not introduce dependencies without a concrete requirement.
- Keep business rules centralized.
- Maintain strict TypeScript contracts.
- Preserve existing public identities, valid URLs and historical records.
- Never fabricate product data, test results, verification or external evidence.
- Follow the Ponytail skill when evaluating unnecessary complexity.

Retain Next.js, Express, PostgreSQL and pg unless a separate architecture decision is approved.

## 4. MCP usage

### Codebase Memory MCP

Use as the primary repository exploration mechanism.

- Query symbols, dependencies, callers and architecture relationships.
- Prefer targeted graph queries over repository-wide scans.
- Verify indexed findings against relevant source files before editing.
- Refresh or rebuild indexes after significant changes when supported.
- Ensure queries target the active branch or worktree where possible.
- Never assume an index of main reflects uncommitted worktree changes.
- Avoid maintaining redundant manual codebase maps.

### Context7 MCP

Use for framework and library documentation when implementation details are uncertain.

Prefer documentation matching installed dependency versions.

For Next.js, also follow the installed documentation requirements defined in the automatically generated instructions above.

### Playwright MCP

Use for browser-based functional verification:

- Critical user journeys.
- Navigation and redirects.
- Responsive layouts.
- Keyboard interaction.
- Forms and authentication.
- Browser storage and persistence.
- Regression testing.

Where practical, convert repeatable browser checks into automated tests.

### Chrome DevTools MCP

Use for:

- Console errors.
- Network failures.
- Rendering issues.
- Performance investigations.
- Browser debugging.

Do not duplicate Playwright investigations unnecessarily.

### Additional MCPs

Use other MCPs only when available and relevant.

Never fabricate tool calls or successful results.

## 5. Skill selection

Discover installed skills and read the relevant instructions before use. Select skills by task, not by name alone.

For substantial tasks, use Ponytail in three passes. Review architecture and compatibility, simplify the implementation, then check maintenance and documentation. Record the problem, proposed change, benefit, risk and verification for each proposal. Retain safeguards unless the replacement preserves their guarantees.

- Brainstorming: ambiguous requirements and architectural exploration.
- GrillMe: challenging important product decisions.
- Writing Plans: multi-step implementation planning.
- Dispatching Parallel Agents: independent concurrent tasks.
- Subagent-Driven Development: coordinated implementation.
- Test-Driven Development: new behavior and regression fixes.
- Systematic Debugging: failures and unexpected behavior.
- Ponytail: simplification and removal of unnecessary complexity.
- Impeccable: approved visual design and interface work.
- Code Review: independent implementation review.
- Verification Before Completion: final evidence-based validation.
- Git Worktrees: isolated development where appropriate.

Do not invoke every skill for every task.

## 6. Subagent orchestration

The primary agent acts as the orchestrator and owns integration.

Use parallel subagents when tasks are genuinely independent.

For each subagent, define:

- Objective.
- Relevant requirements.
- Allowed files or ownership boundaries.
- Dependencies.
- Expected deliverable.
- Acceptance criteria.

Use read-only agents for independent audits.

Use isolated worktrees or non-overlapping file ownership for concurrent modifications.

Do not allow multiple agents to independently edit shared files.

Establish failing tests before implementing new behavior when following TDD.

Wait for prerequisite tasks before dispatching dependent work.

Give agents only the context they need. Require concise findings, file references and actual verification results.

Close completed subagents and avoid retaining unnecessary transcripts.

Use independent review for significant implementation changes.

Do not spawn subagents for trivial tasks.

## 7. Context and token management

### Token efficiency

- Keep user-facing output extremely concise. Skip routine narration, reproduced diffs and repeated requirements. Ask questions only when genuinely blocked.
- Limit final reports to about 100 words unless critical findings need more detail. Report only completion status, significant changes, test results, blockers, commit hash and PR URL.
- Use relevant skills, especially Ponytail, and MCPs whenever beneficial. Prefer targeted Codebase Memory queries over repeated repository scans.
- Keep subagent instructions and reports concise. Update relevant documentation continuously as work progresses.
- Never trade correctness, security or verification for token savings.

### Project context

Use native Codex context compaction for conversation context.

The preferred automatic compaction threshold is approximately 100,000 tokens, when supported by the active configuration.

Do not rely on observing an exact token count.

Maintain only the necessary persistent project memory:

- AGENTS.md: stable engineering instructions.
- DECISIONS.md: approved architectural and product decisions.
- HANDOFF.md: current implementation state and continuation checkpoint.

Keep decisions in DECISIONS.md, operational guidance in the relevant README and progress in HANDOFF.md. Preserve the history of approved plans and avoid duplicating explanations.

Update HANDOFF.md before anticipated compaction and before ending a session.

Include:

- Current approved objective.
- Active branch, worktree and commit.
- Completed and pending work.
- Relevant changed files.
- Verification commands and actual results.
- Unresolved blockers.
- Exact next action.

After compaction or session restart, recover from these documents and targeted Codebase Memory queries.

Do not store entire source files, tool transcripts or redundant architecture summaries in memory documents.

Avoid duplicate exploration across subagents.

## 8. Git workflow

- Inspect existing changes before modifying files.
- Preserve unrelated user changes.
- Use isolated branches or worktrees for significant implementation.
- Keep changes scoped to the approved task.
- Review the complete diff before completion.
- Commit verified implementation milestones locally in logical commits.
- Push approved feature branches to GitHub.
- Create a pull request for each completed implementation task.
- Include test evidence and known limitations in every pull request.
- Never push directly to main.
- Obtain explicit approval before merging.
- Never force-push or discard user changes without authorization.
- Never commit secrets, credentials, private configuration or private product documents.

## 9. Database and security

- Preserve existing database identities and historical records.
- Prefer additive, backward-compatible migrations.
- Rehearse migrations against disposable databases.
- Verify migration replay, integrity and restoration.
- Never apply production migrations without explicit approval.
- Never expose private user data through public APIs.
- Enforce authorization on the server for every protected operation.
- Use parameterized SQL.
- Treat external URLs, user input and imported data as untrusted.
- Do not expose secrets in logs, documentation or agent reports.

## 10. Verification requirements

For every PR to main, inspect the actual [CI workflow](.github/workflows/ci.yml) on the latest PR head. Require both jobs to pass before requesting approval. Investigate missing, failed, cancelled or skipped checks and verify the rerun. Record the run link and results in the PR and handoff. Check the push run after an approved merge.

Keep CI fixture-only and fail on missing prerequisites. Follow the [local verification commands](README.md#verification) for reproduction.

For significant implementation tasks, run the relevant combination of:

- Type checking.
- Unit tests.
- Integration tests.
- Production build.
- Production HTTP smoke tests.
- Playwright browser tests.
- Chrome DevTools inspections.
- Independent code review.
- Git diff whitespace checks.

Report passed, failed, skipped and unexecuted checks separately.

Do not present fixture validation as live production verification.

Do not claim complete verification when required tests were skipped.

Verify affected mobile journeys at 360 px and keyboard navigation where applicable.

## 11. Design requirements

Do not perform an unsolicited visual redesign during functional implementation.

Preserve the approved design direction until a dedicated design task is authorized.

When visual design is approved, use Impeccable and verify the actual rendered interface.

Avoid generic AI-generated aesthetics, unnecessary decoration and inconsistent design patterns.

## 12. Completion protocol

Before completing an approved task:

1. Verify all acceptance criteria.
2. Review the implementation diff.
3. Run required validation.
4. Resolve blocking review findings.
5. Obtain independent review and run regression tests before requesting PR approval.
6. Update affected documentation and record the verification evidence.
7. Report results and blockers under the token-efficiency policy in section 7.

Stop at the approval checkpoint.

Do not automatically proceed into another task or phase.
