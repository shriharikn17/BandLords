# Phase 1 migration contract

Task 2 rehearses an additive change on disposable PostgreSQL. The proposed mapping is for review. Production application requires a separate decision, an operator inventory and a verified backup.

## Reproduce the proof

Use Node.js 22.13+ and PostgreSQL 15+ binaries on PATH. The rehearsal used PostgreSQL 17.7. Run as a non-root user with `initdb`, `pg_ctl`, `psql`, `pg_dump` and `pg_restore` from the same installation.

```sh
npm run test:postgres
```

The runner creates its own cluster in a private temporary directory, disables TCP, and uses a Unix socket. It creates fresh, legacy and restored databases, stops the cluster and removes its temporary files. It uses no configured database URL. Missing binaries or an unsuccessful check fail the run.

1. Apply 001–005 in order to empty databases. Load the synthetic fixture only into the legacy database. Capture the nine legacy tables and schema, including bigint values as text.
2. Dump and restore the legacy database into a separate database. Compare the restored rows and schema with the original.
3. Apply 006 in a single transaction. The fresh path uses `psql --single-transaction -v ON_ERROR_STOP=1`. The legacy path sends the full SQL as one pg query. Repeat 006 and the existing seed and compare identities and rows. The original migrations are one-time DDL.
4. Block the recordings foreign key with a conflicting lock, force a statement failure and disconnect a session with uncommitted changes. All three cases must leave the legacy rows and schema intact. Wait for the server to release the migration lock before comparing snapshots. Compare the existing Express reads before and after the upgrade.
5. Exercise the new constraints and views with synthetic review evidence. A real review still requires a human to verify the source and rights.

## Proposed mapping

| Existing data | Additive contract |
| --- | --- |
| Bands and historical URLs | Keep bigint IDs and existing canonical slugs. Rename display names independently. `band_slugs` reserves each nonblank slug for one band, including unpublished bands. A competing rename waits for the reservation to commit or roll back. `band_routes` resolves published aliases directly to the current canonical slug, without chains. The legacy reader still uses `bands.slug`. |
| Cities, regions and genres | Preserve the original values and derived scene URLs. Distinct spellings may normalize to one URL. Record a named scene and reviewed affiliation explicitly. Count each published band once per scene. |
| Releases, credits and placements | Retain every original row, including split credits, repeated tracks, disc numbers and positions. Keep bigint values as decimal strings in pg. |
| Tracks and provider URLs | Import one unassigned recording candidate per track. Keep provider URLs as candidates. Separate versions require explicit identification. An eligible link needs a version, a credited published band, published track and release, a supported provider, current evidence and an optional in-range cue. A review pins the URL, version and cue. Withdrawal or expiry removes eligibility. A partial unique index limits each band to one default recording. |
| Gigs and merchandise | Keep current IDs, slugs, timestamps, free-text prices, statuses, credited names and unlinked slots. The existing gig reader prefers the current band name for a linked act. The stored historical credit survives. |
| Browser saves | Keep saved slugs, plans and collections. Resolve supported bookmarks against stable identities before any future import. Preserve unsupported and unresolved entries. |

The new views are database contracts. Existing public readers continue to work on 001–005. New alias routing, review workflows, playback, sound matching, gig state changes and account imports require separate approval. A syntactically valid legacy outbound link does not establish reviewed eligibility.

## Task 3 · curator setup

Rehearse [007](migrations/007_curator.sql) after 006 in a single transaction on a disposable database. `npm run test:postgres` exercises fresh and existing reviews, replay including 006 after 007, public reads, concurrent corrections, role restrictions, rollback and backup restoration. The synthetic Auth fixture simulates provider responses and the session table.

For a separate authorised test project, set `BANDLORDS_ORIGIN` to the exact HTTPS origin or local `http://127.0.0.1:3000`. Configure the server-only Supabase URL and publishable key from that project's Auth service. Use the corresponding PostgreSQL database. An operator must provision the curator's verified Auth UUID in `curation.moderators`. Removing that row revokes access. The server role needs access to the catalogue and curation tables, row locks on moderators and read access to the session ID, user ID and expiry in `auth.sessions`. Validate actual role grants with the operator.

