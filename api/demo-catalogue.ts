import type { Band, Catalogue, Placement, Release, Track } from "../catalogue/types";
import { demoMerch } from "./merch";
import { demoGigs, listGigs } from "./demo-gigs";

const bands: Band[] = [
  {
    slug: "basalt-veil", name: "Basalt Veil", city: "Bengaluru", region: "Karnataka",
    genre: "Progressive metal", formed: 2021, artwork: "/art/fault-lines.webp",
    biography: "Basalt Veil is a fictional Bengaluru progressive metal band. Its demo discography follows a theme of stone, pressure, and erosion."
  },
  {
    slug: "tidal-static", name: "Tidal Static", city: "Kochi", region: "Kerala",
    genre: "Post-rock", formed: 2022, artwork: null,
    biography: "Tidal Static is a fictional Kochi post-rock band with an instrumental sound built around sustained guitars."
  },
  {
    slug: "winter-gallows", name: "Winter Gallows", city: "Shillong", region: "Meghalaya",
    genre: "Doom metal", formed: null, artwork: null,
    biography: "Winter Gallows is a fictional Shillong doom metal band."
  }
];

const releases: Release[] = [
  { slug: "fault-lines", title: "Fault Lines", format: "EP", year: 2025, artwork: "/art/fault-lines.webp" },
  { slug: "after-the-fault", title: "After the Fault", format: "Single", year: 2024, artwork: null }
];

const tracks: Track[] = [
  { slug: "fault-line", title: "Fault Line", durationSeconds: 379, spotifyUrl: null, youtubeUrl: null },
  { slug: "quarry-floor", title: "Quarry Floor", durationSeconds: 294, spotifyUrl: null, youtubeUrl: null }
];

const releaseTracks: Record<string, Placement[]> = {
  "fault-lines": [{ ...tracks[1], disc: 1, position: 1 }, { ...tracks[0], disc: 1, position: 2 }],
  "after-the-fault": [{ ...tracks[0], disc: 1, position: 1 }]
};

export const demoEvents = demoGigs(bands);

export const demoCatalogue: Catalogue = {
  async gigs(filters) {
    return listGigs(demoEvents, filters);
  },
  async gig(slug) {
    return demoEvents.find((event) => event.slug === slug) ?? null;
  },
  ...demoMerch,
  async archive({ q, city, region }) {
    const search = q?.toLowerCase();
    return {
      bands: bands.filter((band) =>
        (!city || band.city === city)
        && (!region || band.region === region)
        && (!search || [band.name, band.genre, band.city, band.region].some((value) => value.toLowerCase().includes(search)))
      ),
      cities: [...new Set(bands.filter((band) => !region || band.region === region).map((band) => band.city))].sort(),
      regions: [...new Set(bands.map((band) => band.region))].sort()
    };
  },
  async searchMusic({ q, city, region }) {
    const recordingBand = bands[0];
    if ((city && recordingBand.city !== city) || (region && recordingBand.region !== region)) {
      return { releases: [], tracks: [] };
    }
    const term = q.toLowerCase();
    return {
      releases: releases.filter(({ title }) => title.toLowerCase().includes(term)),
      tracks: tracks.filter(({ title }) => title.toLowerCase().includes(term))
    };
  },
  async band(slug) {
    const band = bands.find((item) => item.slug === slug);
    return band ? { ...band, releases: slug === "basalt-veil" ? releases : [], trivia: [] } : null;
  },
  async release(slug) {
    const release = releases.find((item) => item.slug === slug);
    return release ? { ...release, bands: [bands[0]], tracks: releaseTracks[slug] } : null;
  },
  async track(slug) {
    const track = tracks.find((item) => item.slug === slug);
    if (!track) return null;
    return {
      ...track,
      appearances: releases.flatMap((release) => releaseTracks[release.slug]
        .filter((item) => item.slug === slug)
        .map(({ disc, position }) => ({ ...release, disc, position })))
    };
  }
};
