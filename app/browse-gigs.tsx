import Link from "next/link";
import type { Gig } from "@/catalogue/gigs";
import { gigDateLabel, gigTimeLabel } from "@/catalogue/gigs";

export function BrowseGigs({ gigs }: { gigs: Gig[] }) {
  if (!gigs.length) return <p className="empty-state">No upcoming gigs are listed for this selection.</p>;
  return <ul className="archive-list">{gigs.map((gig) => <li key={gig.slug}>
    <Link className="entry-row" href={`/gigs/${encodeURIComponent(gig.slug)}`}>
      <span className="entry-primary">
        <span className="entry-title">{gig.title}</span>
        <span className="muted">{gigDateLabel(gig.startsAt)} · {gigTimeLabel(gig.startsAt)} IST · {gig.city ?? gig.region}</span>
      </span>
      <span aria-hidden="true" className="entry-arrow">↗</span>
    </Link>
  </li>)}</ul>;
}
