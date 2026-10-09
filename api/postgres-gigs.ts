import type { Pool } from "pg";
import type { Gig, GigDetail, GigSchedule } from "../catalogue/gigs";
import type { Catalogue } from "../catalogue/types";

const gigColumns = `g.slug, g.title, g.kind, g.starts_at AS "startsAt", g.venue,
  g.city, g.region, g.genres, g.status`;

export function postgresGigs(pool: Pool): Pick<Catalogue, "gigs" | "gig"> {
  return {
    async gigs({ q, city, region, genre, band, from, to, history }) {
      const [matches, options] = await Promise.all([
        pool.query<Gig>(`
          SELECT ${gigColumns} FROM gigs g
          WHERE g.published
            AND ($7::boolean OR (g.status <> 'Cancelled'
              AND g.starts_at >= (date_trunc('day', now() AT TIME ZONE 'Asia/Kolkata') AT TIME ZONE 'Asia/Kolkata')))
            AND ($8::text IS NULL OR strpos(lower(g.title), lower($8)) > 0)
            AND ($1::text IS NULL OR g.city = $1)
            AND ($2::text IS NULL OR g.region = $2)
            AND ($3::text IS NULL OR $3 = ANY(g.genres))
            AND ($4::text IS NULL OR EXISTS (
              SELECT 1 FROM gig_lineup l JOIN bands b ON b.id = l.band_id
              WHERE l.gig_id = g.id AND b.slug = $4 AND b.published
            ))
            AND ($5::date IS NULL OR g.starts_at >= ($5::date::timestamp AT TIME ZONE 'Asia/Kolkata'))
            AND ($6::date IS NULL OR g.starts_at < (($6::date + 1)::timestamp AT TIME ZONE 'Asia/Kolkata'))
          ORDER BY g.starts_at, g.slug`,
          [city ?? null, region ?? null, genre ?? null, band ?? null, from ?? null, to ?? null, history === "1", q ?? null]
        ),
        pool.query<Omit<GigSchedule, "gigs">>(`
          SELECT
            ARRAY(SELECT DISTINCT city FROM gigs WHERE published AND city IS NOT NULL
              AND ($1::text IS NULL OR region = $1) ORDER BY city) AS cities,
            ARRAY(SELECT DISTINCT region FROM gigs WHERE published ORDER BY region) AS regions,
            ARRAY(SELECT DISTINCT unnest(genres) AS genre FROM gigs WHERE published ORDER BY genre) AS genres
        `, [region ?? null])
      ]);
      return { gigs: matches.rows, ...options.rows[0] };
    },
    async gig(slug) {
      const result = await pool.query<GigDetail>(`
        SELECT ${gigColumns}, g.description, g.artwork, g.price, g.age_restriction AS "ageRestriction",
          g.ticket_url AS "ticketUrl", g.source_url AS "sourceUrl", g.application_deadline AS "applicationDeadline",
          COALESCE((
            SELECT json_agg(json_build_object('name', COALESCE(b.name, l.name), 'slug', b.slug) ORDER BY l.position)
            FROM gig_lineup l LEFT JOIN bands b ON b.id = l.band_id AND b.published WHERE l.gig_id = g.id
          ), '[]'::json) AS lineup
        FROM gigs g WHERE g.slug = $1 AND g.published
      `, [slug]);
      return result.rows[0] ?? null;
    }
  };
}