The sign-in cookie lasts at most 15 minutes. Every read and write checks the JWT and session. Logout requests local Supabase revocation. The login limit is ten attempts per minute across the team. Guest reports are limited to five per target and sixty total per ten minutes. Reports with private contacts stay in the moderator inbox. Resolve a report separately from changing a listing. Confirm retention and purge policy before accepting live contacts.

Create a band draft, check the source and publish it with a reason. For a new single, enter its title, duration, credit, version, supported canonical link, evidence and recheck interval. Verify rights and any cue before attesting. For an existing credited track use the review action. A correction retires one revision and creates its replacement. A withdrawal preserves history and removes the eligible link. New singles keep their archive entries. No automated source checks run.

Migration 007 revokes direct catalogue access from Supabase `anon` and `authenticated` roles. Confirm external consumers, inherited privileges, role ownership and Data API exposure before applying it. Check both session access and a real login/logout in an authorised test project. Backups include private submissions and require restricted access.

## Task 4 · Gateway Tracks

Rehearse [008](migrations/008_gateway.sql) after 007 in one transaction on a disposable database. Existing reviews have no public introduction. Verify the exact official version, embedding rights and cue before adding an introduction in a new review or correction. Keep rights evidence and audit notes private. A reference artist and characteristic must be supplied together. Use the public reason to explain the connection.

The view selects one current, credited, published default per band, preferring YouTube and then the latest review within each provider. Expired, withdrawn or unpublished entries disappear from discovery. Play and provider links recheck the revision through Express. A band without an eligible recording retains its archive and Save action. The YouTube player loads on request with autoplay disabled. Spotify uses an official link and a manual seek hint.

Before real use, confirm provider terms and privacy consent, record rights evidence and check actual mobile and desktop playback with authorised recordings. The [reference notes](references.md) document metadata leads only. The [YouTube API](https://developers.google.com/youtube/iframe_api_reference) and [developer policies](https://developers.google.com/youtube/terms/developer-policies) govern the embedded player.

## Task 5 · Verified gigs

Rehearse [009](migrations/009_gigs.sql) after 008 in a disposable database. Original timestamps, prices and credits remain in place. The guide requires an explicit review. Legacy detail URLs still resolve. Check older consumers before introducing nullable starts or new states. New gig tips have a null target and remain private in the existing inbox.

For a reviewed bill, lock the gig row and edit venue and credited slots in the same transaction as the new revision. Supply the expected previous revision ID, or null for the first review. Record the local date, confirmed start if known, organiser, source, reviewer, check time, admission and independent schedule and sales states. The trigger snapshots the bill and location. A conflicting revision fails. Recheck the source before retrying. Use performance order only with confirmation. A verified end or explicit completion closes the show.

Confirm the exact BookMyShow or SkillBox event URL manually. Record unresolved conflicts in the dispute field. Recheck weekly and within 72 hours of the show. Missing, disputed, stale or stopped sales suppress ticket actions. The ticket route checks the current revision again. The lineup uses published Gateway defaults. See the [pilot ledger](gig-pilot.md).

## Deployment prerequisites

The repository has no deployment ledger. Obtain the server version, applied migration checksums, schema and constraints, publication counts, orphan and collision checks, source coverage, external consumers and backup/restore evidence from the operator. Compare with the actual database before a rollout. The rehearsal does not establish those facts for a deployed system.

Confirm the proposed mapping and test an authorized sanitized snapshot when available. Check for blank legacy slugs and reservations that would conflict with seed data. A blank slug aborts the migration. Resolve it with the operator before retrying.

Compare any existing 006 tables, constraints, indexes and triggers with the expected definitions before replay. `IF NOT EXISTS` only checks object names. Stop on drift. Reserve a maintenance window for the band write lock. Apply the full file in one transaction and abort on error.

The rollback tests cover uncommitted writes. For a committed change, revert readers first and reconcile subsequent writes against a verified backup before restoring. Preserve review and alias records.
