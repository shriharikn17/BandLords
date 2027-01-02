BEGIN;

-- Keep the original import intact. A reviewed date can stand alone.
ALTER TABLE curation.submissions ALTER COLUMN target_id DROP NOT NULL;
ALTER TABLE curation.submissions DROP CONSTRAINT IF EXISTS submission_target,
  ADD CONSTRAINT submission_target CHECK (target_id IS NOT NULL OR kind='gig');
ALTER TABLE gigs ALTER COLUMN starts_at DROP NOT NULL;
CREATE TABLE IF NOT EXISTS curation.gig_revisions (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  gig_id bigint NOT NULL REFERENCES gigs(id),
  previous_id bigint REFERENCES curation.gig_revisions(id),
  UNIQUE NULLS NOT DISTINCT (gig_id, previous_id),
  local_date date NOT NULL,
  start_time time CHECK (start_time < time '24:00'),
  ends_at timestamptz,
  status text NOT NULL CHECK (status IN ('Scheduled','Rescheduled','Postponed','Cancelled','Completed')),
  sales text NOT NULL CHECK (sales IN ('Available','Sold out','Closed','Unknown')),
  admission text NOT NULL CHECK (admission IN ('Paid','Free','Unknown')),
  advance_price text,
  door_price text,
  cover text,
  age_restriction text,
  registration text,
  capacity text,
  organiser text NOT NULL CHECK (btrim(organiser) <> ''),
  source_url text NOT NULL,
  ticket_url text,
  map_url text CHECK (map_url ~ '^https://www[.]google[.]com/maps/search/[?]api=1&query=[A-Za-z0-9%+.,_-]+$'),
  dispute text CHECK (btrim(dispute) <> ''),
  reviewer text NOT NULL CHECK (btrim(reviewer) <> ''),
  checked_at timestamptz NOT NULL DEFAULT now() CHECK (checked_at <= now()),
  performance_order boolean NOT NULL DEFAULT false,
  venue text,
  city text,
  region text,
  bill jsonb NOT NULL,
  CHECK (source_url ~ '^https://(in[.]bookmyshow[.]com|www[.]skillboxes[.]com)/events/[A-Za-z0-9_-]+(/[A-Za-z0-9_-]+)?$'),
  CHECK (ticket_url ~ '^https://(in[.]bookmyshow[.]com|www[.]skillboxes[.]com)/events/[A-Za-z0-9_-]+(/[A-Za-z0-9_-]+)?$'),
  CHECK (ends_at IS NULL OR ends_at > (local_date + coalesce(start_time, time '00:00')) AT TIME ZONE 'Asia/Kolkata')
);
CREATE INDEX IF NOT EXISTS gig_revision_history ON curation.gig_revisions(gig_id, id DESC);
ALTER TABLE gig_lineup ADD COLUMN IF NOT EXISTS set_time time CHECK (set_time < time '24:00');

CREATE OR REPLACE FUNCTION curation.snapshot_gig() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP <> 'INSERT' THEN
    RAISE EXCEPTION 'Gig reviews are append-only' USING ERRCODE='23514';
  END IF;
  SELECT venue, city, region INTO NEW.venue, NEW.city, NEW.region FROM gigs WHERE id=NEW.gig_id FOR UPDATE;
  IF NEW.previous_id IS DISTINCT FROM
      (SELECT max(id) FROM curation.gig_revisions WHERE gig_id=NEW.gig_id)
      OR EXISTS (SELECT 1 FROM curation.gig_revisions WHERE id=NEW.previous_id
        AND (checked_at > NEW.checked_at OR id >= NEW.id)) THEN
    RAISE EXCEPTION 'Stale gig review' USING ERRCODE='23514';
  END IF;
  IF NEW.status='Rescheduled' AND NEW.previous_id IS NULL THEN
    RAISE EXCEPTION 'Review the original schedule first' USING ERRCODE='23514';
  END IF;
  SELECT jsonb_agg(jsonb_build_object('name',name,'band_id',band_id,'position',position,
    'set_time',to_char(set_time,'HH24:MI')) ORDER BY position)
    INTO NEW.bill FROM gig_lineup WHERE gig_id=NEW.gig_id;
  IF NEW.bill IS NULL OR EXISTS (SELECT 1 FROM gig_lineup WHERE gig_id=NEW.gig_id AND btrim(name)='') THEN
    RAISE EXCEPTION 'A credited bill is required' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS gig_review ON curation.gig_revisions;
CREATE TRIGGER gig_review BEFORE INSERT OR UPDATE OR DELETE ON curation.gig_revisions
  FOR EACH ROW EXECUTE FUNCTION curation.snapshot_gig();

CREATE OR REPLACE VIEW curation.current_gigs AS
SELECT DISTINCT ON (gig_id) r.*,
  CASE WHEN ends_at <= now() AND status IN ('Scheduled','Rescheduled') THEN 'Completed' ELSE status END AS schedule,
  (local_date + start_time) AT TIME ZONE 'Asia/Kolkata' AS starts_at,
  (SELECT prior.local_date FROM curation.gig_revisions prior
   WHERE prior.gig_id=r.gig_id AND prior.id<r.id AND prior.local_date<>r.local_date
   ORDER BY prior.id DESC LIMIT 1) AS previous_date
FROM curation.gig_revisions r ORDER BY gig_id, id DESC;

REVOKE ALL ON curation.gig_revisions, curation.current_gigs FROM PUBLIC;
DO $$
DECLARE role_name text;
BEGIN
  FOR role_name IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon','authenticated') LOOP
    EXECUTE format('REVOKE ALL ON curation.gig_revisions, curation.current_gigs FROM %I',role_name);
  END LOOP;
END;
$$;
COMMIT;
