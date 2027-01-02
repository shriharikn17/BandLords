"use client";

import { sameEntry, setLibraryEntry, useLibrary, useSessionOnly, type LibraryEntry } from "./library-store";

export function LibraryButton({ entry }: { entry: LibraryEntry }) {
  const entries = useLibrary();
  const sessionOnly = useSessionOnly();
  const saved = entries?.some((item) => sameEntry(item, entry)) ?? false;
  const band = entry.kind === "bands";
  const merch = entry.kind === "merch";
  const label = band ? (saved ? "Remove saved band" : "Save band")
    : merch ? (saved ? "Remove from wishlist" : "Add to wishlist")
    : entry.kind === "gigs" ? (saved ? "Remove saved show" : "Save show")
    : saved ? "Remove from library" : "Save to library";

  return (
    <div className="library-controls">
      <button className="library-button" type="button" disabled={entries === null} aria-pressed={saved} onClick={() => setLibraryEntry(entry, !saved)}>
        {label}
      </button>
      {(band || sessionOnly) && <p className="muted" role="status">{sessionOnly
        ? "Session only. Reloading this page clears changes."
        : "Saved in this browser until you clear its data."}</p>}
    </div>
  );
}
