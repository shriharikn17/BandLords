import type { Pool } from "pg";
import type { MerchFilters, MerchItem } from "../catalogue/merch";
import type { Catalogue } from "../catalogue/types";

const merchColumns = `m.slug, m.title, b.slug AS "bandSlug", b.name AS band, b.region, b.genre,
  m.artwork, m.category, m.description, m.price_paise AS "pricePaise", m.variants, m.availability, m.external_url AS "externalUrl"`;
const publicMerch = "FROM merchandise m JOIN bands b ON b.id = m.band_id WHERE m.published AND b.published";

export function listMerch(items: MerchItem[], filters: MerchFilters) {
  const sorted = (values: string[]) => [...new Set(values)].sort();
  return {
    items: items.filter((item) =>
      (!filters.band || item.bandSlug === filters.band)
      && (!filters.region || item.region === filters.region)
      && (!filters.genre || item.genre === filters.genre)
      && (!filters.category || item.category === filters.category)
      && (filters.max === undefined || item.pricePaise !== null && item.pricePaise <= filters.max * 100)
    ),
    bands: [...new Map(items.map(({ bandSlug, band }) => [bandSlug, { slug: bandSlug, name: band }])).values()]
      .sort((left, right) => left.name.localeCompare(right.name)),
    regions: sorted(items.map(({ region }) => region)),
    genres: sorted(items.map(({ genre }) => genre))
  };
}

export function postgresMerch(pool: Pool): Pick<Catalogue, "merch" | "merchItem"> {
  return {
    async merch(filters) {
      const { rows } = await pool.query<MerchItem>(`SELECT ${merchColumns} ${publicMerch} ORDER BY lower(m.title), m.slug`);
      return listMerch(rows, filters);
    },
    async merchItem(slug) {
      const { rows } = await pool.query<MerchItem>(`SELECT ${merchColumns} ${publicMerch} AND m.slug = $1`, [slug]);
      return rows[0] ?? null;
    }
  };
}

const defaults = { externalUrl: null, artwork: null, variants: [], availability: "Stock unconfirmed" } as const;
const items: MerchItem[] = [
  {
    ...defaults, slug: "fault-lines-cd", band: "Basalt Veil", bandSlug: "basalt-veil",
    region: "Karnataka", genre: "Progressive metal", title: "Fault Lines CD", category: "Physical music",
    artwork: "/art/fault-lines.webp", pricePaise: 65000, variants: ["Jewel case CD"],
    description: "A physical edition of the Fault Lines EP."
  },
  {
    ...defaults, slug: "tidal-static-patch", band: "Tidal Static", bandSlug: "tidal-static",
    region: "Kerala", genre: "Post-rock", title: "Tidal Static woven patch", category: "Patches",
    pricePaise: 25000, variants: ["Black and white"], description: "A woven sew-on patch."
  },
  {
    ...defaults, slug: "winter-gallows-tee", band: "Winter Gallows", bandSlug: "winter-gallows",
    region: "Meghalaya", genre: "Doom metal", title: "Winter Gallows tee", category: "Apparel",
    pricePaise: 90000, variants: ["S", "M", "L", "XL"], description: "A black screen-printed band shirt."
  }
];

export const demoMerch: Pick<Catalogue, "merch" | "merchItem"> = {
  async merch(filters) { return listMerch(items, filters); },
  async merchItem(slug) { return items.find((item) => item.slug === slug) ?? null; }
};
