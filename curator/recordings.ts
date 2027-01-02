import type { PoolClient } from "pg";
import { field, Invalid, source } from "./input";

function number(value: string, max: number) {
  if (!/^\d+$/.test(value) || Number(value) > max) throw new Invalid();
  return Number(value);
}

async function single(db: PoolClient, form: URLSearchParams, band: string, slug: string) {
  const title = field(form, "title");
  const duration = number(field(form, "duration"), 86400);
  if (!duration || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Invalid();
  const { rows: [release] } = await db.query(
    "INSERT INTO releases (slug,title,format,published) VALUES ($1,$2,'Single',true) RETURNING id", [slug, title]);
  const { rows: [track] } = await db.query(`
    INSERT INTO tracks (slug,title,duration_seconds,published)
    VALUES ($1,$2,$3,true) RETURNING id`, [slug, title, duration]);
  await db.query("INSERT INTO release_artists (release_id,band_id) VALUES ($1,$2)", [release.id, band]);
  await db.query("INSERT INTO release_tracks (release_id,track_id,position) VALUES ($1,$2,1)", [release.id, track.id]);
}

export async function reviewRecording(db: PoolClient, actor: string, action: string, form: URLSearchParams) {
  const revision = field(form, "revision", 19, action !== "withdraw-review");
  let previous;
  if (revision) {
    if (action === "single" || !/^\d+$/.test(revision)) throw new Invalid();
    const { rows } = await db.query(`
      UPDATE recording_reviews SET withdrawn_at=now()
      WHERE revision_id=$1 AND withdrawn_at IS NULL RETURNING *`, [revision]);
    previous = rows[0];
    if (!previous) throw new Invalid();
    if (action === "withdraw-review") return { target: revision, changes: { withdrawn: true } };
  }
  if (field(form, "verified") !== "yes") throw new Invalid();
  const url = source(field(form, "url", 1000));
  if (!/^https:\/\/(open\.spotify\.com\/track\/[A-Za-z0-9]+|www\.youtube\.com\/watch\?v=[\w-]{11}|youtu\.be\/[\w-]{11})$/.test(url)) {
    throw new Invalid();
  }
  const track = field(form, "track");
  const version = field(form, "version");
  const cue = field(form, "cue", 6, true);
  const seconds = cue ? number(cue, 86400) : null;
  const days = number(field(form, "days"), 365);
  if (!days) throw new Invalid();
  const { rows: [band] } = await db.query("SELECT id FROM bands WHERE slug=$1 AND published FOR UPDATE", [field(form,"band")]);
  if (!band) throw new Invalid();
  if (action === "single") await single(db, form, band.id, track);
  const { rows: [credit] } = await db.query(`
    SELECT t.id, t.duration_seconds FROM tracks t
    WHERE t.slug=$1 AND t.published AND EXISTS (
      SELECT 1 FROM release_tracks rt JOIN releases rel ON rel.id=rt.release_id AND rel.published
      JOIN release_artists ra ON ra.release_id=rel.id WHERE rt.track_id=t.id AND ra.band_id=$2
    ) FOR UPDATE`, [track, band.id]);
  if (!credit || (seconds !== null && (credit.duration_seconds === null || seconds >= credit.duration_seconds))) {
    throw new Invalid();
  }
  const { rows: [recording] } = await db.query(`
    INSERT INTO recordings (track_id,band_id,version_label,is_default)
    VALUES ($1,$2,$3,NOT EXISTS (SELECT 1 FROM recordings WHERE band_id=$2 AND is_default))
    ON CONFLICT (track_id,version_label) DO UPDATE SET version_label=EXCLUDED.version_label
    WHERE recordings.band_id=EXCLUDED.band_id RETURNING id`, [credit.id, band.id, version]);
  if (!recording || (previous && (previous.recording_id !== recording.id || previous.url !== url))) throw new Invalid();
  await db.query("INSERT INTO recording_sources (recording_id,url) VALUES ($1,$2) ON CONFLICT DO NOTHING", [recording.id, url]);
  const { rows: [saved] } = await db.query(`
    INSERT INTO recording_reviews (recording_id,url,track_id,band_id,version_label,reviewer,evidence,
      checked_at,next_check_at,cue_seconds)
    VALUES ($1,$2,$3,$4,$5,$6,$7,now(),now()+make_interval(days=>$8),$9)
    RETURNING revision_id`, [recording.id, url, credit.id, band.id, version, actor, field(form,"evidence",1500), days, seconds]);
  return { target: saved.revision_id, changes: { previous: previous?.revision_id, track, version, url, seconds } };
}
