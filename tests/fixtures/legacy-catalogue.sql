-- Synthetic data for an empty, disposable 001–005 catalogue only.
-- Adjacent IDs above Number.MAX_SAFE_INTEGER must remain distinct through pg.
ALTER TABLE bands ALTER COLUMN id RESTART WITH 9007199254740993;
ALTER TABLE releases ALTER COLUMN id RESTART WITH 9007199254740993;
ALTER TABLE tracks ALTER COLUMN id RESTART WITH 9007199254740993;
ALTER TABLE gigs ALTER COLUMN id RESTART WITH 9007199254740993;
ALTER TABLE band_trivia ALTER COLUMN id RESTART WITH 9007199254740993;

-- These two city spellings yield the same legacy scene URL.
INSERT INTO bands (slug, name, city, region, genre, source_url, published) VALUES
  ('iron-tide', 'Iron Tide', 'Bengaluru', 'Karnataka', 'Metal', 'https://example.org/iron-tide', true),
  ('hollow-sky', 'Hollow Sky', 'Bengaluru!', 'Karnataka', 'Rock', NULL, true),
  ('hidden-act', 'Hidden Act', 'Kochi', 'Kerala', 'Rock', NULL, false);

INSERT INTO releases (slug, title, format, year, published)
VALUES ('tidal-split', 'Tidal Split', 'Split', 2018, true);

INSERT INTO release_artists (release_id, band_id)
SELECT r.id, b.id FROM releases r CROSS JOIN bands b
WHERE r.slug = 'tidal-split' AND b.slug IN ('iron-tide', 'hollow-sky');

-- Two provider URLs do not establish that the recordings are the same version.
INSERT INTO tracks (slug, title, duration_seconds, spotify_url, youtube_url, published) VALUES
  ('undertow', 'Undertow', 260, 'https://open.spotify.com/track/FixtureTrack01',
   'https://www.youtube.com/watch?v=Fixture0001', true),
  ('afterglow', 'Afterglow', NULL, NULL, NULL, true),
  ('hidden-cut', 'Hidden Cut', 120, NULL, 'https://youtu.be/Fixture0002', false);

INSERT INTO release_tracks (release_id, track_id, disc, position)
SELECT r.id, t.id, p.disc, p.position
FROM (VALUES ('undertow', 1, 1), ('afterglow', 1, 2), ('undertow', 2, 1), ('hidden-cut', 2, 2))
  AS p(slug, disc, position)
JOIN tracks t ON t.slug = p.slug
JOIN releases r ON r.slug = 'tidal-split';

INSERT INTO gigs (slug, title, kind, starts_at, venue, city, region, status, price, source_url, published)
VALUES ('old-bill', 'Old Bill', 'Show', '2019-03-02 00:30:00+05:30', 'Fixture Hall',
        'Kochi', 'Kerala', 'Sold out', 'Pay at door', 'https://example.org/old-bill', true);

INSERT INTO gig_lineup (gig_id, position, name, band_id)
SELECT id, 1, 'Opening Act', NULL FROM gigs WHERE slug = 'old-bill'
UNION ALL
SELECT g.id, 2, 'Iron Tide Original', b.id FROM gigs g CROSS JOIN bands b
WHERE g.slug = 'old-bill' AND b.slug = 'iron-tide';

INSERT INTO band_trivia (band_id, fact, source_url, published)
SELECT id, 'Recorded in one session.', 'https://example.org/session', true
FROM bands WHERE slug = 'iron-tide';

INSERT INTO merchandise (slug, band_id, title, category, price_paise, variants, availability, published)
SELECT 'old-shirt', id, 'Old Shirt', 'Apparel', 45000, ARRAY['M', 'L'], 'Sold out', true
FROM bands WHERE slug = 'iron-tide';
