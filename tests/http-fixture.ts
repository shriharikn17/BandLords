import { createApp } from "../api/app";
import { previewCatalogue } from "../api/preview-catalogue";
import type { Catalogue, Gateway } from "../catalogue/types";

// Synthetic URLs for intercepted browser requests only.
const gateways: Record<string, Gateway> = {
  "basalt-veil": { revision: "1", slug: "fault-line", title: "Fault Line", version: "Studio",
    url: "https://youtu.be/Fixture0001", cue: 42, reason: "Fixture rhythm", reference: "Fixture Artist", characteristic: "Groove" },
  "tidal-static": { revision: "2", slug: "tidal", title: "Tidal", version: "Live",
    url: "https://www.youtube.com/watch?v=Fixture0002", cue: null, reason: "Fixture melody", reference: "Fixture Artist", characteristic: "Melody" },
  "winter-gallows": { revision: "3", slug: "winter", title: "Winter", version: "Studio",
    url: "https://open.spotify.com/track/Fixture", cue: 75, reason: "Fixture tempo", reference: null, characteristic: null }
};

const fixture: Catalogue = {
  ...previewCatalogue,
  async gig(slug) {
    const gig = await previewCatalogue.gig(slug);
    if (!gig || !["amplifier-night", "highland-heavy", "low-end-social"].includes(slug)) return gig;
    const sourceUrl = "https://in.bookmyshow.com/events/fixture/et123";
    return {
      ...gig, revision: "1", checkedAt: new Date().toISOString(), sales: "Available", order: "Poster",
      sourceUrl, ticketUrl: sourceUrl, organiser: "Fixture organiser", admission: "Paid", price: "₹500",
      ...(slug === "amplifier-night" ? {
        lineup: [...gig.lineup.map(act => ({ ...act, gateway: gateways[act.slug!] })),
          { name: "Opening act", slug: null }, { name: "Guest act", slug: null }]
      } : { localDate: gig.startsAt!.slice(0, 10), startsAt: null })
    };
  },
  async archive(filters) {
    const result = await previewCatalogue.archive(filters);
    return { ...result, bands: result.bands.map(band => ({ ...band, gateway: gateways[band.slug] })) };
  },
  async band(slug) {
    if (slug === "sparse") {
      return { slug, name: "Sparse fixture", city: "Kochi", region: "Kerala", genre: "Rock",
        formed: null, artwork: null, biography: null, releases: [], trivia: [] };
    }
    const band = await previewCatalogue.band(slug);
    return band && { ...band, gateway: gateways[slug] };
  }
};
createApp(fixture, true).listen(Number(process.env.API_PORT), "127.0.0.1");
