import type { Metadata } from "next";
import Link from "next/link";
import { getMerch } from "@/catalogue/client";
import { merchCategories, merchPrice, readMerchFilters } from "@/catalogue/merch";
import { Artwork, PreviewNotice } from "../archive-ui";

export const metadata: Metadata = { title: "Merch" };

export default async function MerchPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const filters = readMerchFilters(await searchParams);
  const { demo, items, bands, regions, genres } = await getMerch(filters);
  const filtered = Object.values(filters).some((value) => value !== undefined);
  const artist = bands.find(({ slug }) => slug === filters.band);
  const fields = [
    { label: "Band", name: "band", all: "All bands", options: bands.map(({ slug, name }) => [slug, name]) },
    { label: "State or territory", name: "region", all: "All India", options: regions.map((region) => [region, region]) },
    { label: "Genre", name: "genre", all: "All genres", options: genres.map((genre) => [genre, genre]) },
    { label: "Category", name: "category", all: "All categories", options: merchCategories.map((category) => [category, category]) }
  ] as const;

  return (
    <>
      {(demo || filtered) && <meta name="robots" content={demo ? "noindex, nofollow" : "noindex, follow"} />}
      <PreviewNotice demo={demo} records="Merch listings" />
      <section className="archive-hero">
        <div className="hero-copy"><h1>{artist ? `${artist.name} merch` : "Merch"}</h1>
          <p>Explore music and merchandise from Indian rock and metal bands.</p></div>
      </section>
      <section className="browse-section" aria-label="Merch catalogue">
        <form className="workspace-filters" action="/merch" aria-label="Filter merchandise">
          {fields.map(({ label, name, all, options }) => (
            <label className="form-field" key={name}><span>{label}</span>
              <select name={name} defaultValue={filters[name] ?? ""}>
                <option value="">{all}</option>
                {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
              </select>
            </label>
          ))}
          <label className="form-field"><span>Max price (₹)</span>
            <input type="number" name="max" min={0} max={999999} step={1} defaultValue={filters.max} />
          </label>
          <button className="action">Filter merch</button>
        </form>
        <div className="result-bar"><p>{items.length} {items.length === 1 ? "listing" : "listings"}</p>
          {filtered && <Link href="/merch">Clear filters</Link>}</div>
        {items.length ? <ul className="merch-grid">
          {items.map((item) => (
            <li key={item.slug}>
              <Link href={`/merch/${encodeURIComponent(item.slug)}`}>
                <Artwork src={item.artwork} title={item.title} className="merch-art" />
                <span className="merch-card-copy"><span className="entry-title">{item.title}</span>
                  <span className="muted">{item.band} · {item.category}</span>
                  <strong>{merchPrice(item.pricePaise)}</strong></span>
              </Link>
            </li>
          ))}
        </ul> : <p className="empty-state">{filtered ? "No listings match these filters." : "No merchandise has been published yet."}</p>}
      </section>
    </>
  );
}
