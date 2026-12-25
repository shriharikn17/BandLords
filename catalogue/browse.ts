import type { Band } from "./types";

// Older preview slugs include the full normalized title and a random suffix.
export const isLibrarySlug = (slug: string) => /^[a-z0-9-]{1,512}$/.test(slug);

export function browseSlug(value: string) {
  return value.normalize("NFKD").toLowerCase().replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function sceneGroups(bands: Band[]) {
  const groups = new Map<string, { city: string; region: string; bands: Band[] }>();
  for (const band of bands) {
    const slug = browseSlug(`${band.city}-${band.region}`);
    const group = groups.get(slug);
    if (group) group.bands.push(band);
    else groups.set(slug, { city: band.city, region: band.region, bands: [band] });
  }
  return [...groups].map(([slug, group]) => ({ slug, ...group }))
    .sort((left, right) => left.city.localeCompare(right.city) || left.region.localeCompare(right.region));
}

export function genreGroups(bands: Band[]) {
  const groups = new Map<string, { name: string; bands: Band[] }>();
  for (const band of bands) {
    const slug = browseSlug(band.genre);
    const group = groups.get(slug);
    if (group) group.bands.push(band);
    else groups.set(slug, { name: band.genre, bands: [band] });
  }
  return [...groups].map(([slug, group]) => ({ slug, ...group }))
    .sort((left, right) => left.name.localeCompare(right.name));
}
