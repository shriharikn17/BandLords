import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import { createApp } from "../api/app";
import { demoCatalogue } from "../api/demo-catalogue";
import { buildHome } from "../api/home";
import { getBand, getGig, getMerch } from "../catalogue/client";
import { readCatalogueFilters } from "../catalogue/filters";
import { readMerchFilters } from "../catalogue/merch";
import { listeningLink } from "../catalogue/metadata";
import { genreGroups, sceneGroups } from "../catalogue/browse";
import { gigDay, gigLink, type GigDetail, type GigSchedule } from "../catalogue/gigs";
import type { Archive, Discovery, Home, ReleaseDetail, TrackDetail } from "../catalogue/types";

const app = createApp(demoCatalogue, true);
let server: ReturnType<typeof app.listen>;
let baseUrl: string;

before(async () => {
  server = app.listen(0, "127.0.0.1");
  await new Promise<void>((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

after(async () => {
  if (server?.listening) await new Promise<void>((resolve) => server.close(() => resolve()));
});

test("a region and text query can narrow the public archive", async () => {
  const result = await fetch(`${baseUrl}/api/archive?q=metal&region=Karnataka`);
  assert.equal(result.headers.get("x-robots-tag"), "noindex, nofollow");
  const archive = await result.json() as Archive;
  assert.deepEqual(archive.bands.map(({ slug }) => slug), ["basalt-veil"]);
  assert.deepEqual(archive.cities, ["Bengaluru"]);
});

test("catalogue filters ignore repeated values, cap text and preserve a zero price", async (t) => {
  assert.deepEqual(readCatalogueFilters({ q: " " + "x".repeat(121), city: ["Kochi"], region: "  " }), {
    q: "x".repeat(120), city: undefined, region: undefined
  });
  t.mock.method(globalThis, "fetch", async (url: URL) => {
    assert.equal(url.search, "?max=0");
    return Response.json({ demo: true, items: [] });
  });
  await getMerch(readMerchFilters({ max: "0", genre: " " }));
});

test("dot segments never reach the catalogue API", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", async () => Response.json({}));
  assert.equal(await getBand(".."), null);
  assert.equal(await getGig("."), null);
  assert.equal(fetch.mock.callCount(), 0);
});

test("Home links the demo daily picks to the archive and flags them as fictional", async () => {
  const response = await fetch(`${baseUrl}/api/home`);
  assert.equal(response.headers.get("x-robots-tag"), "noindex, nofollow");
  const home = await response.json() as Home & { demo: boolean };
  assert.equal(home.demo, true);
  assert.equal(home.featuredBand?.slug, "basalt-veil");
  assert.equal(home.featuredSong?.release.slug, "fault-lines");
  assert.equal(home.featuredSong?.track.slug, "quarry-floor");
  assert.ok(home.cities.includes("Kochi"));
});

test("discovery searches releases and canonical tracks within the selected scene", async () => {
  const load = async (query: string) => {
    const response = await fetch(`${baseUrl}/api/discover?${query}`);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("x-robots-tag"), "noindex, nofollow");
    return await response.json() as Discovery;
  };

  const matches = await load("q=%20FAULT%20&city=Bengaluru&region=Karnataka");
  assert.deepEqual(matches.bands, []);
  assert.deepEqual(matches.releases.map(({ slug }) => slug), ["fault-lines", "after-the-fault"]);
  assert.deepEqual(matches.tracks.map(({ slug }) => slug), ["fault-line"]);

  const outside = await load("q=fault&city=Kochi");
  assert.deepEqual(outside.releases, []);
  assert.deepEqual(outside.tracks, []);

  const browse = await load("city=Kochi");
  assert.deepEqual(browse.bands.map(({ slug }) => slug), ["tidal-static"]);
  assert.deepEqual(browse.releases, []);
  assert.deepEqual(browse.tracks, []);
});

test("guest band rotation follows midnight in India", async () => {
  const before = await buildHome(demoCatalogue, false, new Date("2026-12-13T18:29:59Z"));
  const justAfter = await buildHome(demoCatalogue, false, new Date("2026-12-13T18:30:00Z"));
  const later = await buildHome(demoCatalogue, false, new Date("2026-12-14T09:00:00Z"));
  assert.notEqual(before.featuredBand?.slug, justAfter.featuredBand?.slug);
  assert.equal(justAfter.featuredBand?.slug, later.featuredBand?.slug);
  assert.equal(before.featuredSong, null);
});

test("one canonical track retains its position on each release", async () => {
  const release = await fetch(`${baseUrl}/api/releases/fault-lines`).then((response) => response.json()) as { record: ReleaseDetail };
  assert.deepEqual(release.record.tracks.map(({ position, slug }) => [position, slug]), [[1, "quarry-floor"], [2, "fault-line"]]);

  const track = await fetch(`${baseUrl}/api/tracks/fault-line`).then((response) => response.json()) as { record: TrackDetail };
  assert.deepEqual(track.record.appearances.map(({ slug, position }) => [slug, position]), [["fault-lines", 2], ["after-the-fault", 1]]);
});

test("unknown archive records return a 404", async () => {
  const response = await fetch(`${baseUrl}/api/bands/missing`);
  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), { error: "not_found" });
});

