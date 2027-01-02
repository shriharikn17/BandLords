import { referenceArtists } from "../catalogue/metadata";
import { dayNumber, gigDay } from "../catalogue/gigs";
import type { Catalogue, Home } from "../catalogue/types";

export async function buildHome(catalogue: Catalogue, demo: boolean, date = new Date()): Promise<Home> {
  const archive = await catalogue.archive({});
  const directory = { references: referenceArtists(archive.bands), bands: archive.bands.slice(0, 4), cities: archive.cities.slice(0, 6) };
  if (!archive.bands.length) return { ...directory, featuredBand: null, featuredSong: null };

  const day = dayNumber(gigDay(date));
  const demoPicks = demo ? archive.bands.filter((band) => band.artwork) : [];
  const reviewed = archive.bands.filter(band => band.gateway);
  const candidates = reviewed.length ? reviewed : demoPicks.length ? demoPicks : archive.bands;
  const featuredBand = candidates[day % candidates.length];
  if (!demo || featuredBand.gateway) return { ...directory, featuredBand, featuredSong: null };
  const band = await catalogue.band(featuredBand.slug);
  const newest = band?.releases[0];
  const release = newest ? await catalogue.release(newest.slug) : null;
  const track = release?.tracks[0];

  return {
    ...directory,
    featuredBand,
    featuredSong: release && track ? {
      track,
      release: { slug: release.slug, title: release.title, artwork: release.artwork, format: release.format, year: release.year }
    } : null
  };
}
