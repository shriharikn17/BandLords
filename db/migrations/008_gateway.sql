-- Existing reviews require a fresh attestation and a public introduction.
ALTER TABLE recording_reviews
  ADD COLUMN IF NOT EXISTS introduction text CHECK (introduction ~ '[^[:space:]]' AND length(introduction) <= 500),
  ADD COLUMN IF NOT EXISTS reference_artist text CHECK (reference_artist ~ '[^[:space:]]' AND length(reference_artist) <= 120),
  ADD COLUMN IF NOT EXISTS characteristic text CHECK (characteristic ~ '[^[:space:]]' AND length(characteristic) <= 120);
ALTER TABLE recording_reviews DROP CONSTRAINT IF EXISTS gateway_reference_complete,
  ADD CONSTRAINT gateway_reference_complete CHECK (
    (reference_artist IS NULL AND characteristic IS NULL) OR
    (introduction IS NOT NULL AND reference_artist IS NOT NULL AND characteristic IS NOT NULL)
  );

-- One deterministic source per default. Keep evidence and moderator data private.
CREATE OR REPLACE VIEW curation.gateway_tracks AS
SELECT DISTINCT ON (p.band_id) p.band_id, s.reference_artist, s.characteristic,
  json_build_object('revision', s.revision_id::text, 'title', t.title, 'slug', t.slug,
    'version', p.version_label, 'url', p.url, 'cue', p.cue_seconds,
    'reason', s.introduction, 'reference', s.reference_artist, 'characteristic', s.characteristic) AS gateway
FROM playable_recordings p
JOIN recording_reviews s ON s.recording_id = p.recording_id AND s.url = p.url AND s.withdrawn_at IS NULL
JOIN tracks t ON t.id = p.track_id
WHERE p.is_default AND s.introduction IS NOT NULL
ORDER BY p.band_id, (p.url LIKE 'https://open.spotify.com/%'), s.revision_id DESC;

REVOKE ALL ON curation.gateway_tracks FROM PUBLIC;
DO $$
DECLARE role_name text;
BEGIN
  FOR role_name IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon', 'authenticated') LOOP
    EXECUTE format('REVOKE ALL ON curation.gateway_tracks FROM %I', role_name);
  END LOOP;
END;
$$;
