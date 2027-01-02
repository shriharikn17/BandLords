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

One review per recording and URL can be withdrawn. A corrected cue on that same source needs a future revision mechanism that preserves the original evidence. Until then, withdraw the affected review and keep its history.

## Deployment prerequisites

The repository has no deployment ledger. Obtain the server version, applied migration checksums, schema and constraints, publication counts, orphan and collision checks, source coverage, external consumers and backup/restore evidence from the operator. Compare with the actual database before a rollout. The rehearsal does not establish those facts for a deployed system.

Confirm the proposed mapping and test an authorized sanitized snapshot when available. Check for blank legacy slugs and reservations that would conflict with seed data. A blank slug aborts the migration. Resolve it with the operator before retrying.

Compare any existing 006 tables, constraints, indexes and triggers with the expected definitions before replay. `IF NOT EXISTS` only checks object names. Stop on drift. Reserve a maintenance window for the band write lock. Apply the full file in one transaction and abort on error.

The rollback tests cover uncommitted writes. For a committed change, revert readers first and reconcile subsequent writes against a verified backup before restoring. Preserve review and alias records.
