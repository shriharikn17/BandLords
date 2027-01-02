import assert from "node:assert/strict";
import { test } from "node:test";

// Run against a Next dev or start instance backed by the Express demo catalogue.
const base = process.env.BANDLORDS_ROUTE_TEST_URL ?? "";
assert.ok(base, "Set BANDLORDS_ROUTE_TEST_URL to the Next.js fixture server before running integration tests.");

const details = [
  "/bands/basalt-veil", "/releases/fault-lines", "/tracks/fault-line",
  "/scenes/bengaluru-karnataka", "/genres/progressive-metal", "/gigs/feedback-room"
];
const deferred = [
  "/merch", "/merch/coming-soon", "/merch/example", "/api/library/merch/old-shirt", "/musicians", "/musicians/musician",
  "/musicians/listings/basalt-bassist", "/account", "/settings", "/community", "/contribute",
  "/host-your-band", "/artist-portal", "/band-hq", "/moderation"
];

async function request(path: string, status = 200, init?: RequestInit) {
  const response = await fetch(new URL(path, base), {
    redirect: "manual", signal: AbortSignal.timeout(60_000), ...init
  });
  const body = await response.text();
  assert.equal(response.status, status, path);
  return { body, location: response.headers.get("location") };
}

test("The browser favicon is served as an ICO image", async () => {
  const response = await fetch(new URL("/favicon.ico", base));
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^image\/(?:x-icon|vnd\.microsoft\.icon)\b/);
  const icon = Buffer.from(await response.arrayBuffer());
  assert.equal(icon.readUInt32LE(0), 0x00010000);
  assert.ok(icon.readUInt16LE(4) > 0);
  assert.ok(icon.length > 22);
});

test("guest discovery shows reviewed reasons without preloading an embed", async () => {
  for (const path of ["/", "/explore", "/bands/basalt-veil"]) {
    const { body } = await request(path);
    assert.match(body, /Fixture (rhythm|melody|tempo)/, path);
    assert.ok(body.includes("Save band"), path);
    assert.doesNotMatch(body, /<iframe|<script[^>]+youtube/i);
  }
});

test("related bands use reviewed reasons and Spotify offers a manual cue", async () => {
  const related = await request("/bands/basalt-veil");
  assert.match(related.body, /Fixture melody/);
  assert.doesNotMatch(related.body, /Fixture tempo/);
  const spotify = await request("/bands/winter-gallows");
  assert.match(spotify.body, /Listen from 1:15/);
  assert.doesNotMatch(spotify.body, /Play on YouTube/);
  const sparse = await request("/bands/sparse");
  assert.match(sparse.body, /Save band/);
  assert.match(sparse.body, /No releases are listed/);
  assert.doesNotMatch(sparse.body, /Play on YouTube/);
});

test("the six editorial matches link straight to their Bandcamp track pages", async () => {
  const home = await request("/");
  const explore = await request("/explore");
  const pairs = [
    ["Avial", "motherjane/mahabali", "eettillam/kalapam-chaos"],
    ["Bloodywood", "dymbur/u-tirot-sing-feat-desmond-rimaki-sunn", "mokshtheband/shiv-tandav-stotram"],
    ["Kryptos", "againstevil/speedbreaker", "awakeningrecordscn/necromancers"]
  ];
  for (const [reference, ...tracks] of pairs) {
    const path = "/explore?reference=" + reference;
    assert.ok(home.body.includes(path));
    assert.ok(explore.body.includes(path));
    const result = await request(path);
    const links = [...result.body.matchAll(/href="(https:\/\/[^"]+\.bandcamp\.com\/track\/[^"]+)"/g)];
    assert.deepEqual(links.map(match => match[1]), tracks.map(track => "https://" + track.replace("/", ".bandcamp.com/track/")));
    assert.doesNotMatch(result.body, /<iframe|Play on YouTube|Mark as Heard|No matches/);
    const filtered = await request(path + "&city=Kochi");
    assert.doesNotMatch(filtered.body, /bandcamp.com/);
  }
});

test("reference links respect location and stale revisions cannot start a player", async () => {
  const result = await request("/explore?reference=Fixture%20Artist&city=Bangalore");
  assert.match(result.body, /Fixture rhythm/);
  assert.doesNotMatch(result.body, /Fixture melody|Fixture tempo/);
  await request("/api/gateway/basalt-veil?revision=old", 404);
  await request("/api/gateway/basalt-veil", 404);
  await request("/api/gateway/basalt-veil?revision=old&open=1", 404);
  const open = await request("/api/gateway/basalt-veil?revision=1&open=1", 307);
  assert.equal(open.location, "https://youtu.be/Fixture0001");
  const current = await request("/api/gateway/basalt-veil?revision=1");
  assert.equal(JSON.parse(current.body).cue, 42);
});

