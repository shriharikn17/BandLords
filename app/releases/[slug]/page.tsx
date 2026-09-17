import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache, Fragment } from "react";
import { getRelease } from "@/catalogue/client";
import { formatDuration } from "@/catalogue/metadata";
import { ArchiveBack, Artwork, PreviewNotice } from "../../archive-ui";
import { LibraryButton } from "../../library-button";

const loadRelease = cache(getRelease);
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const entry = await loadRelease((await params).slug);
  return {
    title: entry?.record.title ?? "Release unavailable",
    robots: entry?.demo ? { index: false, follow: false } : undefined
  };
}

export default async function ReleasePage({ params }: Props) {
  const entry = await loadRelease((await params).slug);
  if (!entry) notFound();
  const { record: release, demo } = entry;
  const multipleDiscs = new Set(release.tracks.map((track) => track.disc)).size > 1;
  const discs = new Map<number, typeof release.tracks>();
  for (const track of release.tracks) {
    if (!discs.has(track.disc)) discs.set(track.disc, []);
    discs.get(track.disc)?.push(track);
  }

  return (
    <>
      <ArchiveBack />
      <PreviewNotice demo={demo} />
      <section className="detail-hero">
        <Artwork src={release.artwork} title={release.title} className="detail-art" />
        <div>
          <h1>{release.title}</h1>
          <p className="muted detail-copy">{release.format}{release.year ? ` · ${release.year}` : ""}</p>
          <p className="detail-copy">
            {release.bands.map((band, index) => (
              <Fragment key={band.slug}>
                {index > 0 && ", "}
                <Link className="inline-link" href={`/bands/${band.slug}`}>{band.name}</Link>
              </Fragment>
            ))}
          </p>
          <LibraryButton key={release.slug} entry={{ kind: "releases", slug: release.slug, title: release.title }} />
        </div>
      </section>
      <section className="browse-section" aria-labelledby="tracklist">
        <h2 id="tracklist">Tracklist</h2>
        {!release.tracks.length && <p className="muted">No tracks are listed for this release yet.</p>}
        {Array.from(discs, ([disc, tracks]) => (
          <div className="disc" key={disc}>
            {multipleDiscs && <h3>Disc {disc}</h3>}
            <ol className="archive-list">
              {tracks.map((track) => (
                <li key={track.position}>
                  <Link className="entry-row track-row" href={`/tracks/${track.slug}`}>
                    <span className="track-position">{track.position}</span>
                    <span className="entry-title">{track.title}</span>
                    <span className="track-time">{formatDuration(track.durationSeconds)}</span>
                    <span aria-hidden="true" className="entry-arrow">↗</span>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </section>
    </>
  );
}
