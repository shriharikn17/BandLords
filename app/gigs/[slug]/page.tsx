import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { getGig } from "@/catalogue/client";
import { gigActions, gigDate, gigDateLabel, gigDay, gigTimeLabel, gigWhen, reviewedLink } from "@/catalogue/gigs";
import { Artwork, PreviewNotice } from "../../archive-ui";
import { LibraryButton } from "../../library-button";
import { Lineup } from "../lineup";
import "../gigs.css";

const loadGig = cache(getGig);
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const entry = await loadGig((await params).slug);
  return {
    title: entry?.record.title ?? "Gig unavailable",
    description: entry?.record.description ?? undefined,
    robots: entry?.demo || !entry?.record.revision ? { index: false, follow: false } : undefined
  };
}

export default async function GigPage({ params }: Props) {
  const entry = await loadGig((await params).slug);
  if (!entry) notFound();
  const { record: gig, demo } = entry;
  const past = gigDate(gig) < gigDay(new Date());
  const { upcoming, tickets } = gigActions(gig);
  const source = gig.revision ? reviewedLink(gig.sourceUrl) : null;
  const map = gig.mapUrl && /^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=[a-zA-Z0-9%+.,_-]+$/.test(gig.mapUrl)
    ? gig.mapUrl : null;
  return (
    <>
      <Link className="back-link" href="/gigs">← Gigs</Link>
      <PreviewNotice demo={demo} records="Gigs, venues, and lineups" />
      <section className={gig.artwork ? "detail-hero" : "track-hero"}>
        {gig.artwork && <Artwork src={gig.artwork} title={gig.title} className="detail-art" />}
        <div>
          <p className="gig-eyebrow">{gig.kind}{gig.genres.length ? ` · ${gig.genres.join(" / ")}` : ""}</p>
          <h1>{gig.title}</h1>
          <p className="gig-detail-status">
            <span className="gig-status">{gig.status}</span>
            {gig.sales && upcoming && <span className="gig-status">{gig.sales === "Available" && !tickets ? "Check availability" : gig.sales}</span>}
            {past && <span className="gig-status">Past event</span>}
          </p>
          {gig.dispute && <p className="detail-copy">Details disputed. {gig.dispute}</p>}
          {!demo && !source && <p className="muted">Awaiting source review.</p>}
          <dl className="detail-facts">
            <div>
              <dt>{gig.status === "Postponed" || gig.status === "Cancelled" ? "Original schedule" : "Date and time"}</dt>
              <dd><time dateTime={gig.startsAt ?? gigDate(gig)}>{gigWhen(gig)}</time></dd>
            </div>
            {gig.previousDate && <div><dt>Previous date</dt><dd>{gigDateLabel(gig.previousDate)}</dd></div>}
            {gig.organiser && <div><dt>Organiser</dt><dd>{gig.organiser}</dd></div>}
            <div><dt>Venue</dt><dd>{[gig.venue, gig.city, gig.region].filter(Boolean).join(", ")}
              {map && <> · <a className="inline-link" href={map}>Map ↗</a></>}</dd></div>
            {gig.admission && <div><dt>Admission</dt><dd>{gig.admission}</dd></div>}
            <div><dt>{gig.revision ? "Advance price" : "Price"}</dt><dd>{gig.price ?? "Unlisted"}</dd></div>
            {gig.doorPrice && <div><dt>Door price</dt><dd>{gig.doorPrice}</dd></div>}
            {gig.cover && <div><dt>Cover</dt><dd>{gig.cover}</dd></div>}
            {gig.registration && <div><dt>Registration</dt><dd>{gig.registration}</dd></div>}
            {gig.capacity && <div><dt>Capacity</dt><dd>{gig.capacity}</dd></div>}
            {gig.ageRestriction && <div><dt>Age restriction</dt><dd>{gig.ageRestriction}</dd></div>}
            {gig.applicationDeadline && <div>
              <dt>Application deadline</dt>
              <dd><time dateTime={gig.applicationDeadline}>{gigDateLabel(gig.applicationDeadline)} · {gigTimeLabel(gig.applicationDeadline)} IST</time></dd>
            </div>}
          </dl>
          {gig.description && <p className="detail-copy">{gig.description}</p>}
          <div className="gig-actions">
            {tickets && <a className="action" href={`/api/gigs/${encodeURIComponent(gig.slug)}/tickets?revision=${gig.revision}`}>Official tickets ↗</a>}
            {upcoming && (demo || source) && <LibraryButton entry={{ kind: "gigs", slug: gig.slug, title: gig.title }} />}
          </div>
          <div className="gig-source">
            {gig.checkedAt && <span className="muted">Checked {gigDateLabel(gig.checkedAt)}</span>}
            {source && <a className="inline-link" href={source}>Official event source ↗</a>}
            <Link className="inline-link" href={{ pathname: "/submit", query: { kind: "gig", target: gig.slug } }}>
              Correct listing
            </Link>
          </div>
        </div>
      </section>
      <Lineup lineup={gig.lineup} order={gig.order} />
    </>
  );
}
