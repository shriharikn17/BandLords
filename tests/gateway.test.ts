import assert from "node:assert/strict";
import { test } from "node:test";
import { gatewaySource } from "../catalogue/metadata";
import { buildHome } from "../api/home";
import { demoCatalogue } from "../api/demo-catalogue";

test("only canonical reviewed provider destinations can open a player", () => {
  const url = "https://www.youtube.com/watch?v=Fixture0001";
  assert.deepEqual(gatewaySource(url), { provider: "YouTube", videoId: "Fixture0001" });
  assert.deepEqual(gatewaySource("https://youtu.be/Fixture0001"), gatewaySource(url));
  assert.deepEqual(gatewaySource("https://open.spotify.com/track/Fixture"), { provider: "Spotify" });
  for (const invalid of [url + "&v=Fixture0002", url + "#fragment", url.replace("www.", "user@"),
    "http://youtu.be/Fixture0001", "https://youtu.be.evil.org/Fixture0001"]) {
    assert.equal(gatewaySource(invalid), null);
  }
});

test("only demos feature songs without a reviewed introduction", async () => {
  const archive = await demoCatalogue.archive({});
  const catalogue = {
    ...demoCatalogue,
    archive: async () => ({ ...archive, bands: [archive.bands[0]] }),
    release: async (slug: string) => {
      const release = await demoCatalogue.release(slug);
      if (release) release.tracks = release.tracks.map(track => ({ ...track, youtubeUrl: "https://youtu.be/Fixture0001" }));
      return release;
    }
  };
  const home = await buildHome(catalogue, false, new Date("2026-12-14T09:00:00Z"));
  assert.equal(home.featuredSong, null);
  assert.deepEqual(home.references, []);
});

test("Home prefers a reviewed default and never promotes an unreviewed song", async () => {
  const archive = await demoCatalogue.archive({});
  const gateway = { revision: "1", title: "Fixture", slug: "track", version: "live",
    url: "https://youtu.be/Fixture0001", reason: "Reason", cue: 30, reference: "Example", characteristic: "Riffs" };
  const catalogue = { ...demoCatalogue, archive: async () => ({
    ...archive, bands: archive.bands.map((band, i) => i === 1 ? { ...band, gateway } : band)
  }) };
  const home = await buildHome(catalogue, false);
  assert.deepEqual(home.featuredBand?.gateway, gateway);
  assert.deepEqual(home.references, ["Example"]);
  assert.equal(home.featuredSong, null);
});
