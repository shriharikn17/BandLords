"use client";

import Link from "next/link";
import { libraryKinds, setLibraryEntry, useLibrary, useSessionOnly, type LibraryEntry } from "../library-store";
import { GigSummary } from "./gig-summary";

export function LibraryList() {
  const entries = useLibrary();
  const sessionOnly = useSessionOnly();

  if (entries === null) return <p className="muted">Loading your library…</p>;
  const sessionNotice = sessionOnly && <p role="status">Session only. Reloading this page clears changes.</p>;
  if (entries.length === 0) return <>
    {sessionNotice}
    <p className="empty-state">Your library is empty. Save a band or save music and gigs to find them here.</p>
    <Link className="action" href="/explore">Explore music</Link>
  </>;

  return (
    <>
      {sessionNotice}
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
                  <button className="library-button" type="button" onClick={() => setLibraryEntry(entry, false)}
                    aria-label={`Remove ${entry.title}`}>
                    Remove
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
