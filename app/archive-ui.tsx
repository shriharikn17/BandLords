import Link from "next/link";
import { referenceLinks } from "@/catalogue/reference-links";
import { GatewayPlayer } from "./gateway-player";
import { LibraryButton } from "./library-button";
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
  return <Link className="back-link" href="/explore">← Explore</Link>;
}

export function References({ names }: { names: string[] }) {
  const artists = new Set([...referenceLinks.map(item => item.artist), ...names]);
  return <div className="workspace-actions">
    <strong>For fans of</strong>
    {[...artists].map(reference => <Link className="inline-link" key={reference}
      href={{ pathname: "/explore", query: { reference } }}>{reference}</Link>)}
  </div>;
}

export function BandList({ bands, discover }: { bands: Band[]; discover?: boolean }) {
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
          {discover && <div className="gateway">
            {band.gateway && <GatewayPlayer band={band.slug} track={band.gateway} />}
            <LibraryButton entry={{ kind: "bands", slug: band.slug, title: band.name }} />
          </div>}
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
