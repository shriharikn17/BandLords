import { gigDay, type Gig } from "../catalogue/gigs";
import type { Band, Catalogue } from "../catalogue/types";
import { readPreview } from "../preview/store";
import { demoCatalogue } from "./demo-catalogue";
import { listMerch } from "./merch";

function publicBand(band: ReturnType<typeof readPreview>["bands"][number]): Band {
  const { slug, name, city, region, genre, biography } = band;
  return { slug, name, city, region, genre, biography: biography || null, artwork: null, formed: null };
}

export const previewCatalogue: Catalogue = {
  ...demoCatalogue,
  async archive(filters) {
    const original = await demoCatalogue.archive(filters);
    const { q, city, region } = filters;
    const state = readPreview();
    const created = state.bands.filter((band) => band.created);
    const term = q?.toLowerCase();
    const matches = created.filter((band) => (!city || city === band.city) && (!region || region === band.region)
      && (!term || [band.name, band.city, band.region, band.genre].some((value) => value.toLowerCase().includes(term))));
    return {
      bands: [...original.bands, ...matches.map(publicBand)].sort((a, b) => a.name.localeCompare(b.name)),
      cities: merge(original.cities, created.filter((band) => !region || region === band.region).map((band) => band.city)),
      regions: merge(original.regions, created.map((band) => band.region))
    };
  },
  async band(slug) {
    const original = await demoCatalogue.band(slug);
    const state = readPreview();
    const managed = state.bands.find((band) => band.slug === slug);
    if (!original && !managed?.created) return null;
    const base = original ?? { ...publicBand(managed!), releases: [], trivia: [] };
    const releases = (state.releases ?? []).filter((item) => item.band === slug).map(({ record }) => record);
    const approvedBiography = state.revisions?.find((item) => item.band === slug)?.current;
    return {
      ...base, biography: approvedBiography ?? (managed?.biography || base.biography), releases: [...releases, ...base.releases],
      trivia: [...base.trivia, ...(state.trivia ?? []).filter((item) => item.band === slug)
        .map(({ id, fact, sourceUrl }) => ({ id, fact, sourceUrl }))],
      lineup: managed?.members, claimed: Boolean(managed)
    };
  },
  async release(slug) {
    const item = readPreview().releases?.find(({ record }) => record.slug === slug);
    if (!item) return demoCatalogue.release(slug);
    const band = await previewCatalogue.band(item.band);
    return { ...item.record, bands: band ? [band] : [] };
  },
  async track(slug) {
    for (const { record } of readPreview().releases ?? []) {
      const track = record.tracks.find((entry) => entry.slug === slug);
      if (track) return { ...track, appearances: [{ ...record, disc: track.disc, position: track.position }] };
    }
    return demoCatalogue.track(slug);
  },
  async searchMusic(filters) {
    const original = await demoCatalogue.searchMusic(filters);
    const archive = await previewCatalogue.archive({ city: filters.city, region: filters.region });
    const bands = new Set(archive.bands.map(({ slug }) => slug));
    const releases = (readPreview().releases ?? []).filter((item) => bands.has(item.band)).map(({ record }) => record);
    const q = filters.q.toLowerCase();
    return {
      releases: [...original.releases, ...releases.filter(({ title }) => title.toLowerCase().includes(q))],
      tracks: [...original.tracks, ...releases.flatMap(({ tracks }) => tracks.filter(({ title }) => title.toLowerCase().includes(q)))]
    };
  },
  async gigs(filters) {
    const original = await demoCatalogue.gigs(filters);
    const { q, band, city, region, genre, from, to, history } = filters;
    const published = readPreview().gigs ?? [];
    const today = gigDay(new Date());
    const extra: Gig[] = published.filter((event) => {
      const day = gigDay(event.startsAt);
      return (history || (day >= today && event.status !== "Cancelled"))
        && (!q || event.title.toLowerCase().includes(q.toLowerCase()))
        && (!band || event.lineup.some(({ slug }) => slug === band))
        && (!city || event.city === city) && (!region || event.region === region)
        && (!genre || event.genres.includes(genre)) && (!from || day >= from) && (!to || day <= to);
    }).map(({ slug, title, kind, startsAt, venue, city, region, genres, status }) =>
      ({ slug, title, kind, startsAt, venue, city, region, genres, status }));
    return {
      gigs: [...original.gigs, ...extra].sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
      cities: merge(original.cities, published.flatMap((event) => event.city && (!region || event.region === region) ? [event.city] : [])),
      regions: merge(original.regions, published.map((event) => event.region)),
      genres: merge(original.genres, published.flatMap((event) => event.genres))
    };
  },
  async gig(slug) {
    return readPreview().gigs?.find((event) => event.slug === slug) ?? demoCatalogue.gig(slug);
  },
  async merch(filters) {
    const items = (await demoCatalogue.merch({})).items;
    return listMerch([...items, ...(readPreview().merch ?? [])], filters);
  },
  async merchItem(slug) {
    return readPreview().merch?.find((item) => item.slug === slug) ?? demoCatalogue.merchItem(slug);
  }
};

function merge(left: string[], right: string[]) {
  return [...new Set([...left, ...right])].sort();
}
