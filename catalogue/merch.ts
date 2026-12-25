import { readFilter } from "./filters";

export const merchCategories = ["Apparel", "Patches", "Pins", "Physical music", "Posters", "Collectibles"] as const;

export type MerchItem = {
  slug: string;
  title: string;
  bandSlug: string;
  band: string;
  region: string;
  genre: string;
  category: typeof merchCategories[number];
  artwork: string | null;
  description: string | null;
  pricePaise: number | null;
  variants: string[];
  availability: "Available" | "Sold out" | "Stock unconfirmed";
  externalUrl: string | null;
};

export type MerchFilters = { band?: string; region?: string; genre?: string; category?: string; max?: number };
export type MerchCatalogue = {
  items: MerchItem[];
  bands: { slug: string; name: string }[];
  regions: string[];
  genres: string[];
};

export function readMerchFilters(query: Record<string, unknown>): MerchFilters {
  const max = readFilter(query.max);
  return {
    band: readFilter(query.band), region: readFilter(query.region), genre: readFilter(query.genre),
    category: readFilter(query.category), max: max && /^\d{1,6}$/.test(max) ? Number(max) : undefined
  };
}

export const merchPrice = (paise: number | null) => paise === null ? "Price unlisted"
  : new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: paise % 100 ? 2 : 0 }).format(paise / 100);
