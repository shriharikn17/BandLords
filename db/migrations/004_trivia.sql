BEGIN;

CREATE TABLE band_trivia (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  band_id bigint NOT NULL REFERENCES bands(id),
  fact text NOT NULL,
  source_url text NOT NULL,
  published boolean NOT NULL DEFAULT false
);

CREATE INDEX band_trivia_public_band_idx ON band_trivia(band_id, id) WHERE published;

COMMIT;
