BEGIN;

ALTER TABLE bands ADD COLUMN source_url text;

COMMIT;
