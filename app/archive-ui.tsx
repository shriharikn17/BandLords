import Link from "next/link";
import type { Band, Release } from "@/catalogue/types";

export function PreviewNotice({ demo, records = "Artists, releases, and tracks" }: { demo: boolean; records?: string }) {
  if (!demo) return null;
  return <p className="preview-notice">Local preview · {records} shown here are fictional.</p>;
}

export function Artwork({ src, title, className = "" }: {
  src: string | null;
  title: string;
  className?: string;
}) {
  const isUsable = src?.startsWith("/art/") || src?.startsWith("https://");
  return (
    <div className={`artwork ${className}`}>
      {isUsable && src
        ? <img src={src} alt="" width="1200" height="800" referrerPolicy="no-referrer" />
        : <span aria-hidden="true">{title.slice(0, 1)}</span>}
    </div>
  );
}

export function ArchiveBack() {
  return <Link className="back-link" href="/archives">← Band archive</Link>;
}

export function BandList({ bands }: { bands: Band[] }) {
  return (
    <ul className="archive-list">
      {bands.map((band) => (
        <li key={band.slug}>
          <Link className="entry-row" href={`/bands/${band.slug}`}>
            <Artwork src={band.artwork} title={band.name} className="entry-art" />
            <span className="entry-primary">
              <span className="entry-title">{band.name}</span>
              <span className="muted">{band.city}, {band.region}</span>
              <span className="entry-genre-mobile">{band.genre}</span>
            </span>
            <span className="entry-meta">{band.genre}</span>
            <span aria-hidden="true" className="entry-arrow">↗</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function ReleaseList({ releases }: { releases: Release[] }) {
  if (!releases.length) return <p className="muted">No releases are listed for this band yet.</p>;
  return (
    <ul className="archive-list">
      {releases.map((release) => (
        <li key={release.slug}>
          <Link className="entry-row" href={`/releases/${release.slug}`}>
            <Artwork src={release.artwork} title={release.title} className="entry-art" />
            <span className="entry-primary">
              <span className="entry-title">{release.title}</span>
              <span className="muted">{release.format}{release.year ? ` · ${release.year}` : ""}</span>
            </span>
            <span aria-hidden="true" className="entry-arrow">↗</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
