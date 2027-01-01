import assert from "node:assert/strict";
import { test } from "node:test";
import { demoCatalogue, demoEvents } from "../api/demo-catalogue";
import { listGigs } from "../api/demo-gigs";
import { GET as gigSummary } from "../app/api/library/gigs/[slug]/route";
import { GET as merchSummary } from "../app/api/library/_merch/[slug]/route";
import { identities, initialState, type Identity } from "../preview/model";
import { editPreview } from "../preview/mutations";
import { dailyRecommendation } from "../preview/recommendations";
import { createSession, endSession, identityFor } from "../preview/session";

const identity = (id: string): Identity => {
  const person = identities.find((item) => item.id === id);
  assert.ok(person);
  return person;
};

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

test("only a moderator can approve a claim and a second manager cannot replace the first", () => {
  const state = initialState();
  const fan = identity("fan");
  const moderator = identity("moderator");
  const request = { band: "tidal-static", name: "Tidal Static", role: "Guitarist", contact: "fan@example.com", source: "https://example.com" };
  editPreview(state, fan, "claim", form(request));
  const decision = form({ id: state.claims[0].id, decision: "Approved" });
  assert.throws(() => editPreview(state, fan, "review-claim", decision), /Moderator access/);
  editPreview(state, moderator, "review-claim", decision);
  assert.equal(state.bands.find(({ slug }) => slug === "tidal-static")?.manager, fan.id);
  editPreview(state, identity("musician"), "claim", form(request));
  assert.throws(() => editPreview(state, moderator, "review-claim", form({ id: state.claims[0].id, decision: "Approved" })), /already has a manager/);
});

test("long titles retain unique suffixes and older long slugs remain editable and readable", async (t) => {
  const state = initialState();
  const manager = identity("manager");
  const band = "basalt-veil";
  const title = "a".repeat(120);
  editPreview(state, manager, "publish-gig", form({
    band, title, date: "2030-01-01", time: "18:30", source: "https://example.com", venue: "Hall", city: "Kochi", region: "Kerala"
  }));
  editPreview(state, manager, "publish-merch", form({ band, title, category: "Pins", description: "Pin" }));
  const gig = state.gigs![0];
  const merch = state.merch![0];
  for (const item of [gig, merch]) {
    assert.match(item.slug, /^a{111}-[0-9a-f]{8}$/);
    item.slug = title + item.slug.slice(-9);
  }
  editPreview(state, manager, "gig-status", form({ band, id: gig.slug, status: "Cancelled" }));
  editPreview(state, manager, "merch-status", form({ band, id: merch.slug, status: "Sold out" }));
  t.mock.method(globalThis, "fetch", async (url: URL) => {
    const record = [gig, merch].find((item) => url.pathname.endsWith("/" + item.slug));
    return record ? Response.json({ record }) : new Response(null, { status: 404 });
  });
  const request = new Request("http://localhost/");
  const summary = (slug: string) => ({ params: Promise.resolve({ slug }) });
  assert.equal((await (await gigSummary(request, summary(gig.slug))).json()).status, "Cancelled");
  assert.equal((await (await merchSummary(request, summary(merch.slug))).json()).availability, "Sold out");
  assert.equal((await gigSummary(request, summary("../bad"))).status, 400);
});

test("the preview calendar filters and orders published gigs alongside demo gigs", () => {
  const first = demoEvents[0];
  const published = { ...first, slug: "published", startsAt: new Date().toISOString() };
  const events = [...demoEvents, published];
  const filters = { band: "basalt-veil", q: "AMPLIFIER" };
  const { gigs } = listGigs(events, filters);
  assert.deepEqual(gigs.map(({ slug }) => slug), ["published", first.slug]);
  assert.equal("lineup" in gigs[0], false);
  published.status = "Cancelled";
  assert.deepEqual(listGigs(events, filters).gigs.map(({ slug }) => slug), [first.slug]);
  assert.equal(listGigs(events, { ...filters, history: "1" }).gigs.length, 2);
});

test("recruitment consent is restricted to shortlisted participants", () => {
  const state = initialState();
  const musician = identity("musician");
  const manager = identity("manager");
  editPreview(state, musician, "apply", form({ id: "basalt-bassist", note: "Available on weekends" }));
  const id = state.applications[0].id;
  assert.throws(() => editPreview(state, musician, "consent", form({ id, contact: "musician@example.com" })), /after shortlisting/);
  editPreview(state, manager, "shortlist", form({ id }));
  assert.throws(() => editPreview(state, identity("fan"), "consent", form({ id, contact: "fan@example.com" })), /restricted/);
  editPreview(state, musician, "consent", form({ id, contact: "musician@example.com" }));
  editPreview(state, manager, "consent", form({ id, contact: "manager@example.com" }));
  assert.equal(state.applications[0].ownerContact, "manager@example.com");
  editPreview(state, musician, "consent", form({ id }));
  assert.equal(state.applications[0].applicantContact, "");
});

