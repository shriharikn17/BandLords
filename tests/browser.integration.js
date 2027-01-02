import assert from "node:assert/strict";
import { test } from "node:test";
import { chromium } from "playwright";
import "./gateway.browser.js";
import checkLegacyLibrary from "./legacy-library.browser.js";

test("Legacy Library and collections survive hydration at 360px", async t => {
  const origin = process.env.BANDLORDS_ROUTE_TEST_URL;
  assert.ok(origin, "Set BANDLORDS_ROUTE_TEST_URL to the Next.js fixture server.");
  const browser = await chromium.launch();
  t.after(() => browser.close());
  await checkLegacyLibrary(browser, origin);
});

test("guest correction and curator login are keyboard accessible at 360px", async t => {
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 360, height: 780 } });
  await page.goto(process.env.BANDLORDS_ROUTE_TEST_URL + "/tracks/fault-line");
  await page.getByRole("link", { name: "Report playback" }).press("Enter");
  await page.getByLabel("Listing slug").waitFor();
  assert.equal(await page.getByLabel("Listing slug").inputValue(), "fault-line");
  await page.getByLabel("Listing slug").press("Tab");
  assert.ok(await page.getByLabel("What changed?").evaluate(node => node === document.activeElement));
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.goto(process.env.BANDLORDS_ROUTE_TEST_URL + "/admin");
  await page.getByLabel("Email").press("Tab");
  assert.ok(await page.getByLabel("Password").evaluate(node => node === document.activeElement));
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
});
