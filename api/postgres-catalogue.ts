import type { Pool } from "pg";
import type { Band, Catalogue, Placement, Release, Track, TrackDetail } from "../catalogue/types";
import { postgresMerch } from "./merch";
import { postgresGigs } from "./postgres-gigs";

const bandColumns = 'b.slug, b.name, b.city, b.region, b.genre, b.formed, b.biography, b.artwork, b.source_url AS "sourceUrl"';
const releaseColumns = "r.slug, r.title, r.format, r.year, r.artwork";
const trackColumns = `t.slug, t.title, t.duration_seconds AS "durationSeconds",
  t.spotify_url AS "spotifyUrl", t.youtube_url AS "youtubeUrl"`;
const searchPattern = (q: string) => `%${q.replace(/[\\%_]/g, "\\$&")}%`;
const releaseLocation = `(($2::text IS NULL AND $3::text IS NULL) OR EXISTS (
  SELECT 1 FROM release_artists ra JOIN bands b ON b.id = ra.band_id
  WHERE ra.release_id = r.id AND b.published
    AND ($2::text IS NULL OR b.city = $2)
    AND ($3::text IS NULL OR b.region = $3)
))`;

export function postgresCatalogue(pool: Pool): Catalogue {
  // Older installations have only the original tracks table.
  async function trackTable() {
    const { rows: [schema] } = await pool.query("SELECT to_regclass('public.catalogue_tracks') IS NOT NULL AS reviewed");
    return schema.reviewed ? "public.catalogue_tracks" : "tracks";
  }
  async function bandQuery() {
    const { rows: [schema] } = await pool.query("SELECT to_regclass('curation.gateway_tracks') IS NOT NULL AS enabled");
    return schema.enabled
      ? { select: `${bandColumns}, g.gateway`, join: "LEFT JOIN curation.gateway_tracks g ON g.band_id=b.id",
          sound: "OR g.reference_artist ILIKE $1 OR g.characteristic ILIKE $1" }
      : { select: bandColumns, join: "", sound: "" };
  }
  return {
    ...postgresGigs(pool),
    ...postgresMerch(pool),
    async archive({ q, city, region }) {
      const search = q ? searchPattern(q) : null;
      const { select, join, sound } = await bandQuery();
      const [bands, cities, regions] = await Promise.all([
        pool.query<Band>(
          `SELECT ${select} FROM bands b ${join}
           WHERE b.published
             AND ($1::text IS NULL OR concat_ws(' ', b.name, b.genre, b.city, b.region) ILIKE $1 ${sound})
             AND ($2::text IS NULL OR b.city = $2)
             AND ($3::text IS NULL OR b.region = $3)
           ORDER BY lower(b.name), b.slug`, [search, city ?? null, region ?? null]
        ),
        pool.query<{ city: string }>(
          "SELECT DISTINCT city FROM bands WHERE published AND ($1::text IS NULL OR region = $1) ORDER BY city",
          [region ?? null]
        ),
        pool.query<{ region: string }>("SELECT DISTINCT region FROM bands WHERE published ORDER BY region")
      ]);
      for (const band of bands.rows) if (!band.gateway) delete band.gateway;
      return { bands: bands.rows, cities: cities.rows.map((row) => row.city), regions: regions.rows.map((row) => row.region) };
    },
    async searchMusic({ q, city, region }) {
      const values = [searchPattern(q), city ?? null, region ?? null];
      const [releases, tracks] = await Promise.all([
        pool.query<Release>(
          `SELECT ${releaseColumns} FROM releases r
           WHERE r.published AND r.title ILIKE $1 AND ${releaseLocation}
           ORDER BY lower(r.title), r.slug`, values
        ),
        pool.query<Track>(
          `SELECT ${trackColumns} FROM ${await trackTable()} t
           WHERE t.published AND t.title ILIKE $1
             AND (($2::text IS NULL AND $3::text IS NULL) OR EXISTS (
               SELECT 1 FROM release_tracks rt JOIN releases r ON r.id = rt.release_id
               WHERE rt.track_id = t.id AND r.published AND ${releaseLocation}
             ))
           ORDER BY lower(t.title), t.slug`, values
        )
      ]);
      return { releases: releases.rows, tracks: tracks.rows };
    },
    async band(slug) {
      const { select, join } = await bandQuery();
      const result = await pool.query<Band>(`SELECT ${select} FROM bands b ${join} WHERE b.slug = $1 AND b.published`, [slug]);
      const band = result.rows[0];
      if (band && !band.gateway) delete band.gateway;
      if (!band) return null;
      const [releases, trivia] = await Promise.all([pool.query<Release>(
        `SELECT ${releaseColumns} FROM releases r
         JOIN release_artists ra ON r.id = ra.release_id JOIN bands b ON b.id = ra.band_id
         WHERE b.slug = $1 AND b.published AND r.published ORDER BY r.year DESC NULLS LAST, r.title`, [slug]
      ), pool.query<{ id: string; fact: string; sourceUrl: string }>(
        `SELECT t.id::text AS id, t.fact, t.source_url AS "sourceUrl"
         FROM band_trivia t JOIN bands b ON b.id = t.band_id
         WHERE b.slug = $1 AND b.published AND t.published ORDER BY t.id DESC`, [slug]
      )]);
      return { ...band, releases: releases.rows, trivia: trivia.rows };
    },
    async release(slug) {
      const result = await pool.query<Release>(`SELECT ${releaseColumns} FROM releases r WHERE r.slug = $1 AND r.published`, [slug]);
      const release = result.rows[0];
      if (!release) return null;
      const [bands, tracks] = await Promise.all([
        pool.query<Band>(`SELECT ${bandColumns} FROM bands b
          JOIN release_artists ra ON b.id = ra.band_id JOIN releases r ON r.id = ra.release_id
          WHERE r.slug = $1 AND r.published AND b.published ORDER BY b.name`, [slug]),
        pool.query<Placement>(`SELECT ${trackColumns}, rt.disc, rt.position FROM ${await trackTable()} t
          JOIN release_tracks rt ON t.id = rt.track_id JOIN releases r ON r.id = rt.release_id
          WHERE r.slug = $1 AND r.published AND t.published ORDER BY rt.disc, rt.position`, [slug])
      ]);
      return { ...release, bands: bands.rows, tracks: tracks.rows };
    },
    async track(slug) {
      const result = await pool.query<Track>(`SELECT ${trackColumns} FROM ${await trackTable()} t WHERE t.slug = $1 AND t.published`, [slug]);
      const track = result.rows[0];
      if (!track) return null;
      const appearances = await pool.query<TrackDetail["appearances"][number]>(
        `SELECT ${releaseColumns}, rt.disc, rt.position FROM releases r
         JOIN release_tracks rt ON r.id = rt.release_id JOIN tracks t ON t.id = rt.track_id
         WHERE t.slug = $1 AND t.published AND r.published
         ORDER BY r.year DESC NULLS LAST, r.title, rt.disc, rt.position`, [slug]
      );
      return { ...track, appearances: appearances.rows };
    }
  };
}
