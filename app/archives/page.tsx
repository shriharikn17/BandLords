import Link from "next/link";
import type { Metadata } from "next";
import { getArchive } from "@/catalogue/client";
import { BandList, PreviewNotice } from "../archive-ui";
import { readCatalogueFilters } from "@/catalogue/filters";
import { CatalogueFilters } from "../catalogue-filters";

export const metadata: Metadata = { title: "Band archive" };

export default async function ArchivesPage({
  searchParams
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const filters = readCatalogueFilters(await searchParams);
  const { q, city, region } = filters;
  const archive = await getArchive(filters);

  return (
    <>
      {archive.demo && <meta name="robots" content="noindex, nofollow" />}
      <PreviewNotice demo={archive.demo} />
      <section className="archive-hero" aria-labelledby="archive-title">
        <div className="hero-copy">
          <h1 id="archive-title">Band archive</h1>
          <p>Explore Indian rock and metal bands, their discographies, and the tracks that connect them.</p>
        </div>
      </section>

      <section aria-label="Band directory" className="browse-section">
        <CatalogueFilters action="/archives" filters={filters} cities={archive.cities} regions={archive.regions}
          placeholder="Band, genre, or place" label="Filter the band archive" submit="Find bands" />
        <div className="result-bar">
          <p>{archive.bands.length} {archive.bands.length === 1 ? "band" : "bands"}</p>
          {(q || region || city) && <Link href="/archives">Clear filters</Link>}
        </div>
        {archive.bands.length ? (
          <BandList bands={archive.bands} />
        ) : <p className="empty-state">{q || city || region ? "No bands match these filters. Try a different search or clear the location." : "No bands have been published yet."}</p>}
      </section>
    </>
  );
}
