import { gigActions, gigDate, gigDay, type GigDetail, type GigFilters } from "../catalogue/gigs";
import type { Band } from "../catalogue/types";

export function demoGigs(bands: Band[]) {
  const [basalt, tidal, winter] = bands.map(({ name, slug }) => ({ name, slug }));
  const today = new Date(`${gigDay(new Date())}T18:30:00+05:30`);
  const eventTime = (days: number) => new Date(today.getTime() + days * 86_400_000).toISOString();
  const defaults = {
    kind: "Show", status: "Scheduled", artwork: null, price: null, ageRestriction: null,
    ticketUrl: null, sourceUrl: null, applicationDeadline: null
  } as const;
  const events: GigDetail[] = [
    {
      ...defaults, slug: "amplifier-night", title: "Amplifier Night", startsAt: eventTime(4),
      venue: "Iron Room", city: "Bengaluru", region: "Karnataka", genres: ["Progressive metal", "Post-rock"],
      description: "A double bill with Basalt Veil and Tidal Static.", lineup: [basalt, tidal]
    },
    {
      ...defaults, slug: "after-the-monsoon", title: "After the Monsoon", kind: "Festival", startsAt: eventTime(12),
      venue: "Harbour Stage", city: "Kochi", region: "Kerala", genres: ["Post-rock", "Doom metal"],
      description: "An evening of instrumental post-rock and doom metal by the harbour.", lineup: [tidal, winter],
      status: "Rescheduled"
    },
    {
      ...defaults, slug: "highland-heavy", title: "Highland Heavy", kind: "Competition", startsAt: eventTime(20),
      venue: "Ridge Hall", city: "Shillong", region: "Meghalaya", genres: ["Doom metal"],
      description: "A showcase for emerging heavy bands with a guest set by Winter Gallows.", lineup: [winter],
      applicationDeadline: eventTime(14)
    },
    {
      ...defaults, slug: "low-end-social", title: "Low End Social", startsAt: eventTime(26),
      venue: "Iron Room", city: "Bengaluru", region: "Karnataka", genres: ["Progressive metal"],
      description: "This show has been cancelled.", lineup: [basalt], status: "Cancelled"
    },
    {
      ...defaults, slug: "feedback-room", title: "Feedback Room", startsAt: eventTime(-8),
      venue: "Harbour Stage", city: "Kochi", region: "Kerala", genres: ["Post-rock"],
      description: "A post-rock set from Tidal Static.", lineup: [tidal]
    }
  ];
  return events;
}

export function listGigs(events: GigDetail[], filters: GigFilters) {
  const { q, city, region, genre, band, from, to, history } = filters;
  const sorted = (values: string[]) => [...new Set(values)].sort();
  const now = new Date();
  const term = q?.toLowerCase();
  const gigs = events.filter((event) => {
    const day = gigDate(event);
    return (history === "1" || gigActions(event, now).upcoming)
      && (!term || event.title.toLowerCase().includes(term))
      && (!city || city === event.city) && (!region || region === event.region)
      && (!genre || event.genres.includes(genre)) && (!band || event.lineup.some((act) => act.slug === band))
      && (!from || day >= from) && (!to || day <= to);
  }).sort((left, right) => (history === "1" ? -1 : 1) * (gigDate(left).localeCompare(gigDate(right)) || (left.startsAt ?? "").localeCompare(right.startsAt ?? "")))
    .map(({ slug, title, kind, startsAt, venue, city, region, genres, status, localDate, sales, previousDate }) =>
      ({ slug, title, kind, startsAt, venue, city, region, genres, status, localDate, sales, previousDate }));
  return {
    gigs,
    cities: sorted(events.flatMap((event) => event.city && (!region || event.region === region) ? [event.city] : [])),
    regions: sorted(events.map((event) => event.region)),
    genres: sorted(events.flatMap((event) => event.genres))
  };
}
