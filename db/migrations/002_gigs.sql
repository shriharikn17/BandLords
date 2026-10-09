BEGIN;

CREATE TABLE gigs (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug text UNIQUE NOT NULL,
  title text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('Show', 'Festival', 'Competition')),
  starts_at timestamptz NOT NULL,
  venue text,
  city text,
  region text NOT NULL,
  genres text[] NOT NULL DEFAULT '{}',
  status text NOT NULL DEFAULT 'Scheduled'
    CHECK (status IN ('Scheduled', 'Rescheduled', 'Postponed', 'Cancelled', 'Sold out')),
  description text,
  artwork text,
  price text,
  age_restriction text,
  ticket_url text,
  source_url text,
  application_deadline timestamptz,
  published boolean NOT NULL DEFAULT false
);

CREATE TABLE gig_lineup (
  gig_id bigint NOT NULL REFERENCES gigs(id) ON DELETE CASCADE,
  position integer NOT NULL CHECK (position > 0),
  name text NOT NULL,
  band_id bigint REFERENCES bands(id) ON DELETE SET NULL,
  PRIMARY KEY (gig_id, position)
);

CREATE INDEX gigs_published_date_idx ON gigs(starts_at, slug) WHERE published;
CREATE INDEX gig_lineup_band_idx ON gig_lineup(band_id, gig_id);

COMMIT;
