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

async function getFiltered<T>(path: string, filters: Record<string, string | number | undefined>) {
  const parameters = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== "") parameters.set(key, String(value));
  }
  const result = await request<T & { demo: boolean }>(`/api/${path}?${parameters}`);
  if (!result) throw new Error("The catalogue endpoint is missing.");
  return result;
}

export const getArchive = (filters: ArchiveFilters = {}) => getFiltered<Archive>("archive", filters);
export const getDiscovery = (filters: ArchiveFilters & { reference?: string }) => getFiltered<Discovery>("discover", filters);
export async function getGigs(filters: GigFilters = {}) {
  const schedule = await getFiltered<GigSchedule>("gigs", filters);
  // Older API installations still serve the legacy calendar to existing consumers.
  if (schedule.demo) return schedule;
  return { ...schedule, gigs: schedule.gigs.filter(gig => gig.revision) };
}
export const getMerch = (filters: MerchFilters = {}) => getFiltered<MerchCatalogue>("merch", filters);

export async function getHome() {
  const result = await request<Home & { demo: boolean }>("/api/home");
  if (!result) throw new Error("The home endpoint is missing.");
  return result;
}

function getRecord<T>(path: string, slug: string) {
  // URL resolves dot segments before sending the request.
  if (!slug || slug === "." || slug === ".." || slug.includes("\0")) return Promise.resolve(null);
  return request<{ demo: boolean; record: T }>(`/api/${path}/${encodeURIComponent(slug)}`);
}

export const getBand = (slug: string) => getRecord<BandDetail>("bands", slug);
export const getRelease = (slug: string) => getRecord<ReleaseDetail>("releases", slug);
export const getTrack = (slug: string) => getRecord<TrackDetail>("tracks", slug);
export const getGig = (slug: string) => getRecord<GigDetail>("gigs", slug);
export const getMerchItem = (slug: string) => getRecord<MerchItem>("merch", slug);
