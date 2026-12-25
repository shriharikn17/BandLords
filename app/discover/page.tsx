import type { Metadata } from "next";
import Link from "next/link";
import { getDiscovery, getGigs } from "@/catalogue/client";
import { formatDuration } from "@/catalogue/metadata";
import { Artwork, BandList, PreviewNotice, ReleaseList } from "../archive-ui";
import { gigDateLabel } from "@/catalogue/gigs";
import { genreGroups, sceneGroups } from "@/catalogue/browse";
import { getPreview } from "../preview-ui";
import { readCatalogueFilters } from "@/catalogue/filters";
import { CatalogueFilters } from "../catalogue-filters";

export const metadata: Metadata = { title: "Discover" };

export default async function DiscoverPage({
  searchParams
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const filters = readCatalogueFilters(await searchParams);
  const { q = "", city, region } = filters;
  const term = q.toLowerCase();
  const [{ bands, releases, tracks, cities, regions, demo }, schedule, preview] = await Promise.all([
    getDiscovery(filters), q ? getGigs({ q, city, region }) : null, q ? getPreview() : null
  ]);
  const gigs = schedule?.gigs ?? [];
  const musicians = (preview?.state.profiles ?? []).filter((profile) => !region && (!city || profile.city === city)
    && [profile.name, profile.instruments, profile.genres].some((value) => value.toLowerCase().includes(term)));
  const count = bands.length + releases.length + tracks.length + gigs.length + musicians.length;
  const scenes = sceneGroups(bands);
  const genres = genreGroups(bands);

  return (
    <>
      {(demo || q || city || region) && <meta name="robots" content={demo ? "noindex, nofollow" : "noindex, follow"} />}
      <PreviewNotice demo={demo} />
      <section className="archive-hero">
        <div className="hero-copy">
          <h1>Discover</h1>
          <p>Find Indian rock and metal bands, releases, and tracks. Search by title or explore bands by genre and location.</p>
          <p><Link className="inline-link" href={{ pathname: "/gigs", query: { ...(city && { city }), ...(region && { region }) } }}>
            Browse gigs
          </Link></p>
        </div>
      </section>
      <section className="browse-section" aria-label="Catalogue search">
        <CatalogueFilters action="/discover" filters={filters} cities={cities} regions={regions}
          placeholder="Band, release, track, or gig" label="Search the music catalogue" submit="Search" />
        <div className="result-bar">
          <p>{count} {q ? (count === 1 ? "result" : "results") : (count === 1 ? "band" : "bands")}</p>
          {(q || city || region) && <Link href="/discover">Clear filters</Link>}
        </div>
        {count === 0 && <p className="empty-state">{q || city || region
          ? "No matches. Try a different search or clear the location."
          : "No bands have been published yet."}</p>}
        {bands.length > 0 && <section className="result-group" aria-labelledby="band-results">
          <h2 id="band-results">Bands</h2>
          <BandList bands={bands} />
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
        {musicians.length > 0 && <section className="result-group" aria-labelledby="musician-results">
          <h2 id="musician-results">Musicians</h2>
          <ul className="archive-list">{musicians.map((item) => <li key={item.owner}>
            <Link className="entry-row" href={`/musicians/${item.owner}`}>
              <span className="entry-primary"><span className="entry-title">{item.name}</span>
                <span className="muted">{item.instruments}{item.city && ` · ${item.city}`}</span></span>
              <span aria-hidden="true" className="entry-arrow">↗</span>
            </Link>
          </li>)}</ul>
        </section>}
      </section>
    </>
  );
}
