import type { Metadata } from "next";
import Link from "next/link";
import { getBand, getGigs } from "@/catalogue/client";
import { gigDateLabel, gigDate, gigTimeLabel, readGigFilters, scheduled, type Gig } from "@/catalogue/gigs";
import { PreviewNotice } from "../archive-ui";
import "./gigs.css";

export const metadata: Metadata = { title: "Gigs" };

export default async function GigsPage({
  searchParams
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const filters = readGigFilters(query);
  const { q, city, region, genre, band, from, to, history } = filters;
  const invalidRange = from && to && from > to;
  const [schedule, artist] = await Promise.all([
    getGigs(invalidRange ? { q, city, region, genre, band, history } : filters),
    band ? getBand(band) : null
  ]);
  const days = new Map<string, Gig[]>();
  for (const gig of invalidRange ? [] : schedule.gigs) {
    const date = gigDate(gig);
    const events = days.get(date);
    if (events) events.push(gig);
    else days.set(date, [gig]);
  }
  const options = (items: string[], selected?: string) =>
    selected && !items.includes(selected) ? [...items, selected] : items;
  const filtered = Object.values(filters).some(Boolean);

  return (
    <>
      {(schedule.demo || filtered) && <meta name="robots" content={schedule.demo ? "noindex, nofollow" : "noindex, follow"} />}
      <PreviewNotice demo={schedule.demo} records="Gigs, venues, and lineups" />
      <section className="archive-hero">
        <div className="hero-copy">
          <h1>{artist ? `${artist.record.name} gigs` : "Gigs"}</h1>
          <p>Browse rock and metal shows, festivals, and competitions across India.</p>
        </div>
      </section>
      <section className="browse-section" aria-label="Gig calendar">
        <form action="/gigs" method="get" className="filter-bar gig-filters" aria-label="Filter gigs">
          {band && <input type="hidden" name="band" value={band} />}
          {q && <input type="hidden" name="q" value={q} />}
          <label>
            <span>State or territory</span>
            <select name="region" defaultValue={region ?? ""}>
              <option value="">All India</option>
              {options(schedule.regions, region).map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
          <label>
            <span>City</span>
            <select name="city" defaultValue={city ?? ""}>
              <option value="">All cities</option>
              {options(schedule.cities, city).map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
          <label>
            <span>When</span>
            <select name="when" defaultValue={query.when === "today" || query.when === "weekend" ? query.when : ""}>
              <option value="">Any date</option>
              <option value="today">Today</option>
              <option value="weekend">This weekend</option>
            </select>
          </label>
          {genre && <input type="hidden" name="genre" value={genre} />}
          <label>
            <span>From date</span>
            <input type="date" name="from" defaultValue={query.when ? "" : from} />
          </label>
          <label>
            <span>To date</span>
            <input type="date" name="to" defaultValue={query.when ? "" : to} />
          </label>
          <label className="gig-history">
            <input type="checkbox" name="history" value="1" defaultChecked={history === "1"} />
            <span>Include past, postponed and cancelled gigs</span>
          </label>
          <button className="action" type="submit">Filter gigs</button>
        </form>
        <div className="result-bar">
          <p>{invalidRange ? "Check the date range" : `${schedule.gigs.length} ${schedule.gigs.length === 1 ? "gig" : "gigs"}`}</p>
          {filtered && <Link href="/gigs">Clear filters</Link>}
        </div>
        {invalidRange && <p className="empty-state">Choose a to date on or after the from date.</p>}
        {!invalidRange && days.size === 0 && <p className="empty-state">
          {filtered ? "No gigs match these filters." : "No upcoming gigs are listed yet."}{" "}
          <Link className="inline-link" href="/gigs">All India</Link>{" · "}
          <Link className="inline-link" href="/submit?kind=gig">Tip a gig</Link>
        </p>}
        {Array.from(days, ([day, gigs]) => (
          <section className="gig-day" key={day} aria-labelledby={`day-${day}`}>
            <h2 id={`day-${day}`}><time dateTime={day}>{gigDateLabel(day)}</time></h2>
            <ul className="archive-list">
              {gigs.map((gig) => (
                <li key={gig.slug}>
                  <Link className="entry-row" href={`/gigs/${encodeURIComponent(gig.slug)}`}>
                    {gig.startsAt && <time className="gig-time" dateTime={gig.startsAt}>{gigTimeLabel(gig.startsAt)} IST</time>}
                    <span className="entry-primary">
                      <span className="entry-title">{gig.title}</span>
                      <span className="muted">{[gig.venue, gig.city, gig.region].filter(Boolean).join(", ")}</span>
                      <span className="gig-summary">{gig.kind} · {gig.genres.join(" / ") || "Genre unlisted"}</span>
                      {gig.sales === "Sold out" && scheduled(gig) && <span className="gig-status">Sold out</span>}
                      {gig.dispute && <span className="gig-status">Details disputed</span>}
                      {gig.status !== "Scheduled" && <span className="gig-status">{gig.status}</span>}
                    </span>
                    <span aria-hidden="true" className="entry-arrow">↗</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </section>
    </>
  );
}
