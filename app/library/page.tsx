import type { Metadata } from "next";
import { LibraryList } from "./library-list";
import { Collections } from "./collections";

export const metadata: Metadata = { title: "My library", robots: { index: false, follow: true } };

export default function LibraryPage() {
  return (
    <>
      <section className="archive-hero">
        <div className="hero-copy">
          <h1>My library</h1>
          <p>Clearing browser data removes your saved bands, music and gigs.</p>
        </div>
      </section>
      <div className="browse-section">
        <Collections />
        <LibraryList />
      </div>
    </>
  );
}
