import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { getArchive, getGigs } from "@/catalogue/client";
import { genreGroups } from "@/catalogue/browse";
import { BandList, PreviewNotice } from "../../archive-ui";
import { BrowseGigs } from "../../browse-gigs";

type Props = { params: Promise<{ slug: string }> };
const loadGenre = cache(async (slug: string) => {
  const archive = await getArchive();
  const genre = genreGroups(archive.bands).find((item) => item.slug === slug);
  if (!genre) return null;
  const gigs = await getGigs({ genre: genre.name });
  return { genre, gigs, demo: archive.demo };
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const entry = await loadGenre((await params).slug);
  return { title: entry?.genre.name ?? "Genre unavailable",
    robots: entry?.demo ? { index: false, follow: false } : undefined };
}

export default async function GenrePage({ params }: Props) {
  const entry = await loadGenre((await params).slug);
  if (!entry) notFound();
  const { genre, gigs, demo } = entry;
  return <>
    <Link className="back-link" href="/genres">← Genres</Link>
    <PreviewNotice demo={demo} />
    <section className="archive-hero"><div className="hero-copy">
      <h1>{genre.name}</h1><p>{genre.bands.length} {genre.bands.length === 1 ? "band" : "bands"} in the archive.</p>
    </div></section>
    <section className="browse-section" aria-labelledby="genre-bands"><h2 id="genre-bands">Bands</h2>
      <BandList bands={genre.bands} />
    </section>
    <section className="browse-section" aria-labelledby="genre-gigs"><h2 id="genre-gigs">Upcoming gigs</h2>
      <BrowseGigs gigs={gigs.gigs} />
      <Link className="inline-link" href={{ pathname: "/gigs", query: { genre: genre.name } }}>All {genre.name} gigs</Link>
    </section>
  </>;
}
