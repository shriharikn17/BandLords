import assert from "node:assert/strict";
import { test } from "node:test";
import { chromium } from "playwright";
import checkLegacyLibrary from "./legacy-library.browser.js";

test("Legacy Library and collections survive hydration at 360px", async t => {
  const origin = process.env.BANDLORDS_ROUTE_TEST_URL;
  assert.ok(origin, "Set BANDLORDS_ROUTE_TEST_URL to the Next.js fixture server.");
  const browser = await chromium.launch();
  t.after(() => browser.close());
  await checkLegacyLibrary(browser, origin);
});
