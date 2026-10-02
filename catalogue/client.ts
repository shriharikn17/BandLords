import type { Archive, ArchiveFilters, BandDetail, Discovery, Home, ReleaseDetail, TrackDetail } from "./types";
import type { MerchCatalogue, MerchFilters, MerchItem } from "./merch";
import type { GigDetail, GigFilters, GigSchedule } from "./gigs";

async function request<T>(path: string): Promise<T | null> {
  const base = process.env.BANDLORDS_API_URL ?? "http://127.0.0.1:4000";
  const response = await fetch(new URL(path, base), { cache: "no-store", signal: AbortSignal.timeout(8000) });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("The archive is currently unavailable.");
  return response.json() as Promise<T>;
}

async function getCatalogueResults<T>(path: string, filters: ArchiveFilters) {
  const parameters = new URLSearchParams();
  if (filters.q) parameters.set("q", filters.q);
  if (filters.city) parameters.set("city", filters.city);
  if (filters.region) parameters.set("region", filters.region);

  const result = await request<T & { demo: boolean }>(`/api/${path}?${parameters}`);
  if (!result) throw new Error("The catalogue endpoint is missing.");
  return result;
}

export const getArchive = (filters: ArchiveFilters = {}) => getCatalogueResults<Archive>("archive", filters);
export const getDiscovery = (filters: ArchiveFilters) => getCatalogueResults<Discovery>("discover", filters);

async function getFiltered<T>(path: string, filters: Record<string, string | number | undefined>) {
  const parameters = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== "") parameters.set(key, String(value));
  }
  const result = await request<T & { demo: boolean }>(`/api/${path}?${parameters}`);
  if (!result) throw new Error("The catalogue endpoint is missing.");
  return result;
}

export const getGigs = (filters: GigFilters = {}) => getFiltered<GigSchedule>("gigs", filters);
export const getMerch = (filters: MerchFilters = {}) => getFiltered<MerchCatalogue>("merch", filters);

export async function getHome() {
  const result = await request<Home & { demo: boolean }>("/api/home");
  if (!result) throw new Error("The home endpoint is missing.");
  return result;
}

const getRecord = <T>(path: string, slug: string) =>
  request<{ demo: boolean; record: T }>(`/api/${path}/${encodeURIComponent(slug)}`);

export const getBand = (slug: string) => getRecord<BandDetail>("bands", slug);
export const getRelease = (slug: string) => getRecord<ReleaseDetail>("releases", slug);
export const getTrack = (slug: string) => getRecord<TrackDetail>("tracks", slug);
export const getGig = (slug: string) => getRecord<GigDetail>("gigs", slug);
export const getMerchItem = (slug: string) => getRecord<MerchItem>("merch", slug);
