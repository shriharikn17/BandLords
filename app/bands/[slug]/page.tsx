import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { getBand, getDiscovery } from "@/catalogue/client";
import { browseSlug } from "@/catalogue/browse";
import { ArchiveBack, Artwork, BandList, PreviewNotice, ReleaseList } from "../../archive-ui";
import { GatewayPlayer } from "../../gateway-player";
import { LibraryButton } from "../../library-button";

const loadBand = cache(getBand);
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const entry = await loadBand((await params).slug);
  if (!entry) return { title: "Band unavailable" };
  return {
    title: entry.record.name,
    description: entry.record.biography ?? undefined,
    robots: entry.demo ? { index: false, follow: false } : undefined
  };
}

export default async function BandPage({ params }: Props) {
  const entry = await loadBand((await params).slug);
  if (!entry) notFound();
  const { record: band, demo } = entry;
  const reference = band.gateway?.reference;
  const related = reference
    ? (await getDiscovery({ reference })).bands.filter(item => item.slug !== band.slug).slice(0, 2)
    : [];

  return (
    <>
      <ArchiveBack />
      <PreviewNotice demo={demo} />
      <section className="detail-hero">
        <Artwork src={band.artwork} title={band.name} className="detail-art" />
        <div>
          <h1>{band.name}</h1>
          <dl className="detail-facts">
            <div><dt>Origin</dt><dd><Link className="inline-link" href={`/scenes/${browseSlug(`${band.city}-${band.region}`)}`}>
              {band.city}, {band.region}</Link></dd></div>
            <div><dt>Genre</dt><dd><Link className="inline-link" href={`/genres/${browseSlug(band.genre)}`}>{band.genre}</Link></dd></div>
            <div><dt>Formed</dt><dd>{band.formed ?? "Unknown"}</dd></div>
          </dl>
          {band.biography && <p className="detail-copy">{band.biography}</p>}
          {band.sourceUrl && <p className="detail-copy"><a className="inline-link" href={band.sourceUrl}>Profile source ↗</a></p>}
          {band.gateway && <GatewayPlayer band={band.slug} track={band.gateway} />}
          <LibraryButton key={band.slug} entry={{ kind: "bands", slug: band.slug, title: band.name }} />
          <Link className="inline-link" href={{ pathname: "/submit", query: { kind: "band", target: band.slug } }}>
            Correct listing
          </Link>
          <p className="detail-copy">
            <Link className="inline-link" href={{ pathname: "/gigs", query: { band: band.slug, history: "1" } }}>
              Upcoming gigs and past appearances
            </Link>
          </p>
        </div>
      </section>
      {related.length > 0 && <section className="browse-section" aria-labelledby="related">
        <h2 id="related">More for fans of {reference}</h2>
        <BandList bands={related} discover />
      </section>}
      <section className="browse-section" aria-labelledby="discography">
        <h2 id="discography">Discography</h2>
        <ReleaseList releases={band.releases} />
      </section>
      {band.lineup && band.lineup.length > 0 && <section className="browse-section" aria-labelledby="band-lineup">
        <h2 id="band-lineup">Lineup</h2>
        <ul className="archive-list">{band.lineup.map((member) => <li className="workspace-row" key={member.id}>
          <strong>{member.name}</strong><p>{member.role} · {member.joined} · {member.left || "Current"}</p>
        </li>)}</ul>
      </section>}
      {band.trivia.length > 0 && <section className="browse-section" aria-labelledby="band-trivia">
        <h2 id="band-trivia">Trivia</h2>
        <ul className="archive-list">{band.trivia.map((item) => <li className="workspace-row" key={item.id}>
          <p>{item.fact}</p><p><a className="inline-link" href={item.sourceUrl}>Source ↗</a></p>
        </li>)}</ul>
      </section>}
    </>
  );
}
