import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { once } from "node:events";
import { createApp } from "../api/app";
import { Pool } from "pg";
import { postgresCatalogue } from "../api/postgres-catalogue";
import { sceneGroups } from "../catalogue/browse";
import { legacySnapshot, verifyRollback } from "./migration-rollback";

const sql = (path: string) => readFileSync(path, "utf8");
const baseline = readdirSync("db/migrations").filter(name => /^00[1-5]_.*\.sql$/.test(name)).sort();
const seed = sql("db/seeds/001_indian_bands.sql");
const firstId = "9007199254740993";
const secondId = "9007199254740994";

test("Disposable PostgreSQL migration contract", async t => {
  // All connections use a new private socket, never DATABASE_URL or an existing cluster.
  const root = mkdtempSync("/tmp/bandlords-pg-");
  const data = join(root, "data");
  const user = "bandlords_test";
  const env: NodeJS.ProcessEnv = { PATH: process.env.PATH, LC_ALL: "C", NODE_ENV: "test" };
  const run = (command: string, args: string[]) => execFileSync(command, args, { env, encoding: "utf8" });
  const pools: Pool[] = [];
  let started = false;
  try {
    run("initdb", ["-D", data, "-U", user, "--auth-local=trust", "--auth-host=reject", "--encoding=UTF8"]);
    run("pg_ctl", ["-D", data, "-l", join(root, "postgres.log"), "-o", `-h '' -k ${root} -p 5432`, "-w", "start"]);
    started = true;
    const connect = (database: string) => {
      const pool = new Pool({ host: root, port: 5432, user, database, ssl: false });
      pools.push(pool);
      return pool;
    };
    const admin = connect("postgres");
    const { rows: [server] } = await admin.query("SELECT version(), current_setting('listen_addresses') AS listen");
    assert.equal(server.listen, "");
    t.diagnostic(server.version);
    for (const name of ["fresh", "legacy", "restored"]) await admin.query("CREATE DATABASE " + name);
    const fresh = connect("fresh");
    const legacy = connect("legacy");
    const restored = connect("restored");
    assert.equal(baseline.length, 5);
    for (const migration of baseline) {
      const statement = sql(join("db/migrations", migration));
      await fresh.query(statement);
      await legacy.query(statement);
    }
    await legacy.query(sql("tests/fixtures/legacy-catalogue.sql"));
    const before = await legacySnapshot(legacy);
    const old = postgresCatalogue(legacy);
    const read = async () => ({
      band: await old.band("iron-tide"),
      split: await old.release("tidal-split"),
      track: await old.track("undertow"),
      gig: await old.gig("old-bill"),
      merch: await old.merchItem("old-shirt"),
      scenes: sceneGroups((await old.archive({})).bands)
    });
    const publicBefore = await read();
    const api = createApp(old, false).listen(0, "127.0.0.1");
    await once(api, "listening");
    const address = api.address();
    assert.ok(address && typeof address !== "string");
    const bookmarks = ["bands/iron-tide", "releases/tidal-split", "tracks/undertow", "gigs/old-bill", "gigs?band=iron-tide&history=1"];
    const getBookmarks = () => Promise.all(bookmarks.map(async path => {
      const result = await fetch(`http://127.0.0.1:${address.port}/api/${path}`);
      assert.equal(result.status, 200, path);
      return result.json();
    }));
    t.after(() => new Promise<void>(resolve => api.close(() => resolve())));
    const beforeBookmarks = await getBookmarks();
    const backup = join(root, "legacy.dump");
    const connection = ["-h", root, "-p", "5432", "-U", user];
    await t.test("001–005 inventory and backup restore", async () => {
      assert.equal(before.rows.length, 18);
      assert.deepEqual((await legacy.query("SELECT id, slug FROM bands ORDER BY id")).rows, [
        { id: firstId, slug: "iron-tide" }, { id: secondId, slug: "hollow-sky" },
        { id: "9007199254740995", slug: "hidden-act" }
      ]);
      assert.equal((await legacy.query("SELECT count(*) FROM pg_constraint WHERE NOT convalidated")).rows[0].count, "0");
      assert.equal((await legacy.query("SELECT count(*) FROM bands WHERE published AND source_url IS NOT NULL")).rows[0].count, "1");
      assert.equal((await legacy.query("SELECT count(*) FROM release_tracks")).rows[0].count, "4");
      assert.equal((await legacy.query("SELECT name FROM gig_lineup WHERE position=2")).rows[0].name, "Iron Tide Original");
      assert.equal(publicBefore.band?.trivia[0].id, firstId);
      assert.deepEqual(publicBefore.split?.bands.map(b => b.slug), ["hollow-sky", "iron-tide"]);
      assert.deepEqual(publicBefore.split?.tracks.map(p => [p.disc, p.position, p.slug]), [
        [1, 1, "undertow"], [1, 2, "afterglow"], [2, 1, "undertow"]
      ]);
      assert.equal(publicBefore.scenes[0].slug, "bengaluru-karnataka");
      assert.equal(publicBefore.scenes[0].bands.length, 2);
      assert.deepEqual(publicBefore.gig?.lineup[0], { name: "Opening Act", slug: null });
      assert.equal(publicBefore.merch?.title, "Old Shirt");
      run("pg_dump", [...connection, "-Fc", "-f", backup, "legacy"]);
      run("pg_restore", [...connection, "--exit-on-error", "--single-transaction", "-d", "restored", backup]);
      assert.deepEqual(await legacySnapshot(restored), before);
    });

    const migrationPath = "db/migrations/006_identity_review.sql";
    const migration = sql(migrationPath);
    const reviewMigration = sql("db/migrations/007_curator.sql");
    await t.test("fresh install, seed and migration replay preserve the 20 profiles", async () => {
      run("psql", [...connection, "-X", "-v", "ON_ERROR_STOP=1", "--single-transaction", "-d", "fresh", "-f", migrationPath]);
      await fresh.query(seed);
      await fresh.query(migration);
      const seeded = await legacySnapshot(fresh);
      await fresh.query(seed);
      await fresh.query(migration);
      assert.deepEqual(await legacySnapshot(fresh), seeded);
      assert.equal((await fresh.query("SELECT * FROM band_slugs")).rowCount, 20);
      assert.equal((await fresh.query("SELECT * FROM playable_recordings")).rowCount, 0);
      assert.equal((await fresh.query("SELECT * FROM band_scenes")).rowCount, 0);
    });

    await t.test("rollback on interrupted migration, statement failure and disconnect", () => verifyRollback(legacy, migration, before));
    await t.test("legacy replay preserves every row, credit, placement and old reader", async () => {
      await legacy.query(migration);
      const state = await legacy.query("SELECT * FROM recordings ORDER BY id");
      assert.equal(state.rowCount, 3);
      assert.equal((await legacy.query("SELECT * FROM recording_sources")).rowCount, 3);
      assert.equal((await legacy.query("SELECT * FROM playable_recordings")).rowCount, 0);
      await legacy.query(migration);
      assert.deepEqual((await legacy.query("SELECT * FROM recordings ORDER BY id")).rows, state.rows);
      assert.equal((await legacy.query("SELECT * FROM recording_sources")).rowCount, 3);
      assert.deepEqual((await legacySnapshot(legacy)).rows, before.rows);
      assert.deepEqual(await read(), publicBefore);
      assert.deepEqual(await getBookmarks(), beforeBookmarks);
      assert.equal(await old.band("hidden-act"), null);
      assert.equal(await old.track("hidden-cut"), null);
    });

    await t.test("rename and alias preserve bookmark identity and reject collisions", async () => {
      await legacy.query("UPDATE bands SET name = 'Iron Current' WHERE id = $1", [firstId]);
      await legacy.query("INSERT INTO band_slugs (slug, band_id) VALUES ('iron-current', $1)", [firstId]);
      const routes = await legacy.query("SELECT slug, band_id, canonical_slug FROM band_routes ORDER BY slug");
      assert.deepEqual(routes.rows, [
        { slug: "hollow-sky", band_id: secondId, canonical_slug: "hollow-sky" },
        { slug: "iron-current", band_id: firstId, canonical_slug: "iron-tide" },
        { slug: "iron-tide", band_id: firstId, canonical_slug: "iron-tide" }
      ]);
      assert.equal((await old.band("iron-tide"))?.name, "Iron Current");
      assert.equal((await old.gig("old-bill"))?.lineup[1].slug, "iron-tide");
      assert.equal((await old.gigs({ band: "iron-tide", history: "1" })).gigs[0].slug, "old-bill");
      assert.equal((await old.band("iron-tide"))?.releases[0].slug, "tidal-split");
      assert.equal((await legacy.query("SELECT name FROM gig_lineup WHERE position=2")).rows[0].name, "Iron Tide Original");
      await assert.rejects(legacy.query("UPDATE band_slugs SET band_id=$1 WHERE slug='iron-tide'", [secondId]), { code: "23514" });
      await assert.rejects(legacy.query("DELETE FROM band_slugs WHERE slug='iron-current'"), { code: "23514" });
      await assert.rejects(legacy.query("INSERT INTO band_slugs (slug, band_id) VALUES ('iron-tide', $1)", [secondId]), { code: "23505" });
      await assert.rejects(legacy.query("INSERT INTO bands (slug, name, city, region, genre) VALUES ('iron-current', 'Other', 'City', 'Region', 'Rock')"), { code: "23505" });
      await assert.rejects(legacy.query("INSERT INTO band_slugs (slug, band_id) VALUES ('orphan', 0)"), { code: "23503" });
      await assert.rejects(legacy.query("INSERT INTO band_slugs (slug, band_id) VALUES ($1, $2)", ["\t ", firstId]), { code: "23514" });
      await legacy.query(migration);
      assert.deepEqual((await legacy.query("SELECT slug, band_id, canonical_slug FROM band_routes ORDER BY slug")).rows, routes.rows);
    });

    await t.test("a canonical slug change keeps the old URL and rejects a conflicting rename", async () => {
      await restored.query(migration);
      await restored.query("UPDATE bands SET slug='iron-current' WHERE id=$1", [firstId]);
      await assert.rejects(restored.query("UPDATE bands SET slug='iron-tide' WHERE id=$1", [secondId]), { code: "23505" });
      await restored.query(migration);
      const routes = await restored.query("SELECT slug, band_id, canonical_slug FROM band_routes WHERE band_id=$1 ORDER BY slug", [firstId]);
      assert.deepEqual(routes.rows, [
        { slug: "iron-current", band_id: firstId, canonical_slug: "iron-current" },
        { slug: "iron-tide", band_id: firstId, canonical_slug: "iron-current" }
      ]);
      assert.equal((await postgresCatalogue(restored).band(routes.rows[1].canonical_slug))?.name, "Iron Tide");
      await restored.query("UPDATE bands SET slug='iron-tide' WHERE id=$1", [firstId]);
      assert.equal((await restored.query("SELECT canonical_slug FROM band_routes WHERE slug='iron-current'")).rows[0].canonical_slug, "iron-tide");
    });

    await t.test("an alias reservation serializes competing canonical writes", async () => {
      const owner = await restored.connect();
      const writer = await restored.connect();
      try {
        await writer.query("SET statement_timeout = '5s'");
        const { rows: [{ pid }] } = await writer.query("SELECT pg_backend_pid() AS pid");
        for (const finish of ["COMMIT", "ROLLBACK"]) {
          const slug = "contested-" + finish.toLowerCase();
          await owner.query("BEGIN");
          await owner.query("INSERT INTO band_slugs (slug, band_id) VALUES ($1, $2)", [slug, firstId]);
          const write = writer.query("UPDATE bands SET slug=$1 WHERE id=$2", [slug, secondId]);
          const outcome = finish === "COMMIT" ? assert.rejects(write, { code: "23505" }) : write;
          const deadline = Date.now() + 3000;
          while (true) {
            const { rows: [lock] } = await owner.query("SELECT pg_backend_pid() = ANY(pg_blocking_pids($1)) AS waiting", [pid]);
            if (lock.waiting) break;
            assert.ok(Date.now() < deadline, "Competing write did not wait for the reservation");
            await new Promise(resolve => setTimeout(resolve, 10));
          }
          await owner.query(finish);
          await outcome;
          const { rows } = await restored.query("SELECT band_id FROM band_routes WHERE slug=$1", [slug]);
          assert.deepEqual(rows, [{ band_id: finish === "COMMIT" ? firstId : secondId }]);
        }
      } finally {
        owner.release(true);
        writer.release(true);
      }
    });

    await t.test("affiliations require explicit review and count distinct published bands", async () => {
      assert.equal((await legacy.query("SELECT * FROM band_scenes")).rowCount, 0);
      await legacy.query("INSERT INTO scenes (slug, name) VALUES ('bengaluru-karnataka', 'Bengaluru'), ('coastal', 'Coastal')");
      const add = "INSERT INTO band_scenes (band_id, scene_id, reviewer, reviewed_at, evidence) SELECT $1, id, 'fixture', now(), 'verified fixture' FROM scenes WHERE slug = $2";
      await assert.rejects(legacy.query(add.replace("verified fixture", " "), [firstId, "coastal"]), { code: "23514" });
      await assert.rejects(legacy.query(add.replace("verified fixture", "\t\n"), [firstId, "coastal"]), { code: "23514" });
      await legacy.query(add, [firstId, "bengaluru-karnataka"]);
      await legacy.query(add, [firstId, "coastal"]);
      await legacy.query(add, [secondId, "bengaluru-karnataka"]);
      await legacy.query(add, ["9007199254740995", "coastal"]);
      await assert.rejects(legacy.query(add, [firstId, "coastal"]), { code: "23505" });
      assert.deepEqual((await legacy.query("SELECT slug, band_count FROM scene_counts ORDER BY slug")).rows, [
        { slug: "bengaluru-karnataka", band_count: "2" }, { slug: "coastal", band_count: "1" }
      ]);
    });

    await t.test("review requires version, evidence, supported provider and published credits", async () => {
      const playable = async () => (await legacy.query("SELECT * FROM playable_recordings")).rowCount;
      const review = `INSERT INTO recording_reviews
        (recording_id, url, track_id, band_id, version_label, reviewer, evidence, checked_at, next_check_at, cue_seconds)
        SELECT r.id, s.url, r.track_id, r.band_id, r.version_label, 'fixture', 'verified rights', now(), now()+interval '1 day', 30
        FROM recordings r JOIN recording_sources s ON s.recording_id=r.id
        WHERE s.url LIKE 'https://open.spotify.com/%'`;
      await assert.rejects(legacy.query(review), { code: "23502" });
      assert.equal(await playable(), 0);
      await assert.rejects(legacy.query("UPDATE recordings SET version_label=$1 WHERE track_id=$2", ["\t\n", firstId]), { code: "23514" });
      await legacy.query("UPDATE recordings SET band_id=$1, version_label='studio', is_default=true WHERE track_id=$1", [firstId]);
      await legacy.query(review);
      assert.equal(await playable(), 1);
      const reviewed = (await legacy.query("SELECT * FROM playable_recordings")).rows;
      await legacy.query(migration);
      assert.deepEqual((await legacy.query("SELECT * FROM playable_recordings")).rows, reviewed);
      assert.equal((await legacy.query("SELECT * FROM recordings")).rowCount, 3);
      assert.equal((await legacy.query("SELECT * FROM recording_sources")).rowCount, 3);
      await assert.rejects(legacy.query("UPDATE recordings SET version_label='new version' WHERE is_default"), { code: "23503" });
      await assert.rejects(legacy.query("UPDATE recording_sources SET url='https://open.spotify.com/track/Other' WHERE url LIKE 'https://open.spotify.com/%'"), { code: "23503" });
      await assert.rejects(legacy.query("UPDATE recording_reviews SET evidence=' '"), { code: "23514" });
      await assert.rejects(legacy.query("UPDATE recording_reviews SET reviewer=$1", ["\t"]), { code: "23514" });
      await assert.rejects(legacy.query("UPDATE recording_reviews SET evidence=$1", ["\n"]), { code: "23514" });
      await assert.rejects(legacy.query("UPDATE recording_reviews SET url='http://example.org/audio'"), { code: "23514" });
      await assert.rejects(legacy.query("UPDATE recording_reviews SET url='https://www.youtube.com/watch?v=Fixture0001'"), { code: "23514" });
      await assert.rejects(legacy.query("UPDATE recording_reviews SET cue_seconds=31"), { code: "23514" });
      await assert.rejects(legacy.query("UPDATE recordings SET band_id=$1, version_label='live', is_default=true WHERE track_id=$2", [firstId, secondId]), { code: "23505" });
      await legacy.query("UPDATE tracks SET duration_seconds=30 WHERE id=$1", [firstId]);
      assert.equal(await playable(), 0);
      await legacy.query("UPDATE tracks SET duration_seconds=260 WHERE id=$1", [firstId]);
      assert.equal(await playable(), 1);
      await legacy.query("UPDATE bands SET published=false WHERE id=$1", [firstId]);
      assert.equal(await playable(), 0);
      assert.equal((await legacy.query("SELECT * FROM band_routes WHERE band_id=$1", [firstId])).rowCount, 0);
      await legacy.query("UPDATE bands SET published=true WHERE id=$1", [firstId]);
      await legacy.query("UPDATE tracks SET published=false WHERE id=$1", [firstId]);
      assert.equal(await playable(), 0);
      await legacy.query("UPDATE tracks SET published=true WHERE id=$1", [firstId]);
      await legacy.query("UPDATE releases SET published=false");
      assert.equal(await playable(), 0);
      await legacy.query("UPDATE releases SET published=true");
      await legacy.query("UPDATE recording_reviews SET checked_at=now()-interval '2 days', next_check_at=now()-interval '1 day'");
      assert.equal(await playable(), 0);
      await legacy.query("UPDATE recording_reviews SET checked_at=now(), next_check_at=now()+interval '1 day'");
      assert.equal(await playable(), 1);
      await legacy.query("UPDATE recording_reviews SET withdrawn_at=now()");
      await legacy.query(migration);
      assert.equal(await playable(), 0);
    });
    await t.test("007 preserves existing reviews, supports replay and locks the evidence", async () => {
      const previous = (await legacy.query("SELECT * FROM recording_reviews")).rows;
      const oldReads = await read();
      await legacy.query("CREATE ROLE anon; CREATE ROLE authenticated; GRANT ALL ON ALL TABLES IN SCHEMA public TO anon,authenticated");
      await legacy.query(reviewMigration);
      await legacy.query(reviewMigration);
      await legacy.query(migration);
      for (const role of ["anon", "authenticated"]) {
        await assert.rejects(legacy.query(`SET LOCAL ROLE ${role}; SELECT * FROM bands`), { code: "42501" });
        await assert.rejects(legacy.query(`SET LOCAL ROLE ${role}; UPDATE tracks SET published=true`), { code: "42501" });
        await assert.rejects(legacy.query(`SET LOCAL ROLE ${role}; SELECT * FROM gigs`), { code: "42501" });
        await assert.rejects(legacy.query(`SET LOCAL ROLE ${role}; SELECT * FROM curation.submissions`), { code: "42501" });
      }
      await fresh.query(reviewMigration);
      await fresh.query(reviewMigration);
      assert.deepEqual((await legacy.query("SELECT * FROM recording_reviews")).rows.map(({ revision_id, ...row }) => row), previous);
      const expected = structuredClone(oldReads);
      expected.track!.spotifyUrl = null;
      for (const track of expected.split!.tracks) if (track.slug === "undertow") track.spotifyUrl = null;
      assert.deepEqual(await read(), expected);
      await assert.rejects(legacy.query("UPDATE recording_reviews SET withdrawn_at=NULL"), { code: "23514" });
      await assert.rejects(legacy.query("UPDATE recording_reviews SET evidence='changed'"), { code: "23514" });
      await assert.rejects(legacy.query("DELETE FROM recording_reviews"), { code: "23514" });
      await legacy.query(`
        INSERT INTO recording_reviews (recording_id, url, track_id, band_id, version_label, reviewer, evidence,
          checked_at, next_check_at, cue_seconds)
        SELECT recording_id, url, track_id, band_id, version_label, reviewer, evidence,
          now()-interval '2 days', now()-interval '1 day', cue_seconds FROM recording_reviews`);
      assert.equal((await old.track("undertow"))?.spotifyUrl, null);
      await legacy.query("UPDATE recording_reviews SET withdrawn_at=now() WHERE withdrawn_at IS NULL");
    });
    await t.test("008 replay leaves earlier reviews ineligible for Gateway", async () => {
      const gateway = sql("db/migrations/008_gateway.sql");
      for (const pool of [legacy, fresh]) {
        await pool.query(gateway);
        await pool.query(gateway);
        assert.equal((await pool.query("SELECT * FROM curation.gateway_tracks")).rowCount, 0);
      }
      for (const role of ["anon", "authenticated"]) {
        await assert.rejects(legacy.query(`SET LOCAL ROLE ${role}; SELECT * FROM curation.gateway_tracks`), { code: "42501" });
      }
    });
    await t.test("private curation with real transactions", async child => {
      const { checkCuration } = await import("./curation.integration");
      await checkCuration(child, legacy);
    });
    await t.test("009 preserves legacy records and gates sales through reviewed revisions", async () => {
      const migration = sql("db/migrations/009_gigs.sql");
      const legacyGig = await legacy.query("SELECT * FROM gigs");
      for (const pool of [fresh, legacy]) {
        await pool.query(migration);
        await pool.query(migration);
      }
      assert.deepEqual((await legacy.query("SELECT * FROM gigs")).rows, legacyGig.rows);
      const { submit } = await import("../curator/service");
      const tip = new URLSearchParams({ kind: "gig", date: "2027-01-09", city: "Delhi",
        event: "Fixture bill", source: "https://example.org/event" });
      await assert.rejects(submit(legacy, new URLSearchParams({ ...Object.fromEntries(tip), date: "2027-02-30" })));
      const receipt = await submit(legacy, tip);
      assert.equal((await legacy.query("SELECT target_id FROM curation.submissions WHERE receipt=$1", [receipt])).rows[0].target_id, null);
      assert.equal((await old.gig("old-bill"))?.lineup[1].name, "Iron Tide Original");
      assert.equal((await old.gigs({ history: "1" })).gigs.length, 0);
      await legacy.query("UPDATE gigs SET starts_at=NULL WHERE slug='old-bill'");
      const revise = (status: string, sales: string, days: number) => legacy.query(`
        INSERT INTO curation.gig_revisions
          (gig_id, previous_id, local_date, status, sales, source_url, ticket_url, reviewer, organiser, admission)
        SELECT id, (SELECT max(id) FROM curation.gig_revisions WHERE gig_id=gigs.id),
          (now() AT TIME ZONE 'Asia/Kolkata')::date + $3::int, $1, $2,
          'https://in.bookmyshow.com/events/example/et123', 'https://in.bookmyshow.com/events/example/et123',
          'private reviewer', 'Fixture organiser', 'Paid' FROM gigs WHERE slug='old-bill'`, [status, sales, days]);
      await legacy.query(`
        INSERT INTO gig_lineup(gig_id,position,name,band_id)
        SELECT g.id, 3, 'Guest credit', b.id FROM gigs g CROSS JOIN bands b WHERE b.slug='hollow-sky'
        UNION ALL SELECT id, 4, 'Unlisted guest', NULL FROM gigs`);
      await revise("Scheduled", "Sold out", 5);
      const sold = await old.gig("old-bill");
      assert.equal(sold?.startsAt, null);
      assert.deepEqual(sold?.lineup.map(act => act.slug), [null, "iron-tide", "hollow-sky", null]);
      await legacy.query("UPDATE gig_lineup SET name='Corrected credit' WHERE position=3");
      assert.equal((await old.gig("old-bill"))?.lineup[2].name, "Guest credit");
      assert.equal(sold?.sales, "Sold out");
      assert.equal(sold?.ticketUrl, null);
      assert.equal((await old.gigs({ band: "iron-tide" })).gigs.length, 1);
      await assert.rejects(legacy.query(`
        INSERT INTO curation.gig_revisions
          (gig_id, local_date, status, sales, source_url, reviewer, organiser, admission)
        SELECT gig_id, local_date, status, sales, source_url, reviewer, organiser, admission
        FROM curation.gig_revisions`), { code: "23514" });
      await revise("Postponed", "Sold out", 5);
      assert.equal((await old.gigs({})).gigs.length, 0);
      assert.equal((await old.gig("old-bill"))?.ticketUrl, null);
      await revise("Rescheduled", "Available", 9);
      const updated = await old.gig("old-bill");
      assert.equal(updated?.previousDate, sold?.localDate);
      assert.equal(updated?.lineup[2].name, "Corrected credit");
      assert.ok(updated?.ticketUrl);
      assert.doesNotMatch(JSON.stringify(updated), /private reviewer/);
      await revise("Cancelled", "Available", 9);
      assert.equal((await old.gig("old-bill"))?.ticketUrl, null);
      assert.equal((await old.gigs({})).gigs.length, 0);
      assert.equal((await old.gigs({ history: "1" })).gigs.length, 1);
      assert.equal((await legacy.query("SELECT * FROM curation.gig_revisions")).rowCount, 4);
      await assert.rejects(legacy.query("DELETE FROM curation.gig_revisions"), { code: "23514" });
      await legacy.query(migration);
      assert.equal((await old.gig("old-bill"))?.status, "Cancelled");
    });
    await t.test("007 backup restores audit, private reports, review history and publication safeguards", async () => {
      await admin.query("CREATE DATABASE recovered");
      const recovered = connect("recovered");
      run("pg_dump", [...connection, "-Fc", "-f", backup, "legacy"]);
      run("pg_restore", [...connection, "--exit-on-error", "--single-transaction", "-d", "recovered", backup]);
      for (const table of ["curation.audit", "curation.submissions", "recording_reviews", "catalogue_tracks", "curation.gateway_tracks", "curation.gig_revisions"]) {
        const query = `SELECT * FROM ${table} ORDER BY 1`;
        assert.deepEqual((await recovered.query(query)).rows, (await legacy.query(query)).rows);
      }
      await assert.rejects(recovered.query("DELETE FROM recording_reviews"), { code: "23514" });
      await assert.rejects(recovered.query("DELETE FROM curation.audit"), { code: "23514" });
    });
  } finally {
    await Promise.all(pools.map(pool => pool.end()));
    if (started) run("pg_ctl", ["-D", data, "-m", "fast", "-w", "stop"]);
    rmSync(root, { recursive: true, force: true });
  }
});
