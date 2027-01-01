import assert from "node:assert/strict";
import { once } from "node:events";
import { test } from "node:test";
import { createApp } from "../api/app";
import { demoCatalogue } from "../api/demo-catalogue";
import { setLibraryEntry } from "../app/library-store";

for (const demo of [true, false]) {
  test("Express hides merchandise endpoints (demo=" + demo + ")", async (t) => {
    const server = createApp(demoCatalogue, demo).listen(0, "127.0.0.1");
    await once(server, "listening");
    t.after(() => new Promise<void>((resolve) => server.close(() => resolve())));
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    for (const path of ["/api/merch", "/api/merch/fault-lines-cd", "/api/merch/old-shirt"]) {
      await t.test(path, async () => {
        const response = await fetch("http://127.0.0.1:" + address.port + path);
        await response.arrayBuffer();
        assert.equal(response.status, 404);
      });
    }
  });
}

test("Adding a supported save preserves pre-existing Library entries and collections", (t) => {
  const entries = [
    { kind: "bands", slug: "basalt-veil", title: "Basalt Veil" },
    { kind: "gigs", slug: "feedback-room", title: "Feedback Room", plan: "Going" },
    { kind: "merch", slug: "old-shirt", title: "Old shirt" }
  ];
  const collections = JSON.stringify([{ id: "old", name: "Favourites", items: ["bands:basalt-veil", "merch:old-shirt"] }]);
  const storage = new Map([["bandlords:library", JSON.stringify(entries)], ["bandlords:collections", collections]]);
  const browser = Object.assign(new EventTarget(), {
    localStorage: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value)
    }
  });
  Object.defineProperty(globalThis, "window", { value: browser, configurable: true });
  t.after(() => Reflect.deleteProperty(globalThis, "window"));
  const track = { kind: "tracks", slug: "fault-line", title: "Fault Line" } as const;
  setLibraryEntry(track, true);
  assert.deepEqual(JSON.parse(storage.get("bandlords:library")!), [track, ...entries]);
  assert.equal(storage.get("bandlords:collections"), collections);
});
