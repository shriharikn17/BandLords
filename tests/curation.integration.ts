import assert from "node:assert/strict";
import type { TestContext } from "node:test";
import type { Pool } from "pg";
import { submit, dashboard, decide } from "../curator/service";
import { membership, allowLogin } from "../curator/auth";
import { postgresCatalogue } from "../api/postgres-catalogue";
import { buildHome } from "../api/home";

export async function checkCuration(t: TestContext, db: Pool) {
  const user = "c0df9f58-997d-4623-8493-00b491b5f494";
  const session = "91ac6368-a0ec-462d-a78c-e6ad96675281";
  const ordinary = "91ac6368-a0ec-462d-a78c-e6ad96675282";
  const auth = { getClaims: async (token: string) => ({
    data: { claims: { sub: token, session_id: session, role: "authenticated", exp: Date.now() / 1000 + 600 } }, error: null
  }) };
  const action = (fields: Record<string, string>, token = user) => decide(db, auth, token, new URLSearchParams(fields));
  const target = "9007199254740993";
  const url = "https://open.spotify.com/track/FixtureTrack01";
  const report = { kind: "playback", target: "undertow", source: "https://www.youtube.com/watch?v=Fixture0001", claim: "Broken", contact: "private@example.org" };
  const review = { action: "review", track: "undertow", band: "iron-tide", version: "studio", url,
    evidence: "Fixture rights", reason: "Check version", cue: "41", days: "7", revision: "", verified: "yes" };
  await db.query("CREATE SCHEMA auth; CREATE TABLE auth.sessions(id uuid PRIMARY KEY, user_id uuid, not_after timestamptz)");
  await db.query("INSERT INTO curation.moderators VALUES ($1)", [user]);
  await db.query("INSERT INTO auth.sessions VALUES ($1,$2,NULL)", [session, user]);
  await t.test("concurrent login attempts share one database limit without storing credentials", async () => {
    const attempts = await Promise.all(Array.from({ length: 12 }, () => allowLogin(db)));
    assert.equal(attempts.filter(Boolean).length, 10);
    await db.query("UPDATE curation.login_limit SET started=now()-interval '1 minute'");
    assert.equal(await allowLogin(db), true);
  });
  await t.test("private reads and direct mutations require a live moderator", async () => {
    for (const token of ["", ordinary]) {
      assert.equal(await dashboard(db, auth, token), null);
      await assert.rejects(action(review, token));
    }
    await db.query("UPDATE auth.sessions SET not_after = now()");
    assert.equal(await membership(db)(user, session), false);
    await assert.rejects(action(review));
    await db.query("UPDATE auth.sessions SET not_after = NULL");
    await db.query("DELETE FROM auth.sessions");
    assert.equal(await dashboard(db, auth, user), null);
    await assert.rejects(action(review));
    await db.query("INSERT INTO auth.sessions VALUES ($1,$2,NULL)", [session, user]);
    assert.ok(await dashboard(db, auth, user));
    assert.equal((await db.query("SELECT * FROM curation.audit")).rowCount, 0);
  });
  await t.test("tips are private, validate existing targets, and prioritize imminent gigs", async () => {
    const before = (await db.query("SELECT * FROM tracks")).rows;
    await assert.rejects(submit(db, new URLSearchParams({ ...report, target: "missing" })));
    await assert.rejects(submit(db, new URLSearchParams({ ...report, source: url })));
    const receipt = await submit(db, new URLSearchParams(report));
    assert.match(receipt, /^[0-9a-f-]{36}$/);
    await db.query("UPDATE gigs SET starts_at=now()+interval '1 hour'");
    const urgent = await submit(db, new URLSearchParams({ ...report, kind: "gig", target: "old-bill" }));
    const queue = (await dashboard(db, auth, user))!.queue;
    assert.deepEqual(queue.map(item => item.receipt), [urgent, receipt]);
    assert.deepEqual((await db.query("SELECT * FROM tracks")).rows, before);
    assert.equal((await db.query("SELECT * FROM playable_recordings")).rowCount, 0);
    await action({ action: "resolve", receipt, reason: "Checked" });
    await assert.rejects(action({ action: "resolve", receipt, reason: "Again" }));
    assert.equal((await dashboard(db, auth, user))!.queue.length, 1);
    assert.ok(!JSON.stringify((await db.query("SELECT * FROM curation.audit")).rows).includes(report.contact));
    const reports = await Promise.allSettled(Array.from({ length: 6 }, () => submit(db, new URLSearchParams(report))));
    assert.equal(reports.filter(item => item.status === "fulfilled").length, 4);
  });
  await t.test("publication and audit share a transaction", async () => {
    await action({ action: "draft", slug: "new-act", name: "New Act", genre: "Rock", city: "Kochi",
      region: "Kerala", source: "https://example.org/new", reason: "New entry" });
    assert.equal((await db.query("SELECT published FROM bands WHERE slug='new-act'")).rows[0].published, false);
    const band = { action: "publish", slug: "hidden-act", reason: "Verified", source: "https://example.org/profile" };
    await db.query("ALTER TABLE curation.audit ADD CONSTRAINT fail_audit CHECK (action <> 'publish')");
    await assert.rejects(action(band));
    assert.equal((await db.query("SELECT published FROM bands WHERE slug='hidden-act'")).rows[0].published, false);
    await db.query("ALTER TABLE curation.audit DROP CONSTRAINT fail_audit");
    await action(band);
    await assert.rejects(action(band));
    assert.equal((await db.query("SELECT published FROM bands WHERE slug='hidden-act'")).rows[0].published, true);
    await action({ ...band, action: "withdraw", reason: "Withdraw" });
    assert.equal((await db.query("SELECT published FROM bands WHERE slug='hidden-act'")).rows[0].published, false);
    assert.equal((await db.query("SELECT * FROM curation.audit WHERE target=$1", ["9007199254740995"])).rowCount, 2);
  });
  await t.test("a manual single and its credits stay private until the source passes review", async () => {
    const catalogue = postgresCatalogue(db);
    const links = async () => [
      (await catalogue.track("manual"))?.youtubeUrl,
      (await catalogue.release("manual"))?.tracks[0].youtubeUrl,
      (await catalogue.searchMusic({ q: "Manual" })).tracks[0].youtubeUrl
    ];
    const entry = { ...review, action: "single", track: "manual", title: "Manual", url: "https://youtu.be/Fixture0003", duration: "120" };
    await assert.rejects(action({ ...entry, cue: "120" }));
    assert.equal((await db.query("SELECT * FROM releases WHERE slug='manual'")).rowCount, 0);
    await action(entry);
    await db.query("UPDATE releases SET year=2026 WHERE slug='manual'");
    assert.deepEqual(await links(), Array(3).fill(entry.url));
    assert.equal((await buildHome(catalogue, false)).featuredSong, null);
    assert.equal((await db.query("SELECT * FROM playable_recordings WHERE url=$1", [entry.url])).rowCount, 1);
    await action({ action: "withdraw-review", revision: (await dashboard(db, auth, user))!.reviews[0].revision_id, reason: "Remove" });
    assert.deepEqual(await links(), Array(3).fill(null));
  });
  await t.test("only reviewed defaults with a public reason qualify for reference discovery", async () => {
    const catalogue = postgresCatalogue(db);
    const entry = { ...review, url: "https://www.youtube.com/watch?v=Fixture0004",
      introduction: "Hear the syncopated riff", reference: "Fixture Artist", characteristic: "Groove" };
    await assert.rejects(action({ ...entry, verified: "" }));
    await assert.rejects(action({ ...entry, introduction: "" }));
    await assert.rejects(action({ ...entry, characteristic: "" }));
    await action(entry);
    const band = await catalogue.band(entry.band);
    assert.equal(band?.gateway?.reason, entry.introduction);
    assert.equal(band?.gateway?.cue, 41);
    assert.equal(band?.gateway?.url, entry.url);
    assert.equal(band?.gateway?.version, "studio");
    assert.ok(!JSON.stringify(band).includes(entry.evidence));
    const matches = await catalogue.archive({ q: "fixture artist" });
    assert.deepEqual(matches.bands.map(b => b.slug), [entry.band]);
    assert.deepEqual(matches.bands[0].gateway, band?.gateway);
    assert.equal((await catalogue.archive({ q: "Groove", city: "Unknown" })).bands.length, 0);
    assert.equal((await catalogue.archive({ q: "groove", city: "Bengaluru" })).bands.length, 1);
    assert.equal((await catalogue.band("hollow-sky"))?.gateway, undefined);
    assert.equal((await buildHome(catalogue, false)).featuredBand?.gateway?.url, entry.url);
    const revision = (await dashboard(db, auth, user))!.reviews.find(row => row.url === entry.url)!;
    await db.query("UPDATE bands SET published=false WHERE slug=$1", [entry.band]);
    assert.equal((await catalogue.archive({ q: "Groove" })).bands.length, 0);
    await db.query("UPDATE bands SET published=true WHERE slug=$1", [entry.band]);
    await action({ action: "withdraw-review", revision: revision.revision_id, reason: "Withdraw" });
    assert.equal((await catalogue.band(entry.band))?.gateway, undefined);
    assert.equal((await catalogue.archive({ q: "fixture artist" })).bands.length, 0);
  });
  await t.test("corrections pin the old cue and exactly one competing edit wins", async () => {
    for (const bad of [{ cue: "260" }, { verified: "" }, { band: "hidden-act" }, { url: "https://evil.example/" }]) {
      await assert.rejects(action({ ...review, ...bad }));
    }
    await action(review);
    assert.equal((await postgresCatalogue(db).track("undertow"))?.spotifyUrl, url);
    const current = (await dashboard(db, auth, user))!.reviews.find(item => item.url === url)!;
    assert.equal(current.cue_seconds, 41);
    const correction = { ...review, revision: current.revision_id, evidence: "New check", cue: "42" };
    await assert.rejects(action({ ...correction, cue: "260" }));
    assert.equal((await db.query("SELECT cue_seconds FROM playable_recordings")).rows[0].cue_seconds, 41);
    const edits = await Promise.allSettled([action(correction), action({ ...correction, cue: "43" })]);
    assert.equal(edits.filter(edit => edit.status === "fulfilled").length, 1);
    const history = (await db.query("SELECT * FROM recording_reviews ORDER BY revision_id")).rows;
    const original = history.find(item => item.revision_id === current.revision_id);
    assert.equal(original.cue_seconds, 41);
    assert.equal(original.evidence, "Fixture rights");
    assert.ok(original.withdrawn_at);
    const latest = history.at(-1);
    assert.equal(latest.track_id, target);
    assert.equal((await db.query("SELECT * FROM playable_recordings")).rowCount, 1);
    await action({ action: "withdraw-review", revision: latest.revision_id, reason: "Broken" });
    assert.equal((await db.query("SELECT * FROM playable_recordings")).rowCount, 0);
    assert.equal((await postgresCatalogue(db).track("undertow"))?.spotifyUrl, null);
    assert.equal((await postgresCatalogue(db).track("undertow"))?.youtubeUrl, "https://www.youtube.com/watch?v=Fixture0001");
    await assert.rejects(action(correction));
    await assert.rejects(action({ ...review, url:"https://youtu.be/Fixture0001", version:"live", verified:"no" }));
    await action({ ...review, url:"https://youtu.be/Fixture0001", version:"live" });
    const live = (await dashboard(db, auth, user))!.reviews.find(item => item.version_label === "live")!;
    await action({ action: "withdraw-review", revision: live.revision_id, reason: "Withdraw short URL" });
    assert.equal((await postgresCatalogue(db).track("undertow"))?.youtubeUrl, null);
  });
  await t.test("route handlers enforce cookie, origin, live membership and logout", async child => {
    const { checkRoutes } = await import("./curator-routes.integration");
    await checkRoutes(child, db, user, session, ordinary);
  });
}
