BEGIN;

CREATE TABLE bands (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug text UNIQUE NOT NULL,
  name text NOT NULL,
  city text NOT NULL,
  region text NOT NULL,
  genre text NOT NULL,
  formed integer,
  biography text,
  artwork text,
  published boolean NOT NULL DEFAULT false
);

CREATE TABLE releases (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug text UNIQUE NOT NULL,
  title text NOT NULL,
  format text NOT NULL CHECK (format IN ('Album', 'EP', 'Single', 'Demo', 'Split')),
  year integer,
  artwork text,
  published boolean NOT NULL DEFAULT false
);

CREATE TABLE tracks (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug text UNIQUE NOT NULL,
  title text NOT NULL,
  duration_seconds integer CHECK (duration_seconds >= 0),
  spotify_url text,
  youtube_url text,
  published boolean NOT NULL DEFAULT false
);

CREATE TABLE release_artists (
  release_id bigint NOT NULL REFERENCES releases(id),
  band_id bigint NOT NULL REFERENCES bands(id),
  PRIMARY KEY (release_id, band_id)
);

CREATE TABLE release_tracks (
  release_id bigint NOT NULL REFERENCES releases(id),
  track_id bigint NOT NULL REFERENCES tracks(id),
  disc integer NOT NULL DEFAULT 1 CHECK (disc > 0),
  position integer NOT NULL CHECK (position > 0),
  PRIMARY KEY (release_id, disc, position)
);

CREATE INDEX release_artists_band_idx ON release_artists(band_id, release_id);
CREATE INDEX release_tracks_track_idx ON release_tracks(track_id, release_id);

COMMIT;
