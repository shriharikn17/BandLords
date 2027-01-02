import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { getTrack } from "@/catalogue/client";
import { formatDuration, listeningLink } from "@/catalogue/metadata";
import { ArchiveBack, Artwork, PreviewNotice } from "../../archive-ui";
import { LibraryButton } from "../../library-button";

const loadTrack = cache(getTrack);
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const entry = await loadTrack((await params).slug);
  return {
    title: entry?.record.title ?? "Track unavailable",
    robots: entry?.demo ? { index: false, follow: false } : undefined
  };
}

export default async function TrackPage({ params }: Props) {
  const entry = await loadTrack((await params).slug);
  if (!entry) notFound();
  const { record: track, demo } = entry;
  const spotify = listeningLink(track.spotifyUrl, "spotify");
  const youtube = listeningLink(track.youtubeUrl, "youtube");

  return (
    <>
      <ArchiveBack />
      <PreviewNotice demo={demo} />
      <section className="track-hero">
        <h1>{track.title}</h1>
        {track.durationSeconds !== null && <p className="muted detail-copy">Track · {formatDuration(track.durationSeconds)}</p>}
        <div className="listen-links">
          {spotify && <a className="action" href={spotify}>Listen on Spotify ↗</a>}
          {youtube && <a className="action" href={youtube}>Listen on YouTube ↗</a>}
          {!spotify && !youtube && <p className="muted">No official listening link is listed for this track yet.</p>}
        </div>
        <LibraryButton key={track.slug} entry={{ kind: "tracks", slug: track.slug, title: track.title }} />
        <Link className="inline-link" href={{ pathname: "/submit", query: { kind: "playback", target: track.slug } }}>
          Report playback
        </Link>
      </section>
      <section className="browse-section" aria-labelledby="appearances">
        <h2 id="appearances">Appears on</h2>
        {track.appearances.length ? (
          <ul className="archive-list">
            {track.appearances.map((release) => (
              <li key={`${release.slug}:${release.disc}:${release.position}`}>
                <Link className="entry-row" href={`/releases/${release.slug}`}>
                  <Artwork src={release.artwork} title={release.title} className="entry-art" />
                  <span className="entry-primary">
                    <span className="entry-title">{release.title}</span>
                    <span className="muted">{release.format} · {release.disc > 1 ? `Disc ${release.disc} · ` : ""}Track {release.position}</span>
                  </span>
                  <span aria-hidden="true" className="entry-arrow">↗</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : <p className="muted">No appearances are listed yet.</p>}
      </section>
    </>
  );
}
