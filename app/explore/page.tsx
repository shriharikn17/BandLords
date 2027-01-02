import type { Metadata } from "next";
import Link from "next/link";
import { referenceLinks } from "@/catalogue/reference-links";
import { getDiscovery, getGigs } from "@/catalogue/client";
import { formatDuration, referenceArtists } from "@/catalogue/metadata";
import { Artwork, BandList, PreviewNotice, References, ReleaseList } from "../archive-ui";
import { gigDateLabel } from "@/catalogue/gigs";
import { genreGroups, sceneGroups } from "@/catalogue/browse";
import { readCatalogueFilters, readFilter } from "@/catalogue/filters";
import { CatalogueFilters } from "../catalogue-filters";

export const metadata: Metadata = { title: "Explore" };

export default async function ExplorePage({
  searchParams
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const reference = readFilter(query.reference);
  const filters = { ...readCatalogueFilters(query), reference };
  const { q = "", city, region } = filters;
  const [{ bands, releases, tracks, cities, regions, demo }, schedule] = await Promise.all([
    getDiscovery(filters), q && !reference ? getGigs({ q, city, region }) : null
  ]);
  const gigs = schedule?.gigs ?? [];
  const external = !city && !region && !q
    ? referenceLinks.find(item => item.artist.toLowerCase() === reference?.toLowerCase())?.tracks ?? []
    : [];
  const count = bands.length + releases.length + tracks.length + gigs.length + external.length;
  const scenes = sceneGroups(bands);
  const genres = genreGroups(bands);

  return (
    <>
      {(demo || q || city || region || reference) && <meta name="robots" content={demo ? "noindex, nofollow" : "noindex, follow"} />}
      <PreviewNotice demo={demo} />
      <section className="archive-hero">
        <div className="hero-copy">
          <h1>Explore</h1>
          <p>Find Indian rock and metal bands, releases, and tracks. Search by sound, title, genre or location.</p>
          <p><Link className="inline-link" href={{ pathname: "/gigs", query: { ...(city && { city }), ...(region && { region }) } }}>
            Browse gigs
          </Link></p>
        </div>
      </section>
      <section className="browse-section" aria-label="Catalogue search">
        <CatalogueFilters action="/explore" filters={filters} cities={cities} regions={regions}
          placeholder="Band, sound, release, track, or gig" label="Search the music catalogue" submit="Search" />
        {!reference && !q && !city && !region && <References names={referenceArtists(bands)} />}
        {reference && <p className="detail-copy">For fans of {reference}</p>}
        <div className="result-bar">
          <p>{count} {q || external.length ? (count === 1 ? "result" : "results") : (count === 1 ? "band" : "bands")}</p>
          {(q || city || region || reference) && <Link href="/explore">Clear filters</Link>}
        </div>
        {count === 0 && <p className="empty-state">{q || city || region || reference
          ? "No matches. Try a different search or clear the location."
          : "No bands have been published yet."}</p>}
        {external.length > 0 && <section className="result-group" aria-labelledby="external-tracks">
          <h2 id="external-tracks">Tracks on Bandcamp</h2>
          <ul className="archive-list">
            {external.map(track => <li className="workspace-row" key={track.url}>
              <a className="inline-link entry-title" href={track.url} referrerPolicy="no-referrer">
                {track.title} ↗
              </a>
              <p>{track.reason}</p>
            </li>)}
          </ul>
        </section>}
        {bands.length > 0 && <section className="result-group" aria-labelledby="band-results">
          <h2 id="band-results">Bands</h2>
          <BandList bands={bands} discover />
        </section>}
        {!q && scenes.length > 0 && <section className="result-group" aria-labelledby="scene-results">
          <h2 id="scene-results">Scenes</h2>
          <div className="workspace-actions">{scenes.map((scene) => <Link className="inline-link" key={scene.slug}
            href={`/scenes/${scene.slug}`}>{scene.city}</Link>)}</div>
        </section>}
        {!q && genres.length > 0 && <section className="result-group" aria-labelledby="genre-results">
          <h2 id="genre-results">Genres</h2>
          <div className="workspace-actions">{genres.map((genre) => <Link className="inline-link" key={genre.slug}
            href={`/genres/${genre.slug}`}>{genre.name}</Link>)}</div>
        </section>}
        {releases.length > 0 && <section className="result-group" aria-labelledby="release-results">
          <h2 id="release-results">Releases</h2>
          <ReleaseList releases={releases} />
        </section>}
        {tracks.length > 0 && <section className="result-group" aria-labelledby="track-results">
          <h2 id="track-results">Tracks</h2>
          <ul className="archive-list">
            {tracks.map((track) => (
              <li key={track.slug}>
                <Link className="entry-row" href={`/tracks/${track.slug}`}>
                  <Artwork src={null} title={track.title} className="entry-art" />
                  <span className="entry-title">{track.title}</span>
                  <span className="track-time">{formatDuration(track.durationSeconds)}</span>
                  <span aria-hidden="true" className="entry-arrow">↗</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>}
        {gigs.length > 0 && <section className="result-group" aria-labelledby="gig-results">
          <h2 id="gig-results">Gigs</h2>
          <ul className="archive-list">{gigs.map((gig) => <li key={gig.slug}>
            <Link className="entry-row" href={`/gigs/${encodeURIComponent(gig.slug)}`}>
              <span className="entry-primary"><span className="entry-title">{gig.title}</span>
                <span className="muted">{gigDateLabel(gig.startsAt)} · {gig.city ?? gig.region}</span></span>
              <span aria-hidden="true" className="entry-arrow">↗</span>
            </Link>
          </li>)}</ul>
        </section>}
      </section>
    </>
  );
}
