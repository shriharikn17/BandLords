import type { Pool, PoolClient } from "pg";
import { membership, moderator, type Identity } from "./auth";
import { field, Invalid, source, submission } from "./input";
import { reviewRecording } from "./recordings";

export class Forbidden extends Error {}

async function transaction<T>(db: Pool, work: (client: PoolClient) => Promise<T>) {
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function submit(db: Pool, form: URLSearchParams) {
  const tip = submission(form);
  return transaction(db, async client => {
    // A small shared inbox needs one limit across all server instances.
    await client.query("SELECT pg_advisory_xact_lock(702)");
    const id = tip.target ? (await target(client, tip)).id : null;
    const { rows: [limit] } = await client.query(`
      SELECT count(*)::int AS total, count(*) FILTER (WHERE kind=$1 AND target_id IS NOT DISTINCT FROM $2)::int AS per_target
      FROM curation.submissions WHERE created_at > now() - interval '10 minutes'`,
      [tip.kind, id]);
    if (limit.total >= 60 || limit.per_target >= 5) throw new Invalid();
    const { rows: [saved] } = await client.query<{ receipt: string }>(`
      INSERT INTO curation.submissions (kind, target_id, claim, source, contact)
      VALUES ($1,$2,$3,$4,$5) RETURNING receipt`,
      [tip.kind, id, tip.claim, tip.source, tip.contact]);
    return saved.receipt;
  });
}

async function target(db: PoolClient, tip: ReturnType<typeof submission>) {
  const query = tip.kind === "band" ? "SELECT id FROM bands WHERE slug=$1 AND published"
    : tip.kind === "gig" ? "SELECT id FROM gigs WHERE slug=$1 AND published"
    : `SELECT id FROM catalogue_tracks WHERE slug=$1 AND published AND $2 IN (spotify_url, youtube_url)`;
  const { rows: [record] } = await db.query<{ id: string }>(query, tip.kind === "playback"
    ? [tip.target, tip.source] : [tip.target]);
  if (!record) throw new Invalid();
  return record;
}

export async function dashboard(db: Pool, auth: Identity, token: string) {
  return transaction(db, async client => {
    if (!await moderator(auth, membership(client), token)) return null;
    return readDashboard(client);
  });
}

async function readDashboard(db: PoolClient) {
  const { rows: [schema] } = await db.query("SELECT to_regclass('curation.current_gigs') IS NOT NULL AS enabled");
  const queue = await db.query<{
    receipt: string; kind: string; slug: string; source: string; claim: string; contact: string | null;
  }>(`
    SELECT s.receipt, s.kind, coalesce(b.slug,g.slug,t.slug,'New gig') AS slug, s.source, s.claim, s.contact
    FROM curation.submissions s
    LEFT JOIN bands b ON s.kind='band' AND b.id=s.target_id
    LEFT JOIN gigs g ON s.kind='gig' AND g.id=s.target_id
    ${schema.enabled ? "LEFT JOIN curation.current_gigs r ON r.gig_id=g.id" : ""}
    LEFT JOIN tracks t ON s.kind='playback' AND t.id=s.target_id
    WHERE s.resolved_at IS NULL
    ORDER BY CASE
      ${schema.enabled ? `WHEN r.local_date BETWEEN (now() AT TIME ZONE 'Asia/Kolkata')::date
        AND (now() AT TIME ZONE 'Asia/Kolkata')::date + 3 THEN 0` : ""}
      WHEN g.starts_at BETWEEN now() AND now()+interval '72 hours' THEN 0
      WHEN EXISTS (SELECT 1 FROM playable_recordings p WHERE p.track_id=t.id AND p.url=s.source AND p.is_default) THEN 1
      ELSE 2 END, s.created_at, s.receipt`);
  const reviews = await db.query<{
    revision_id: string; track: string; band: string; url: string; version_label: string;
    introduction: string | null; reference_artist: string | null; characteristic: string | null;
    evidence: string; reviewer: string; checked_at: Date; next_check_at: Date; cue_seconds: number | null;
  }>(`
    SELECT s.revision_id, t.slug AS track, b.slug AS band, s.url, s.version_label, s.evidence,
           s.reviewer, s.checked_at, s.next_check_at, s.cue_seconds,
           to_jsonb(s)->>'introduction' AS introduction, to_jsonb(s)->>'reference_artist' AS reference_artist,
           to_jsonb(s)->>'characteristic' AS characteristic
    FROM recording_reviews s JOIN bands b ON b.id=s.band_id JOIN tracks t ON t.id=s.track_id
    WHERE s.withdrawn_at IS NULL ORDER BY s.next_check_at`);
  const bands = await db.query<{ slug: string; name: string; source_url: string | null; published: boolean }>(
    "SELECT slug, name, source_url, published FROM bands ORDER BY published, name");
  return { queue: queue.rows, reviews: reviews.rows, bands: bands.rows };
}

async function changeBand(db: PoolClient, action: string, form: URLSearchParams) {
  const slug = field(form, "slug");
  if (action === "draft") {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Invalid();
    const { rows: [draft] } = await db.query(`
      INSERT INTO bands (slug,name,city,region,genre,source_url,biography)
      VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id::text, slug, source_url`,
      [slug, field(form,"name"), field(form,"city"), field(form,"region"), field(form,"genre"),
        source(field(form,"source",1000)), field(form,"biography",1500,true) || null]);
    return { target: draft.id, changes: draft };
  }
  const { rows: [before] } = await db.query(
    "SELECT id::text, published, source_url FROM bands WHERE slug=$1 FOR UPDATE", [slug]);
  const published = action === "publish";
  if (!before || before.published === published) throw new Invalid();
  const link = published ? source(field(form,"source",1000)) : before.source_url;
  await db.query("UPDATE bands SET published=$1, source_url=$2 WHERE id=$3", [published, link, before.id]);
  return { target: before.id, changes: { before, published, source: link } };
}

export async function decide(db: Pool, auth: Identity, token: string, form: URLSearchParams) {
  await transaction(db, async client => {
    const actor = await moderator(auth, membership(client), token);
    if (!actor) throw new Forbidden();
    const action = field(form, "action");
    const reason = field(form, "reason", 500);
    let result: { target: string; changes: object };
    if (action === "resolve") {
      const receipt = field(form, "receipt");
      const resolved = await client.query(
        "UPDATE curation.submissions SET resolved_at=now() WHERE receipt=$1 AND resolved_at IS NULL", [receipt]);
      if (!resolved.rowCount) throw new Invalid();
      result = { target: receipt, changes: { resolved: true } };
    } else if (["draft","publish","withdraw"].includes(action)) {
      result = await changeBand(client, action, form);
    } else if (["single","review","withdraw-review"].includes(action)) {
      result = await reviewRecording(client, actor, action, form);
    } else throw new Invalid();
    await client.query(
      "INSERT INTO curation.audit (actor,action,target,reason,changes) VALUES ($1,$2,$3,$4,$5)",
      [actor, action, result.target, reason, result.changes]);
  });
}