test("HQ access can be revoked and setlist reordering preserves notes", () => {
  const state = initialState();
  const musician = identity("musician");
  const manager = identity("manager");
  const band = "basalt-veil";
  assert.throws(() => editPreview(state, musician, "setlist", form({ band, title: "Demo", songs: "One" })), /restricted/);
  editPreview(state, manager, "invite", form({ band, person: musician.id }));
  editPreview(state, musician, "setlist", form({ band, title: "Demo", songs: "One\nTwo", notes: "Quiet intro" }));
  const item = state.workspaces[band].setlists[0];
  editPreview(state, musician, "setlist", form({ band, id: item.id, title: "Demo", songs: "Two\nOne" }));
  assert.equal(item.notes, "Quiet intro");
  editPreview(state, manager, "revoke", form({ band, person: musician.id }));
  assert.throws(() => editPreview(state, musician, "setlist", form({ band, id: item.id, title: "Demo", songs: "One" })), /restricted/);
});

test("preview session tokens can be revoked, and local preference influences daily recommendations", async () => {
  const state = initialState();
  const token = createSession(state, "fan");
  assert.equal(identityFor(state, token)?.id, "fan");
  endSession(state, token);
  assert.equal(identityFor(state, token), null);

  const { bands } = await demoCatalogue.archive({});
  const tastes = { city: "Kochi", genres: "Doom metal", artists: "", localFirst: true };
  const pick = dailyRecommendation(bands, tastes, "2026-12-13");
  assert.equal(pick?.band.slug, "tidal-static");
  assert.equal(pick?.reason, "From your scene in Kochi");
  assert.deepEqual(dailyRecommendation([...bands].reverse(), tastes, "2026-12-13"), pick);
});

test("merch catalogue combines band, region, genre, and price filters", async () => {
  const result = await demoCatalogue.merch({ band: "basalt-veil", region: "Karnataka", genre: "Progressive metal", max: 650 });
  assert.deepEqual(result.items.map(({ slug }) => slug), ["fault-lines-cd"]);
  assert.deepEqual((await demoCatalogue.merch({ max: 0 })).items, []);
});

test("approved biography corrections retain the prior value and evidence", () => {
  const state = initialState();
  editPreview(state, identity("fan"), "correction", form({
    target: "basalt-veil", biography: "A revised biography.", reason: "The old description is outdated.",
    source: "https://example.com/source"
  }));
  const report = state.reports[0];
  assert.equal(state.revisions?.length ?? 0, 0);
  editPreview(state, identity("moderator"), "review-report", form({
    id: report.id, decision: "approve", currentBiography: "The original biography."
  }));
  assert.equal(report.status, "Resolved");
  assert.deepEqual(state.revisions?.map(({ band, previous, current, source }) => ({ band, previous, current, source })), [{
    band: "basalt-veil", previous: "The original biography.", current: "A revised biography.",
    source: "https://example.com/source"
  }]);
  assert.throws(() => editPreview(state, identity("moderator"), "review-report", form({
    id: report.id, decision: "approve", currentBiography: "The original biography."
  })), /no longer pending/);
});

test("a sourced band fact stays private until a moderator approves it", () => {
  const state = initialState();
  editPreview(state, identity("fan"), "trivia", form({
    target: "basalt-veil", fact: "The band rehearsed in a quarry.", source: "https://example.com/interview"
  }));
  const report = state.reports[0];
  assert.equal(state.trivia?.length ?? 0, 0);
  assert.throws(() => editPreview(state, identity("fan"), "review-report", form({
    id: report.id, decision: "approve"
  })), /Moderator access/);
  editPreview(state, identity("moderator"), "review-report", form({ id: report.id, decision: "approve" }));
  assert.equal(report.status, "Resolved");
  assert.deepEqual(state.trivia?.map(({ band, fact, sourceUrl }) => ({ band, fact, sourceUrl })), [{
    band: "basalt-veil", fact: "The band rehearsed in a quarry.", sourceUrl: "https://example.com/interview"
  }]);
});
