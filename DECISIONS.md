# BandLords v2

## Phase 1, Task 1

Approved scope is the public route contract. Keep Next.js, Express, PostgreSQL and pg. Preserve records, identities, history, public detail URLs and browser saves. No migrations, new dependencies or visual redesign.

Use /explore for discovery with q, city and region. Redirect /archives and /discover temporarily. Retain the scene and genre directories, gigs and Library. Keep preview workflows and merchandise outside public routing. Preserve existing merchandise titles in Library and collections. Keep gig plans readable until the separate Library work.

Tasks 2–10 require separate approval.

## Task 1 closeout

Master PRD v2.0 governs product scope. The current Library remains the compatibility surface for existing browser data. The 307 redirects preserve query parameters and legacy public detail URLs.

**Unresolved external API compatibility risk.** Express removed GET /api/merch and GET /api/merch/:slug. The Next.js merchandise summary endpoint is also unavailable. Both Express fixture modes returned 404 for the removed routes. No external consumer inventory is available. Confirm consumers and agree on a transition before deployment if any depend on these endpoints.

The required HTTP suite now runs separately with an explicit fixture URL and fails without it. A Playwright MCP test exercises hydrated Library and collection rendering. The favicon uses the existing wordmark crown.

## Phase 1, Task 2

Keep PostgreSQL, pg, numbered SQL and Express. Rehearse additive identities and review safeguards in disposable databases only. The [migration contract](db/README.md) records the proposed mapping and operator checks. No production change, new public endpoint or curator workflow is authorized by this proof.

Preserve legacy IDs and canonical URLs. Use direct ID reservations for aliases, explicit reviewed affiliations and source reviews bound to a specific recording version. Leave legacy event state and browser storage intact. Deployment inventory, mapping sign-off and production approval remain pending.

Keep the shared slug namespace and write lock so a concurrent rename cannot take another band's alias. Separate candidates from reviews so importing a provider link never grants playback eligibility. Bind the reviewed cue to its evidence. Preserve the original review when a cue needs correction.

## Continuous integration

Require both CI jobs on PRs to main and run them again on pushes to main. Use the hosted runner's PostgreSQL binaries with the private socket rehearsal. Run development checks independently of the single production build, which also serves the Chromium regression. Keep production credentials outside CI.

## Phase 1, Task 3

Founder approved Supabase Auth for curator sign-in. Use its Auth SDK with existing pg access. Verify each access token, current session and explicit moderator membership server-side. Keep guest discovery and browser saves public. No account sync, playback UI or production migration is authorised.

Keep review evidence immutable. A correction retires the expected revision and adds a new one with its audit entry in the same transaction. Preserve legacy outbound links until reviewed. Once reviewed, expiry or withdrawal removes the link. See the [operating contract](db/README.md) and [editorial review](db/references.md).
