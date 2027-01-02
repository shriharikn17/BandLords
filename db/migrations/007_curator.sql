-- Apply after 006 in one transaction. Keep private data outside the Data API.
LOCK TABLE recording_reviews IN SHARE ROW EXCLUSIVE MODE;
CREATE SCHEMA IF NOT EXISTS curation;
REVOKE ALL ON SCHEMA curation FROM PUBLIC;

CREATE TABLE IF NOT EXISTS curation.moderators (
  user_id uuid PRIMARY KEY
);

CREATE TABLE IF NOT EXISTS curation.login_limit (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  started timestamptz NOT NULL DEFAULT now(),
  attempts integer NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS curation.submissions (
  receipt uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('band', 'gig', 'playback')),
  target_id bigint NOT NULL,
  claim text NOT NULL,
  source text NOT NULL,
  contact text,
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz
);

CREATE TABLE IF NOT EXISTS curation.audit (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor uuid NOT NULL,
  action text NOT NULL,
  target text NOT NULL,
  reason text NOT NULL CHECK (reason ~ '[^[:space:]]'),
  changes jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE OR REPLACE TRIGGER protect_audit
BEFORE UPDATE OR DELETE ON curation.audit
FOR EACH ROW EXECUTE FUNCTION protect_identity();

DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_attribute WHERE attrelid = 'recording_reviews'::regclass
                 AND attname = 'revision_id' AND NOT attisdropped) THEN
    ALTER TABLE recording_reviews DROP CONSTRAINT recording_reviews_pkey,
      ADD COLUMN revision_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY;
  END IF;
END;
$$;

CREATE UNIQUE INDEX IF NOT EXISTS one_active_review
ON recording_reviews (recording_id, url) WHERE withdrawn_at IS NULL;

-- The only permitted mutation retires a current revision once.
CREATE OR REPLACE FUNCTION protect_review_history() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.withdrawn_at IS NULL AND NEW.withdrawn_at IS NOT NULL
     AND (to_jsonb(NEW) - 'withdrawn_at') = (to_jsonb(OLD) - 'withdrawn_at') THEN
    RETURN NEW;
  END IF;
  RAISE check_violation USING MESSAGE = 'Review history is immutable';
END;
$$;

-- Keep the history guard independent of the identity trigger installed by 006.
CREATE OR REPLACE TRIGGER protect_review_history
BEFORE UPDATE OR DELETE ON recording_reviews
FOR EACH ROW EXECUTE FUNCTION protect_review_history();

ALTER TABLE recording_reviews ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON recording_reviews FROM PUBLIC;

-- Preserve untouched outbound links. Once a URL has a review, only the
-- current eligibility view can supply it, including after expiry or withdrawal.
CREATE OR REPLACE FUNCTION curation.provider_key(link text) RETURNS text
LANGUAGE sql IMMUTABLE STRICT AS $$
  SELECT CASE
    WHEN link ~* '^https://(www[.])?youtube[.]com/watch[?]' THEN
      'youtube:' || substring(link FROM '[?&]v=([A-Za-z0-9_-]{11})(?:[&#]|$)')
    WHEN link ~* '^https://youtu[.]be/' THEN
      'youtube:' || substring(link FROM '/([A-Za-z0-9_-]{11})(?:[/?#]|$)')
    WHEN link ~* '^https://open[.]spotify[.]com/track/' THEN
      'spotify:' || substring(link FROM '/track/([A-Za-z0-9]+)(?:[/?#]|$)')
    ELSE link
  END
$$;

CREATE OR REPLACE VIEW catalogue_tracks AS
SELECT t.id, t.slug, t.title, t.duration_seconds, t.published,
  coalesce(live.spotify, CASE WHEN NOT EXISTS (
    SELECT 1 FROM recording_reviews r WHERE r.track_id=t.id
      AND curation.provider_key(r.url)=curation.provider_key(t.spotify_url)
  ) THEN t.spotify_url END) AS spotify_url,
  coalesce(live.youtube, CASE WHEN NOT EXISTS (
    SELECT 1 FROM recording_reviews r WHERE r.track_id=t.id
      AND curation.provider_key(r.url)=curation.provider_key(t.youtube_url)
  ) THEN t.youtube_url END) AS youtube_url
FROM tracks t
LEFT JOIN LATERAL (
  SELECT min(p.url) FILTER (WHERE p.url LIKE 'https://open.spotify.com/%') AS spotify,
         min(p.url) FILTER (WHERE p.url NOT LIKE 'https://open.spotify.com/%') AS youtube
  FROM playable_recordings p WHERE p.track_id=t.id
) live ON true;

-- Supabase can grant Data API roles privileges on new public tables by default.
-- Public catalogue access goes through Express, which checks publication.
DO $$
DECLARE
  role_name text;
BEGIN
  FOR role_name IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon', 'authenticated') LOOP
    EXECUTE format('REVOKE ALL ON SCHEMA curation FROM %I', role_name);
    EXECUTE format('REVOKE ALL ON bands, releases, tracks, release_artists, release_tracks,
      gigs, gig_lineup, merchandise, band_trivia, band_slugs, band_routes, scenes, band_scenes, scene_counts, recordings,
      recording_sources, recording_reviews, playable_recordings, catalogue_tracks FROM %I', role_name);
  END LOOP;
END;
$$;
