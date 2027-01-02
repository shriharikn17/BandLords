-- Run as one transaction (psql --single-transaction -v ON_ERROR_STOP=1).
-- Canonical and historical slugs share one namespace. A route points directly
-- to a band ID, so it can never form a chain or a cycle.
LOCK TABLE bands IN SHARE ROW EXCLUSIVE MODE;

CREATE TABLE IF NOT EXISTS band_slugs (
  slug text PRIMARY KEY CHECK (slug ~ '[^[:space:]]'),
  band_id bigint NOT NULL REFERENCES bands(id)
);

-- Historical bookmarks must never be reassigned or silently removed.
CREATE OR REPLACE FUNCTION protect_identity() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE check_violation USING MESSAGE = 'Cannot reassign a reserved identity';
END;
$$;

CREATE OR REPLACE TRIGGER protect_band_slug
BEFORE UPDATE OR DELETE ON band_slugs
FOR EACH ROW EXECUTE FUNCTION protect_identity();

CREATE OR REPLACE FUNCTION reserve_band_slug() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO band_slugs (slug, band_id) VALUES (NEW.slug, NEW.id)
  ON CONFLICT (slug) DO NOTHING;
  -- Only a conflict needs a lookup. A band may reclaim its own historical slug.
  IF NOT FOUND AND NOT EXISTS (SELECT 1 FROM band_slugs WHERE slug = NEW.slug AND band_id = NEW.id) THEN
    RAISE unique_violation USING MESSAGE = 'Band slug already belongs to another identity';
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER reserve_band_slug
AFTER INSERT OR UPDATE OF slug ON bands
FOR EACH ROW EXECUTE FUNCTION reserve_band_slug();

INSERT INTO band_slugs (slug, band_id)
SELECT slug, id FROM bands ON CONFLICT (slug) DO NOTHING;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM bands b JOIN band_slugs s ON s.slug = b.slug WHERE s.band_id <> b.id) THEN
    RAISE unique_violation USING MESSAGE = 'Conflicting canonical band slug';
  END IF;
END;
$$;

CREATE OR REPLACE VIEW band_routes AS
SELECT s.slug, b.id AS band_id, b.slug AS canonical_slug
FROM band_slugs s JOIN bands b ON b.id = s.band_id
WHERE b.published;

-- City and region remain untouched. Even two distinct cities may yield the
-- same legacy URL, so affiliation requires explicit evidence.
CREATE TABLE IF NOT EXISTS scenes (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug text NOT NULL UNIQUE CHECK (slug ~ '[^[:space:]]'),
  name text NOT NULL CHECK (name ~ '[^[:space:]]')
);

CREATE TABLE IF NOT EXISTS band_scenes (
  band_id bigint NOT NULL REFERENCES bands(id),
  scene_id bigint NOT NULL REFERENCES scenes(id),
  reviewer text NOT NULL CHECK (reviewer ~ '[^[:space:]]'),
  reviewed_at timestamptz NOT NULL,
  evidence text NOT NULL CHECK (evidence ~ '[^[:space:]]'),
  PRIMARY KEY (band_id, scene_id)
);

CREATE OR REPLACE VIEW scene_counts AS
SELECT s.slug, count(DISTINCT b.id) AS band_count
FROM scenes s
LEFT JOIN band_scenes bs ON bs.scene_id = s.id
LEFT JOIN bands b ON b.id = bs.band_id AND b.published
GROUP BY s.slug;

-- One unassigned candidate per legacy track. A curator can identify
-- separate versions without replacing the track or its release placements.
CREATE TABLE IF NOT EXISTS recordings (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  track_id bigint NOT NULL REFERENCES tracks(id),
  band_id bigint REFERENCES bands(id),
  version_label text CHECK (version_label ~ '[^[:space:]]'),
  is_default boolean NOT NULL DEFAULT false,
  CHECK (NOT is_default OR (band_id IS NOT NULL AND version_label IS NOT NULL)),
  UNIQUE NULLS NOT DISTINCT (track_id, version_label),
  UNIQUE (id, track_id, band_id, version_label)
);

CREATE UNIQUE INDEX IF NOT EXISTS recordings_one_default
ON recordings (band_id) WHERE is_default;

CREATE TABLE IF NOT EXISTS recording_sources (
  recording_id bigint NOT NULL REFERENCES recordings(id),
  url text NOT NULL,
  PRIMARY KEY (recording_id, url)
);

-- A review pins the exact URL and recording identity. Reassigning either
-- requires a new decision instead of silently transferring old evidence.
CREATE TABLE IF NOT EXISTS recording_reviews (
  recording_id bigint NOT NULL,
  url text NOT NULL,
  track_id bigint NOT NULL,
  band_id bigint NOT NULL,
  version_label text NOT NULL,
  reviewer text NOT NULL CHECK (reviewer ~ '[^[:space:]]'),
  evidence text NOT NULL CHECK (evidence ~ '[^[:space:]]'),
  checked_at timestamptz NOT NULL,
  next_check_at timestamptz NOT NULL CHECK (next_check_at > checked_at),
  cue_seconds integer CHECK (cue_seconds >= 0),
  withdrawn_at timestamptz,
  PRIMARY KEY (recording_id, url),
  FOREIGN KEY (recording_id, url) REFERENCES recording_sources(recording_id, url),
  FOREIGN KEY (recording_id, track_id, band_id, version_label)
    REFERENCES recordings(id, track_id, band_id, version_label),
  CHECK (url ~ '^https://(open[.]spotify[.]com/track/[A-Za-z0-9]+|www[.]youtube[.]com/watch[?]v=[A-Za-z0-9_-]{11}|youtu[.]be/[A-Za-z0-9_-]{11})$')
);

CREATE OR REPLACE TRIGGER protect_review_identity
BEFORE UPDATE OF recording_id, url, track_id, band_id, version_label, cue_seconds ON recording_reviews
FOR EACH ROW EXECUTE FUNCTION protect_identity();

INSERT INTO recordings (track_id)
SELECT t.id FROM tracks t
WHERE NOT EXISTS (SELECT 1 FROM recordings r WHERE r.track_id = t.id)
ON CONFLICT (track_id, version_label) DO NOTHING;

INSERT INTO recording_sources (recording_id, url)
SELECT r.id, source.url
FROM recordings r JOIN tracks t ON t.id = r.track_id
CROSS JOIN LATERAL (VALUES (t.spotify_url), (t.youtube_url)) AS source(url)
WHERE r.version_label IS NULL AND source.url ~ '[^[:space:]]'
ON CONFLICT (recording_id, url) DO NOTHING;

-- Only reviewed, current links for a specific version and credited artist.
-- EXISTS avoids multiplying results for repeated placements or split credits.
CREATE OR REPLACE VIEW playable_recordings AS
SELECT r.id AS recording_id, r.band_id, r.track_id, r.version_label, r.is_default,
       s.url, s.cue_seconds
FROM recordings r
JOIN recording_reviews s ON s.recording_id = r.id
JOIN tracks t ON t.id = r.track_id AND t.published
JOIN bands b ON b.id = r.band_id AND b.published
WHERE s.withdrawn_at IS NULL
  AND s.checked_at <= now() AND s.next_check_at > now()
  AND (s.cue_seconds IS NULL OR s.cue_seconds < t.duration_seconds)
  AND EXISTS (
    SELECT 1 FROM release_tracks rt
    JOIN releases rel ON rel.id = rt.release_id AND rel.published
    JOIN release_artists ra ON ra.release_id = rel.id AND ra.band_id = r.band_id
    WHERE rt.track_id = r.track_id
  );
