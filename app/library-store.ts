"use client";

import { useMemo, useSyncExternalStore } from "react";

export const libraryKinds = { bands: "Followed bands", releases: "Saved releases", tracks: "Saved tracks", gigs: "Saved gigs", merch: "Merch wishlist" };
export type GigPlan = "Interested" | "Going";
export type LibraryEntry = { kind: keyof typeof libraryKinds; slug: string; title: string; plan?: GigPlan };

const storageKey = "bandlords:library";
const collectionsKey = "bandlords:collections";
const changeEvent = "bandlords:library-change";
const emptySnapshot = "[]";

function readSnapshot(key = storageKey) {
  try {
    return window.localStorage.getItem(key) ?? emptySnapshot;
  } catch {
    return emptySnapshot;
  }
}

function subscribe(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === storageKey || event.key === collectionsKey || event.key === null) onChange();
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
  window.localStorage.setItem(collectionsKey, JSON.stringify(collections));
  window.dispatchEvent(new Event(changeEvent));
}

export function deleteCollection(id: string) {
  const collections = parseCollections(readSnapshot(collectionsKey)).filter((item) => item.id !== id);
  window.localStorage.setItem(collectionsKey, JSON.stringify(collections));
  window.dispatchEvent(new Event(changeEvent));
}

export const sameEntry = (left: LibraryEntry, right: LibraryEntry) => left.kind === right.kind && left.slug === right.slug;

export function setLibraryEntry(entry: LibraryEntry, saved: boolean) {
  const entries = parseEntries(readSnapshot()).filter((item) => !sameEntry(item, entry));
  if (saved) entries.unshift(entry);
  window.localStorage.setItem(storageKey, JSON.stringify(entries));
  if (!saved) removeFromCollections(entry);
  window.dispatchEvent(new Event(changeEvent));
}

export function setGigPlan(entry: LibraryEntry, plan: GigPlan | null) {
  const entries = parseEntries(readSnapshot()).filter((item) => !sameEntry(item, entry));
  if (plan) entries.unshift({ kind: "gigs", slug: entry.slug, title: entry.title, plan });
  window.localStorage.setItem(storageKey, JSON.stringify(entries));
  if (!plan) removeFromCollections(entry);
  window.dispatchEvent(new Event(changeEvent));
}

function removeFromCollections(entry: LibraryEntry) {
  const key = entryKey(entry);
  const collections = parseCollections(readSnapshot(collectionsKey));
  const updated = collections.map((collection) => ({ ...collection, items: collection.items.filter((item) => item !== key) }));
  window.localStorage.setItem(collectionsKey, JSON.stringify(updated));
}
