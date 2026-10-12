BEGIN;

CREATE TABLE merchandise (
  slug text PRIMARY KEY,
  band_id bigint NOT NULL REFERENCES bands(id),
  title text NOT NULL,
  category text NOT NULL CHECK (category IN ('Apparel', 'Patches', 'Pins', 'Physical music', 'Posters', 'Collectibles')),
  artwork text,
  description text,
  price_paise integer CHECK (price_paise >= 0),
  variants text[] NOT NULL DEFAULT '{}',
  availability text NOT NULL DEFAULT 'Stock unconfirmed'
    CHECK (availability IN ('Available', 'Sold out', 'Stock unconfirmed')),
  external_url text,
  published boolean NOT NULL DEFAULT false
);
CREATE INDEX merchandise_public_band_idx ON merchandise(band_id) WHERE published;

COMMIT;
