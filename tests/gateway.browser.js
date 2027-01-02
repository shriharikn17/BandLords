import { test } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";

const origin = process.env.BANDLORDS_ROUTE_TEST_URL;
const sdk = `
  window.YT = { Player: class {
    constructor(element, options) {
      const frame = document.createElement("iframe");
      frame.title = options.videoId;
      frame.srcdoc = "Fixture";
      element.replaceWith(frame);
      window.options = options;
      this.frame = frame;
      options.events.onReady();
    }
    destroy() { this.frame.remove(); }
  }};
  window.onYouTubeIframeAPIReady();
`;

for (const width of [360, 1280]) {
  test(`guest reference discovery and single player at ${width}px`, async t => {
    const browser = await chromium.launch();
    t.after(() => browser.close());
    const page = await browser.newPage({ viewport: { width, height: 780 }, isMobile: width === 360 });
    const requests = [];
    await page.route("https://**/*", route => {
      requests.push(route.request().url());
      return route.request().url() === "https://www.youtube.com/iframe_api"
        ? route.fulfill({ body: sdk, contentType: "text/javascript" }) : route.abort();
    });
    await page.goto(origin + "/");
    await page.getByRole("searchbox").waitFor();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.getByRole("link", { name: "Avial", exact: true }).press("Enter");
    const track = page.getByRole("link", { name: /Mahabali/ });
    await track.waitFor({ timeout: 5000 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.equal(await page.locator("iframe").count(), 0);
    assert.deepEqual(requests, []);
    await page.route("https://motherjane.bandcamp.com/track/mahabali", route => route.fulfill({ body: "Track page" }));
    await track.press("Enter");
    await page.waitForURL("https://motherjane.bandcamp.com/track/mahabali");
    await page.goBack();
    await track.waitFor();
    assert.equal(await page.evaluate(() => localStorage.getItem("bandlords:heard")), null);
    await page.goto(origin + "/explore");
    await page.getByRole("link", { name: "Fixture Artist" }).press("Enter");
    await page.getByText("For fans of Fixture Artist", { exact: true }).waitFor();
    const first = page.getByRole("listitem").filter({ hasText: "Fixture rhythm" });
    const second = page.getByRole("listitem").filter({ hasText: "Fixture melody" });
    assert.equal(await page.locator("iframe").count(), 0);
    assert.deepEqual(requests, []);
    await first.getByRole("button", { name: "Save band" }).press("Enter");
    await first.getByRole("button", { name: "Remove saved band" }).waitFor();
    await first.getByRole("button", { name: "Mark as Heard" }).press("Enter");
    await first.getByRole("button", { name: "Heard · Undo" }).waitFor();
    await page.reload();
    await first.getByRole("button", { name: "Remove saved band" }).waitFor();
    await first.getByRole("button", { name: "Heard · Undo" }).press("Enter");
    await first.getByRole("button", { name: "Mark as Heard" }).waitFor();
    await first.getByRole("button", { name: "Play on YouTube" }).press("Enter");
    await first.locator("iframe").waitFor();
    assert.equal(await page.evaluate(() => window.options.playerVars.start), 42);
    assert.equal(await page.evaluate(() => window.options.playerVars.autoplay), 0);
    assert.equal(await page.getByText("Playing on YouTube.").count(), 0);
    await page.evaluate(() => window.options.events.onStateChange({ data: 1 }));
    await first.getByText("Playing on YouTube.").waitFor();
    await second.getByRole("button", { name: "Play on YouTube" }).press("Enter");
    await second.locator("iframe").waitFor();
    assert.equal(await page.locator("iframe").count(), 1);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.evaluate(() => window.options.events.onError());
    await second.getByRole("button", { name: "Retry" }).waitFor();
    assert.equal(await page.locator("iframe").count(), 0);
    assert.equal(await page.getByText("Playing on YouTube.").count(), 0);
    await second.getByRole("button", { name: "Retry" }).press("Enter");
    await second.locator("iframe").waitFor();
    await page.route("**/api/gateway/basalt-veil?revision=1", route => route.fulfill({ status: 404 }));
    await first.getByRole("button", { name: "Play on YouTube" }).press("Enter");
    await first.getByText(/This review has changed/).waitFor();
    assert.equal(await page.locator("iframe").count(), 0);
    assert.equal(await first.getByRole("link", { name: "Open on YouTube" }).count(), 0);
    await first.getByRole("link", { name: "Report playback" }).press("Enter");
    await page.getByLabel("Listing slug").waitFor();
    assert.equal(await page.getByLabel("Listing slug").inputValue(), "fault-line");
    assert.equal(await page.getByLabel("Source or broken playback URL").inputValue(), "https://youtu.be/Fixture0001");
  });
}

test("blocked script and stalled player offer recovery without a listen", async t => {
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 360, height: 780 } });
  await page.route("https://**/*", route => route.abort());
  await page.goto(origin + "/bands/basalt-veil");
  const primary = page.locator(".detail-hero");
  await primary.getByRole("button", { name: "Play on YouTube" }).press("Enter");
  const retry = page.getByRole("button", { name: "Retry" });
  await retry.waitFor();
  assert.equal(await primary.getByRole("link", { name: "Open on YouTube" }).getAttribute("href"), "/api/gateway/basalt-veil?revision=1&open=1");
  await page.route("https://www.youtube.com/iframe_api", route => route.fulfill({
    body: sdk.replace("options.events.onReady();", ""), contentType: "text/javascript"
  }));
  await retry.press("Enter");
  await page.locator("iframe").waitFor();
  await retry.waitFor({ timeout: 11000 });
  assert.equal(await page.locator("iframe").count(), 0);
  assert.equal(await page.getByText("Playing on YouTube.").count(), 0);
  assert.equal(await page.evaluate(() => localStorage.getItem("bandlords:heard")), null);
  await page.reload();
  await page.route("https://www.youtube.com/iframe_api", route => route.fulfill({ body: "", contentType: "text/javascript" }));
  await primary.getByRole("button", { name: "Play on YouTube" }).press("Enter");
  await retry.waitFor({ timeout: 11000 });
  await page.route("https://www.youtube.com/iframe_api", route => route.fulfill({ body: sdk, contentType: "text/javascript" }));
  await retry.press("Enter");
  await page.locator("iframe").waitFor({ timeout: 3000 });
});

