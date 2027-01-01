"use client";

import Link from "next/link";
import { useState } from "react";
import { libraryKinds, setLibraryEntry, useLibrary, type LibraryEntry } from "../library-store";
import { GigSummary } from "./gig-summary";

export function LibraryList() {
  const entries = useLibrary();
  const [error, setError] = useState(false);

  function remove(entry: LibraryEntry) {
    try {
      setLibraryEntry(entry, false);
      setError(false);
    } catch {
      setError(true);
    }
  }

  if (entries === null) return <p className="muted">Loading your library…</p>;
  if (entries.length === 0) return <>
    <p className="empty-state">Your library is empty. Follow a band or save music and gigs to find them here.</p>
    <Link className="action" href="/explore">Explore music</Link>
  </>;

  return (
    <>
      {error && <p role="alert" className="muted">Browser storage is unavailable. Your library could not be updated.</p>}
      {(Object.keys(libraryKinds) as LibraryEntry["kind"][]).map((kind) => {
        const group = entries.filter((entry) => entry.kind === kind);
        if (group.length === 0) return null;

        return (
          <section key={kind} className="result-group" aria-labelledby={`saved-${kind}`}>
            <h2 id={`saved-${kind}`}>{libraryKinds[kind]}</h2>
            <ul className="archive-list">
              {group.map((entry) => (
                <li className="library-row" key={entry.slug}>
                  {kind === "merch" ? (
                    <span className="entry-row"><span className="entry-title">{entry.title}</span></span>
                  ) : (
                    <Link className="entry-row" href={`/${kind}/${encodeURIComponent(entry.slug)}`}>
                      <span className="entry-primary">
                        <span className="entry-title">{entry.title}</span>
                        {kind === "gigs" && <GigSummary slug={entry.slug} plan={entry.plan} />}
                      </span>
                      <span aria-hidden="true" className="entry-arrow">↗</span>
                    </Link>
                  )}
                  <button className="library-button" type="button" onClick={() => remove(entry)}
                    aria-label={`${kind === "bands" ? "Unfollow" : "Remove"} ${entry.title}`}>
                    {kind === "bands" ? "Unfollow" : "Remove"}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
}
