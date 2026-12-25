import assert from "node:assert/strict";
import { test } from "node:test";
import { entryKey, saveCollection, setGigPlan, type LibraryEntry } from "../app/library-store";

test("changing a gig plan preserves collection membership until removal", (t) => {
  const storage = new Map<string, string>();
  const browser = Object.assign(new EventTarget(), {
    localStorage: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value)
    }
  });
  Object.defineProperty(globalThis, "window", { value: browser, configurable: true });
  t.after(() => Reflect.deleteProperty(globalThis, "window"));

  const gig: LibraryEntry = { kind: "gigs", slug: "amplifier-night", title: "Amplifier Night" };
  const collection = { id: "weekend", name: "Weekend", items: [entryKey(gig)] };
  setGigPlan(gig, "Interested");
  saveCollection(collection);
  setGigPlan(gig, "Going");
  assert.deepEqual(JSON.parse(storage.get("bandlords:library")!), [{ ...gig, plan: "Going" }]);
  assert.deepEqual(JSON.parse(storage.get("bandlords:collections")!), [collection]);
  setGigPlan(gig, null);
  assert.deepEqual(JSON.parse(storage.get("bandlords:library")!), []);
  assert.deepEqual(JSON.parse(storage.get("bandlords:collections")!), [{ ...collection, items: [] }]);
});
