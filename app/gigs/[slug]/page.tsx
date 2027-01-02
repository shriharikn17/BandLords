import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { getGig } from "@/catalogue/client";
import { gigDateLabel, gigDay, gigLink, gigTimeLabel } from "@/catalogue/gigs";
import { Artwork, PreviewNotice } from "../../archive-ui";
import { GigPlanControl } from "../gig-plan";
import "../gigs.css";

const loadGig = cache(getGig);
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const entry = await loadGig((await params).slug);
  return {
    title: entry?.record.title ?? "Gig unavailable",
    description: entry?.record.description ?? undefined,
    robots: entry?.demo ? { index: false, follow: false } : undefined
  };
}

export default async function GigPage({ params }: Props) {
  const entry = await loadGig((await params).slug);
  if (!entry) notFound();
  const { record: gig, demo } = entry;
  const past = gigDay(gig.startsAt) < gigDay(new Date());
  const canBuy = !past && (gig.status === "Scheduled" || gig.status === "Rescheduled");
  const tickets = canBuy ? gigLink(gig.ticketUrl) : null;
  const source = gigLink(gig.sourceUrl);

  return (
    <>
      <Link className="back-link" href="/gigs">← Gigs</Link>
      <PreviewNotice demo={demo} records="Gigs, venues, and lineups" />
      <section className={gig.artwork ? "detail-hero" : "track-hero"}>
        {gig.artwork && <Artwork src={gig.artwork} title={gig.title} className="detail-art" />}
        <div>
          <p className="gig-eyebrow">{gig.kind}{gig.genres.length ? ` · ${gig.genres.join(" / ")}` : ""}</p>
          <h1>{gig.title}</h1>
          {(past || gig.status !== "Scheduled") && <p className="gig-detail-status">
            {gig.status !== "Scheduled" && <span className="gig-status">{gig.status}</span>}
            {past && <span className="gig-status">Past event</span>}
          </p>}
          <dl className="detail-facts">
            <div>
              <dt>{gig.status === "Postponed" || gig.status === "Cancelled" ? "Original schedule" : "Date and time"}</dt>
              <dd><time dateTime={gig.startsAt}>{gigDateLabel(gig.startsAt)} · {gigTimeLabel(gig.startsAt)} IST</time></dd>
            </div>
            <div><dt>Venue</dt><dd>{[gig.venue, gig.city, gig.region].filter(Boolean).join(", ")}</dd></div>
            <div><dt>Price</dt><dd>{gig.price ?? "Unlisted"}</dd></div>
            {gig.ageRestriction && <div><dt>Age restriction</dt><dd>{gig.ageRestriction}</dd></div>}
            {gig.applicationDeadline && <div>
              <dt>Application deadline</dt>
              <dd><time dateTime={gig.applicationDeadline}>{gigDateLabel(gig.applicationDeadline)} · {gigTimeLabel(gig.applicationDeadline)} IST</time></dd>
            </div>}
          </dl>
          {gig.description && <p className="detail-copy">{gig.description}</p>}
          <div className="gig-actions">
            {tickets && <a className="action" href={tickets}>Official tickets ↗</a>}
            <GigPlanControl slug={gig.slug} title={gig.title} />
          </div>
          <div className="gig-source">
            {canBuy && !tickets && <p className="muted">Ticket link unlisted.</p>}
            {source && <a className="inline-link" href={source}>Official event source ↗</a>}
            <Link className="inline-link" href={{ pathname: "/submit", query: { kind: "gig", target: gig.slug } }}>
              Correct listing
            </Link>
          </div>
        </div>
      </section>
      <section className="browse-section" aria-labelledby="lineup-heading">
        <h2 id="lineup-heading">Lineup</h2>
        {gig.lineup.length ? (
          <ol className="archive-list">
            {gig.lineup.map((act, index) => (
              <li key={index}>
                {act.slug ? (
                  <Link className="entry-row" href={`/bands/${encodeURIComponent(act.slug)}`}>
                    <span className="entry-title">{act.name}</span><span aria-hidden="true" className="entry-arrow">↗</span>
                  </Link>
                ) : <p className="entry-row"><span className="entry-title">{act.name}</span></p>}
              </li>
            ))}
          </ol>
        ) : <p className="muted">Lineup unlisted.</p>}
      </section>
    </>
  );
}