test("Explore renders public discovery without preview profiles", async () => {
  const { body } = await request("/explore");
  assert.ok(body.includes('href="/bands/basalt-veil"'));
  assert.ok(body.includes('action="/explore"'));
  const search = await request("/explore?q=Reva%20Sen");
  assert.equal(search.body.match(/musician-results|href="\/musicians\//)?.[0], undefined);
});

for (const legacy of ["/discover", "/archives"]) {
  test(legacy + " temporarily redirects with decoded filters intact", async () => {
    for (const query of ["", "?q=R%26B%20%2B%20%E0%A4%B0&city=New%20Delhi&region=Jammu%20%26%20Kashmir"]) {
      const { location } = await request(legacy + query, 307);
      assert.ok(location);
      const target = new URL(location, base);
      assert.equal(target.pathname, "/explore");
      assert.deepEqual([...target.searchParams], [...new URLSearchParams(query)]);
    }
  });
}

test("Archive bookmarks retain the filtered bands alongside music matches", async () => {
  const { location } = await request("/archives?q=%61&city=Bengaluru&region=Karnataka", 307);
  assert.ok(location);
  const { body } = await request(location);
  assert.ok(body.includes('href="/bands/basalt-veil"'));
  assert.equal(body.match(/href="\/bands\/(tidal-static|winter-gallows)"/)?.[0], undefined);
  assert.ok(body.includes('href="/releases/fault-lines"'));
  assert.ok(body.includes('href="/tracks/fault-line"'));
  for (const filter of ["city=Kochi", "region=Kerala"]) {
    const filtered = await request("/explore?q=a&" + filter);
    assert.ok(!filtered.body.includes('href="/bands/basalt-veil"'));
  }
});

for (const path of ["/", "/explore", "/library", "/scenes", "/genres", "/gigs", ...details]) {
  test(path + " exposes only current public navigation", async () => {
    const { body } = await request(path);
    assert.ok(body.includes('href="/explore"'), "Missing Explore link");
    const inactive = body.match(/(?:href|action)="\/(?:discover|archives|merch|musicians|account|settings|community|contribute|host-your-band|artist-portal|band-hq|moderation)(?:[/?"])/);
    assert.equal(inactive?.[0], undefined, "Found a legacy or deferred link");
  });
}

for (const path of deferred) {
  test(path + " is unavailable", async () => {
    await request(path, 404);
  });
}

test("Preview visits are disabled even with a same-origin request", async () => {
  await request("/api/preview/visit?band=basalt-veil", 404, {
    method: "POST", headers: { "sec-fetch-site": "same-origin" }
  });
});

for (const path of details) {
  const section = path.split("/")[1];
  test(section + " rejects missing records and invalid slugs", async () => {
    await request("/" + section + "/missing-record", 404);
    await request("/" + section + "/bad%2Fslug", 404);
    await request("/" + section + "/bad%00slug", 404);
  });
}

test("Legacy Library still loads and resolves saved gigs", async () => {
  const { body } = await request("/library");
  assert.ok(body.includes("My library"));
  const gig = await request("/api/library/gigs/feedback-room");
  assert.equal(JSON.parse(gig.body).city, "Kochi");
  await request("/api/library/gigs/bad%2Fslug", 400);
  await request("/api/library/gigs/missing-record", 404);
});

test("curator data stays private and guest reports fail closed without a review database", async () => {
  const { body } = await request("/admin");
  assert.match(body, /Curator sign in/);
  assert.doesNotMatch(body, /Review queue/);
  const form = { method: "POST", headers: { origin: base }, body: new URLSearchParams({ action: "publish" }) };
  await request("/api/admin", 403, form);
  await request("/api/admin", 403, { ...form, headers: { origin: "https://evil.example" } });
  const admin = await fetch(new URL("/admin", base));
  assert.match(admin.headers.get("cache-control") ?? "", /no-store/);
  assert.match(admin.headers.get("content-security-policy") ?? "", /frame-ancestors 'none'/);
  await request("/api/admin", 405);
  await request("/api/submit", 403, { ...form, headers: { origin: "https://evil.example" } });
  const submit = await request("/submit?kind=playback&target=fault-line");
  assert.match(submit.body, /fault-line/);
  await request("/api/submit", 503, form);
});

test("reviewed entry works without audio and stale ticket links fail closed", async () => {
  const { body } = await request("/gigs/highland-heavy");
  assert.match(body, /0 of 1 playable/);
  assert.match(body, /Official tickets/);
  assert.match(body, /Official event source/);
  assert.doesNotMatch(body, /Play on YouTube|<time dateTime="[^"]*T[^"]*">[^<]*00:00/);
  const ticket = await request("/api/gigs/amplifier-night/tickets?revision=1", 307);
  assert.equal(ticket.location, "https://in.bookmyshow.com/events/fixture/et123");
  await request("/api/gigs/amplifier-night/tickets?revision=2", 404);
  await request("/api/gigs/low-end-social/tickets?revision=1", 404);
  const cancelled = await request("/gigs/low-end-social");
  assert.match(cancelled.body, /Official event source/);
  assert.doesNotMatch(cancelled.body, /Official tickets|>Going<|Save show/);
});