test("the gig calendar filters by scene and keeps cancelled gigs accessible by their original slug", async () => {
  const upcoming = await fetch(`${baseUrl}/api/gigs`);
  assert.equal(upcoming.headers.get("x-robots-tag"), "noindex, nofollow");
  const calendar = await upcoming.json() as GigSchedule;
  assert.deepEqual(calendar.gigs.map(({ slug }) => slug), ["amplifier-night", "after-the-monsoon", "highland-heavy"]);

  const current = calendar.gigs[0];
  const date = gigDay(current.startsAt!);
  const filtered = await fetch(`${baseUrl}/api/gigs?city=Bengaluru&region=Karnataka&genre=Post-rock&band=tidal-static&from=${date}&to=${date}`);
  assert.deepEqual(((await filtered.json()) as GigSchedule).gigs.map(({ slug }) => slug), [current.slug]);

  const cancelled = await fetch(`${baseUrl}/api/gigs/low-end-social`);
  assert.equal(cancelled.status, 200);
  assert.equal(((await cancelled.json()) as { record: GigDetail }).record.status, "Cancelled");
  const history = await fetch(`${baseUrl}/api/gigs?band=basalt-veil&history=1`);
  assert.deepEqual(((await history.json()) as GigSchedule).gigs.map(({ slug }) => slug), ["low-end-social", "amplifier-night"]);

  const competition = await demoCatalogue.gig("highland-heavy");
  assert.ok(competition?.applicationDeadline);
  assert.ok(competition.applicationDeadline < competition.startsAt!);
  const invalid = await fetch(`${baseUrl}/api/gigs?from=2026-12-20&to=2026-12-19`);
  assert.equal(invalid.status, 400);
  assert.equal((await fetch(`${baseUrl}/api/gigs/missing`)).status, 404);
});

test("scene and genre pages derive their links from published bands", async () => {
  const { bands } = await demoCatalogue.archive({});
  const scenes = sceneGroups(bands);
  const genres = genreGroups(bands);
  assert.deepEqual(scenes.map(({ slug }) => slug), [
    "bengaluru-karnataka", "kochi-kerala", "shillong-meghalaya"
  ]);
  assert.deepEqual(genres.map(({ slug }) => slug), ["doom-metal", "post-rock", "progressive-metal"]);
  assert.deepEqual(scenes.find(({ city }) => city === "Kochi")?.bands.map(({ slug }) => slug), ["tidal-static"]);
});

test("gig dates use midnight in India and links require HTTPS", () => {
  assert.equal(gigDay("2026-12-13T18:29:59Z"), "2026-12-13");
  assert.equal(gigDay("2026-12-13T18:30:00Z"), "2026-12-14");
  assert.equal(gigLink("https://example.com/tickets"), "https://example.com/tickets");
  assert.equal(gigLink("javascript:alert(1)"), null);
  assert.equal(gigLink("https://identity@example.com/tickets"), null);
});

test("listening links only accept the supported HTTPS track and video URLs", () => {
  assert.equal(listeningLink("https://open.spotify.com/track/Example01", "spotify"), "https://open.spotify.com/track/Example01");
  assert.equal(listeningLink("https://youtu.be/AAAAAAAAAAA", "youtube"), "https://youtu.be/AAAAAAAAAAA");
  assert.equal(listeningLink("https://open.spotify.com.example/track/Example01", "spotify"), null);
  assert.equal(listeningLink("https://www.youtube.com/redirect?q=https://example.com", "youtube"), null);
});

test("IST date-only events, sales and schedule are independent", async () => {
  const { gigActions, gigWhen, readGigFilters } = await import("../catalogue/gigs");
  const today = new Date("2027-01-01T19:00:00Z");
  const event: GigDetail = {
    ...(await demoCatalogue.gig("amplifier-night"))!, startsAt: null, localDate: "2027-01-02",
    sales: "Available", checkedAt: today.toISOString(), revision: "1",
    sourceUrl: "https://in.bookmyshow.com/events/example/et123",
    ticketUrl: "https://in.bookmyshow.com/events/example/et123"
  };
  assert.doesNotMatch(gigWhen(event), /IST|00:/);
  assert.equal(gigActions(event, today).tickets, true);
  assert.equal(gigActions({ ...event, startsAt: today.toISOString() }, today).tickets, false);
  for (const status of ["Cancelled", "Postponed", "Completed"] as const) {
    assert.deepEqual(gigActions({ ...event, status }, today), { upcoming: false, tickets: false });
  }
  assert.deepEqual(gigActions({ ...event, sales: "Sold out" }, today), { upcoming: true, tickets: false });
  assert.equal(gigActions({ ...event, dispute: "Time uncertain" }, today).tickets, false);
  assert.equal(gigActions({ ...event, ticketUrl: "https://in.bookmyshow.com.evil.test/events/test" }, today).tickets, false);
  assert.equal(gigActions({ ...event, checkedAt: "2026-12-20T00:00:00Z" }, today).tickets, false);
  const weekend = readGigFilters({ when: "weekend" }, today);
  assert.deepEqual([weekend.from, weekend.to], ["2027-01-02", "2027-01-03"]);
});
