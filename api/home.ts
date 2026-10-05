import { listeningLink } from "../catalogue/metadata";
import type { Catalogue, Home } from "../catalogue/types";

const indiaDate = new Intl.DateTimeFormat("en", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "numeric",
  day: "numeric"
});

export async function buildHome(catalogue: Catalogue, demo: boolean, date = new Date()): Promise<Home> {
  const archive = await catalogue.archive({});
  const directory = { bands: archive.bands.slice(0, 4), cities: archive.cities.slice(0, 6) };
  if (!archive.bands.length) return { ...directory, featuredBand: null, featuredSong: null };

  const parts = Object.fromEntries(indiaDate.formatToParts(date).map(({ type, value }) => [type, Number(value)]));
  const day = Math.floor(Date.UTC(parts.year, parts.month - 1, parts.day) / 86_400_000);
  const demoPicks = demo ? archive.bands.filter((band) => band.artwork) : [];
  const candidates = demoPicks.length ? demoPicks : archive.bands;
  const featuredBand = candidates[day % candidates.length];
  const band = await catalogue.band(featuredBand.slug);
  const newest = band?.releases[0];
  const release = newest ? await catalogue.release(newest.slug) : null;
  const track = release?.tracks.find((item) =>
    demo || listeningLink(item.spotifyUrl, "spotify") || listeningLink(item.youtubeUrl, "youtube")
  );

  return {
    ...directory,
    featuredBand,
    featuredSong: release && track ? {
      track,
      release: { slug: release.slug, title: release.title, artwork: release.artwork, format: release.format, year: release.year }
    } : null
  };
}
