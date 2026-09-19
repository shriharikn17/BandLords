import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { getMerchItem } from "@/catalogue/client";
import { gigLink } from "@/catalogue/gigs";
import { merchPrice } from "@/catalogue/merch";
import { Artwork, PreviewNotice } from "../../archive-ui";
import { LibraryButton } from "../../library-button";

const load = cache(getMerchItem);
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const entry = await load((await params).slug);
  return { title: entry?.record.title ?? "Merch unavailable", robots: entry?.demo ? { index: false, follow: false } : undefined };
}

export default async function MerchDetail({ params }: Props) {
  const entry = await load((await params).slug);
  if (!entry) notFound();
  const { record: item, demo } = entry;
  const destination = gigLink(item.externalUrl);
  return (
    <>
      <Link className="back-link" href="/merch">← Merch</Link>
      <PreviewNotice demo={demo} records="Merch listings" />
      <section className="detail-hero">
        <Artwork src={item.artwork} title={item.title} className="detail-art" />
        <div>
          <h1>{item.title}</h1>
          <p className="detail-copy"><Link className="inline-link" href={`/bands/${encodeURIComponent(item.bandSlug)}`}>{item.band}</Link></p>
          <dl className="detail-facts">
            <div><dt>Price</dt><dd>{merchPrice(item.pricePaise)}</dd></div>
            <div><dt>Availability</dt><dd>{item.availability}</dd></div>
            {item.variants.length > 0 && <div><dt>Variants</dt><dd>{item.variants.join(", ")}</dd></div>}
          </dl>
          {item.description && <p className="detail-copy">{item.description}</p>}
          <div className="listen-links">
            {destination ? <a className="action" href={destination}>Visit band merch site ↗</a>
              : <Link className="action" href="/merch/coming-soon">Coming Soon</Link>}
          </div>
          <LibraryButton entry={{ kind: "merch", slug: item.slug, title: item.title }} />
        </div>
      </section>
    </>
  );
}
