import type { Metadata } from "next";
import Link from "next/link";
import { getArchive } from "@/catalogue/client";
import { genreGroups } from "@/catalogue/browse";
import { PreviewNotice } from "../archive-ui";

export const metadata: Metadata = { title: "Genres" };

export default async function GenresPage() {
  const archive = await getArchive();
  const genres = genreGroups(archive.bands);
  return <>
    {archive.demo && <meta name="robots" content="noindex, nofollow" />}
    <PreviewNotice demo={archive.demo} />
    <section className="archive-hero"><div className="hero-copy">
      <h1>Genres</h1><p>Find artists and upcoming gigs by sound.</p>
    </div></section>
    <section className="browse-section" aria-label="Music genres">
      {genres.length ? <ul className="archive-list">{genres.map((genre) => <li key={genre.slug}>
        <Link className="entry-row" href={`/genres/${genre.slug}`}>
          <span className="entry-primary"><span className="entry-title">{genre.name}</span>
            <span className="muted">{genre.bands.length} {genre.bands.length === 1 ? "band" : "bands"}</span></span>
          <span aria-hidden="true" className="entry-arrow">↗</span>
        </Link>
      </li>)}</ul> : <p className="empty-state">No genres have been published yet.</p>}
    </section>
  </>;
}
