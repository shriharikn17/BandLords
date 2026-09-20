"use client";

import { useState } from "react";
import { sameEntry, setLibraryEntry, useLibrary, type LibraryEntry } from "./library-store";

export function LibraryButton({ entry }: { entry: LibraryEntry }) {
  const entries = useLibrary();
  const [error, setError] = useState(false);
  const saved = entries?.some((item) => sameEntry(item, entry)) ?? false;
  const band = entry.kind === "bands";
  const merch = entry.kind === "merch";
  const label = band ? (saved ? "Unfollow band" : "Follow band")
    : merch ? (saved ? "Remove from wishlist" : "Add to wishlist")
    : saved ? "Remove from library" : "Save to library";

  function toggle() {
    try {
      setLibraryEntry(entry, !saved);
      setError(false);
    } catch {
      setError(true);
    }
  }

  return (
    <div className="library-controls">
      <button className="library-button" type="button" disabled={entries === null} onClick={toggle}>
        {label}
      </button>
      {error && <p role="alert" className="muted">Browser storage is unavailable. Your library could not be updated.</p>}
    </div>
  );
}