test("denied storage falls back to session-only saves and manual seek", async t => {
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 360, height: 780 } });
  await page.addInitScript(() => Object.defineProperty(window, "localStorage", { get() { throw new Error("Denied"); } }));
  await page.goto(origin + "/bands/winter-gallows");
  await page.getByText("Listen from 1:15").waitFor();
  await page.getByRole("link", { name: "Open on Spotify" }).evaluate(link => {
    link.addEventListener("click", event => event.preventDefault(), { once: true });
  });
  await page.getByRole("link", { name: "Open on Spotify" }).press("Enter");
  await page.getByText("Official link requested.").waitFor();
  assert.equal(await page.getByText("Playing on YouTube.").count(), 0);
  assert.equal(await page.locator("iframe").count(), 0);
  await page.getByRole("button", { name: "Save band" }).press("Enter");
  await page.getByRole("button", { name: "Remove saved band" }).waitFor();
  await page.getByText(/Session only/).waitFor();
  await page.getByRole("button", { name: "Mark as Heard" }).press("Enter");
  await page.getByRole("button", { name: "Heard · Undo" }).waitFor();
  await page.getByRole("link", { name: "Library", exact: true }).press("Enter");
  await page.getByRole("link", { name: "Winter Gallows" }).waitFor();
  await page.getByText(/Session only/).waitFor();
  await page.getByLabel("New collection").fill("Session picks");
  await page.getByRole("button", { name: "Create collection" }).press("Enter");
  await page.getByRole("heading", { name: "Session picks" }).waitFor({ timeout: 3000 });
});

test("four credited acts, explicit Next and independent entry at 360px", async t => {
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 360, height: 780 }, isMobile: true });
  await page.route("https://**/*", route => route.request().url() === "https://www.youtube.com/iframe_api"
    ? route.fulfill({ body: sdk, contentType: "text/javascript" }) : route.abort());
  await page.goto(origin + "/gigs/amplifier-night");
  const bill = page.getByRole("list", { name: "Lineup" });
  await page.getByText("2 of 4 playable").waitFor({ timeout: 5000 });
  assert.equal(await bill.getByRole("listitem").count(), 4);
  assert.equal(await bill.getByRole("link").count(), 2);
  assert.equal(await page.locator("iframe").count(), 0);
  await page.getByRole("button", { name: "Save show" }).press("Enter");
  await page.getByRole("button", { name: "Remove saved show" }).waitFor();
  await page.getByRole("button", { name: "Play on YouTube" }).press("Enter");
  await page.locator("iframe").waitFor();
  assert.ok(await page.getByRole("link", { name: "Official tickets" }).isVisible());
  await page.getByRole("button", { name: "Next" }).press("Enter");
  await page.getByText("Gateway Track · Tidal · Live").waitFor();
  assert.equal(await page.locator("iframe").count(), 0);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.getByRole("button", { name: "Play on YouTube" }).press("Enter");
  await page.locator("iframe").waitFor();
  assert.equal(await page.evaluate(() => window.options.playerVars.autoplay), 0);
});

test("a saved show reflects changes without rewriting a legacy plan", async t => {
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 360, height: 780 } });
  const saved = JSON.stringify([{ kind: "gigs", slug: "low-end-social", title: "Low End Social", plan: "Going" }]);
  await page.addInitScript(value => localStorage.setItem("bandlords:library", value), saved);
  await page.goto(origin + "/library");
  await page.getByText(/Saved · Cancelled/).waitFor({ timeout: 5000 });
  assert.equal(await page.getByText(/Going/).count(), 0);
  await page.route("**/api/library/gigs/low-end-social", route => route.fulfill({ json: {
    localDate: "2027-01-10", startsAt: null, status: "Rescheduled", sales: "Sold out", city: "Delhi"
  }}));
  await page.reload();
  await page.getByText(/Saved · Rescheduled · Sold out/).waitFor({ timeout: 5000 });
  assert.equal(await page.evaluate(() => localStorage.getItem("bandlords:library")), saved);
});
