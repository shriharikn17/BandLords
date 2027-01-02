"use client";

import { useMemo, useSyncExternalStore } from "react";

export const libraryKinds = { bands: "Saved bands", releases: "Saved releases", tracks: "Saved tracks", gigs: "Saved gigs", merch: "Merch wishlist" };
export type GigPlan = "Interested" | "Going";
export type LibraryEntry = { kind: keyof typeof libraryKinds; slug: string; title: string; plan?: GigPlan };

const storageKey = "bandlords:library";
const collectionsKey = "bandlords:collections";
const changeEvent = "bandlords:library-change";
const emptySnapshot = "[]";
const heardKey = "bandlords:heard";
const temporary = new Map<string, string>();

function writeSnapshot(key: string, value: string) {
  if (!temporary.has(key)) {
    try {
      window.localStorage.setItem(key, value);
      return;
    } catch {
      // Keep edits in memory during client navigation.
    }
  }
  temporary.set(key, value);
}

export function useSessionOnly() {
  return useSyncExternalStore(subscribe, () => temporary.size > 0, () => false);
}

export function useHeard(revision: string) {
  const snapshot = useSyncExternalStore(subscribe, () => readSnapshot(heardKey), () => emptySnapshot);
  const items = useMemo(() => {
    try {
      const value: unknown = JSON.parse(snapshot);
      return Array.isArray(value) ? value.filter(item => typeof item === "string") : [];
    } catch {
      return [];
    }
  }, [snapshot]);
  const heard = items.includes(revision);
  function toggle() {
    const next = heard ? items.filter(item => item !== revision) : [...items, revision];
    writeSnapshot(heardKey, JSON.stringify(next));
    window.dispatchEvent(new Event(changeEvent));
  }
  return { heard, toggle };
}

function readSnapshot(key = storageKey) {
  const fallback = temporary.get(key);
  if (fallback !== undefined) return fallback;
  try {
    return window.localStorage.getItem(key) ?? emptySnapshot;
  } catch {
    temporary.set(key, emptySnapshot);
    return emptySnapshot;
  }
}

function subscribe(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === storageKey || event.key === heardKey || event.key === collectionsKey || event.key === null) onChange();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(changeEvent, onChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(changeEvent, onChange);
  };
}

function parseEntries(snapshot: string): LibraryEntry[] {
  try {
    const value: unknown = JSON.parse(snapshot);
    if (!Array.isArray(value)) return [];
    return value.filter((entry): entry is LibraryEntry =>
      entry && typeof entry === "object"
      && Object.hasOwn(libraryKinds, entry.kind)
      && typeof entry.slug === "string" && typeof entry.title === "string"
      && (entry.plan === undefined || entry.kind === "gigs" && (entry.plan === "Interested" || entry.plan === "Going"))
    );
  } catch {
    return [];
  }
}

export function useLibrary() {
  const snapshot = useSyncExternalStore(subscribe, readSnapshot, () => null);
  return useMemo(() => snapshot === null ? null : parseEntries(snapshot), [snapshot]);
}

export type Collection = { id: string; name: string; items: string[] };
export const entryKey = (entry: LibraryEntry) => `${entry.kind}:${entry.slug}`;

function parseCollections(snapshot: string): Collection[] {
  try {
    const value: unknown = JSON.parse(snapshot);
    if (!Array.isArray(value)) return [];
    return value.filter((item): item is Collection =>
      item && typeof item === "object" && typeof item.id === "string"
      && typeof item.name === "string" && Array.isArray(item.items)
      && item.items.every((key: unknown) => typeof key === "string")
    );
  } catch {
    return [];
  }
}

export function useCollections() {
  const snapshot = useSyncExternalStore(subscribe, () => readSnapshot(collectionsKey), () => null);
  return useMemo(() => snapshot === null ? null : parseCollections(snapshot), [snapshot]);
}

export function saveCollection(collection: Collection) {
  const collections = parseCollections(readSnapshot(collectionsKey));
  const index = collections.findIndex(({ id }) => id === collection.id);
  if (index < 0) collections.unshift(collection);
  else collections[index] = collection;
  writeSnapshot(collectionsKey, JSON.stringify(collections));
  window.dispatchEvent(new Event(changeEvent));
}

export function deleteCollection(id: string) {
  const collections = parseCollections(readSnapshot(collectionsKey)).filter((item) => item.id !== id);
  writeSnapshot(collectionsKey, JSON.stringify(collections));
  window.dispatchEvent(new Event(changeEvent));
}

export const sameEntry = (left: LibraryEntry, right: LibraryEntry) => left.kind === right.kind && left.slug === right.slug;

export function setLibraryEntry(entry: LibraryEntry, saved: boolean) {
  const entries = parseEntries(readSnapshot()).filter((item) => !sameEntry(item, entry));
  if (saved) entries.unshift(entry);
  writeSnapshot(storageKey, JSON.stringify(entries));
  if (!saved) removeFromCollections(entry);
  window.dispatchEvent(new Event(changeEvent));
}

export function setGigPlan(entry: LibraryEntry, plan: GigPlan | null) {
  setLibraryEntry({ kind: "gigs", slug: entry.slug, title: entry.title, plan: plan ?? undefined }, plan !== null);
}

function removeFromCollections(entry: LibraryEntry) {
  const key = entryKey(entry);
  const collections = parseCollections(readSnapshot(collectionsKey));
  const updated = collections.map((collection) => ({ ...collection, items: collection.items.filter((item) => item !== key) }));
  writeSnapshot(collectionsKey, JSON.stringify(updated));
}
