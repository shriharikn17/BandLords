import type { Pool } from "pg";
import { gigActions, reviewedLink, type Gig, type GigDetail, type GigSchedule } from "../catalogue/gigs";
import type { Catalogue } from "../catalogue/types";

const legacy = `SELECT g.*, (starts_at AT TIME ZONE 'Asia/Kolkata')::date AS local_date
  FROM gigs g WHERE published AND starts_at IS NOT NULL`;
const verified = `SELECT g.id, g.slug, g.title, g.kind, g.genres, g.description, g.artwork, g.application_deadline,
  r.starts_at, r.local_date, r.venue, r.city, r.region, r.schedule AS status, r.sales, r.checked_at,
  r.previous_date, r.dispute, r.id::text AS revision, r.bill, r.performance_order, r.organiser,
  r.source_url, r.ticket_url, r.map_url, r.admission, r.advance_price AS price, r.door_price,
  r.age_restriction, r.cover, r.registration, r.capacity
  FROM gigs g JOIN curation.current_gigs r ON r.gig_id=g.id WHERE g.published`;
const columns = `g.slug, g.title, g.kind, g.starts_at AS "startsAt", g.local_date::text AS "localDate",
  g.venue, g.city, g.region, g.genres, g.status`;
const reviewColumns = `, g.sales, g.checked_at AS "checkedAt", g.revision, g.dispute, g.previous_date::text AS "previousDate"`;
const slots = "jsonb_to_recordset(g.bill) AS l(name text, band_id bigint, position integer, set_time text)";

export function postgresGigs(pool: Pool): Pick<Catalogue, "gigs" | "gig"> {
  async function reviewed() {
    const { rows } = await pool.query("SELECT to_regclass('curation.current_gigs') IS NOT NULL AS enabled");
    return rows[0].enabled;
  }

  return {
    async gigs({ q, city, region, genre, band, from, to, history }) {
      const enabled = await reviewed();
      const source = enabled ? verified : legacy;
      const lineup = enabled ? slots : "gig_lineup l";
      const direction = history ? "DESC" : "ASC";
      const [matches, options] = await Promise.all([
        pool.query<Gig>(`
          SELECT ${columns} ${enabled ? reviewColumns : ""} FROM (${source}) g
          WHERE ($7::boolean OR (g.status IN ('Scheduled','Rescheduled','Sold out')
            AND g.local_date >= (now() AT TIME ZONE 'Asia/Kolkata')::date))
            AND ($8::text IS NULL OR strpos(lower(g.title), lower($8)) > 0)
            AND ($1::text IS NULL OR g.city = $1)
            AND ($2::text IS NULL OR g.region = $2)
            AND ($3::text IS NULL OR $3 = ANY(g.genres))
            AND ($4::text IS NULL OR EXISTS (
              SELECT 1 FROM ${lineup} JOIN bands b ON b.id = l.band_id
              WHERE b.slug = $4 AND b.published ${enabled ? "" : "AND l.gig_id=g.id"}
            ))
            AND ($5::date IS NULL OR g.local_date >= $5)
            AND ($6::date IS NULL OR g.local_date <= $6)
          ORDER BY g.local_date ${direction}, g.starts_at ${direction} NULLS LAST, g.slug`,
          [city ?? null, region ?? null, genre ?? null, band ?? null, from ?? null, to ?? null, history === "1", q ?? null]
        ),
        pool.query<Omit<GigSchedule, "gigs">>(`
          WITH events AS (${source})
          SELECT
            ARRAY(SELECT DISTINCT city FROM events WHERE city IS NOT NULL
              AND ($1::text IS NULL OR region = $1) ORDER BY city) AS cities,
            ARRAY(SELECT DISTINCT region FROM events ORDER BY region) AS regions,
            ARRAY(SELECT DISTINCT unnest(genres) AS genre FROM events ORDER BY genre) AS genres
        `, [region ?? null])
      ]);
      return { gigs: matches.rows, ...options.rows[0] };
    },
    async gig(slug) {
      const enabled = await reviewed();
      const result = await pool.query<GigDetail>(`
        SELECT ${columns}, g.description, g.artwork, g.price, g.age_restriction AS "ageRestriction",
          g.ticket_url AS "ticketUrl", g.source_url AS "sourceUrl", g.application_deadline AS "applicationDeadline",
          ${enabled ? `${reviewColumns.slice(1)}, g.organiser, g.admission, g.door_price AS "doorPrice",
            g.cover, g.registration, g.capacity, g.map_url AS "mapUrl",
            CASE WHEN g.performance_order THEN 'Performance' ELSE 'Poster' END AS "order",` : ""}
          COALESCE((
            SELECT json_agg(json_build_object('name', l.name, 'slug', b.slug
              ${enabled ? ", 'setTime', l.set_time, 'gateway', t.gateway" : ""}) ORDER BY l.position)
            FROM ${enabled ? slots : "gig_lineup l"} LEFT JOIN bands b ON b.id = l.band_id AND b.published
            ${enabled ? "LEFT JOIN curation.gateway_tracks t ON t.band_id=b.id" : "WHERE l.gig_id=g.id"}
          ), '[]'::json) AS lineup
        FROM (${enabled ? verified : legacy}) g WHERE g.slug = $1
      `, [slug]);
      const gig = result.rows[0];
      if (!gig && enabled) {
        // A pre-review bookmark still resolves, without inheriting a sale or a reviewed badge.
        const fallback = await pool.query<GigDetail>(`
          SELECT ${columns}, g.description, g.artwork, g.price, g.age_restriction AS "ageRestriction",
            NULL AS "ticketUrl", NULL AS "sourceUrl", g.application_deadline AS "applicationDeadline",
            (SELECT coalesce(json_agg(json_build_object('name',l.name,'slug',b.slug) ORDER BY l.position),'[]')
              FROM gig_lineup l LEFT JOIN bands b ON b.id=l.band_id AND b.published WHERE l.gig_id=g.id) AS lineup
          FROM (${legacy}) g WHERE g.slug=$1 AND NOT EXISTS (SELECT 1 FROM curation.current_gigs WHERE gig_id=g.id)
        `, [slug]);
        return fallback.rows[0] ?? null;
      }
      if (!gig) return null;
      if (!gigActions(gig).tickets) gig.ticketUrl = null;
      gig.sourceUrl = gig.revision ? reviewedLink(gig.sourceUrl) : null;
      return gig;
    }
  };
}
