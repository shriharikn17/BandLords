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
  const field = (value: unknown) => typeof value === "string" ? value.trim().slice(0, 120) || undefined : undefined;
  const max = field(query.max);
  return {
    band: field(query.band), region: field(query.region), genre: field(query.genre),
    category: field(query.category), max: max && /^\d{1,6}$/.test(max) ? Number(max) : undefined
  };
}

export const merchPrice = (paise: number | null) => paise === null ? "Price unlisted"
  : new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: paise % 100 ? 2 : 0 }).format(paise / 100);
