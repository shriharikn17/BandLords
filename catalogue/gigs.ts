import type { Gateway } from "./types";
import { readFilter } from "./filters";

export type Gig = {
  slug: string;
  title: string;
  kind: "Show" | "Festival" | "Competition";
  startsAt: string | null;
  localDate?: string;
  sales?: "Available" | "Sold out" | "Unknown" | "Closed";
  revision?: string;
  checkedAt?: string;
  dispute?: string | null;
  previousDate?: string | null;
  venue: string | null;
  city: string | null;
  region: string;
  genres: string[];
  status: "Scheduled" | "Rescheduled" | "Postponed" | "Cancelled" | "Completed" | "Sold out";
};

export type GigDetail = Gig & {
  description: string | null;
  artwork: string | null;
  price: string | null;
  ageRestriction: string | null;
  ticketUrl: string | null;
  sourceUrl: string | null;
  applicationDeadline: string | null;
  organiser?: string;
  admission?: "Free" | "Paid" | "Unknown";
  doorPrice?: string | null;
  cover?: string | null;
  registration?: string | null;
  capacity?: string | null;
  mapUrl?: string | null;
  order?: "Performance" | "Poster";
  lineup: { name: string; slug: string | null; setTime?: string | null; gateway?: Gateway | null }[];
};

export type GigFilters = {
  q?: string;
  city?: string;
  region?: string;
  genre?: string;
  band?: string;
  from?: string;
  to?: string;
  history?: "1";
};

export type GigSchedule = { gigs: Gig[]; cities: string[]; regions: string[]; genres: string[] };

const indiaZone = "Asia/Kolkata";
const dayKey = new Intl.DateTimeFormat("en-CA", {
  timeZone: indiaZone, year: "numeric", month: "2-digit", day: "2-digit"
});
const dateLabel = new Intl.DateTimeFormat("en-IN", {
  timeZone: indiaZone, weekday: "long", day: "numeric", month: "long", year: "numeric"
});
const timeLabel = new Intl.DateTimeFormat("en-IN", {
  timeZone: indiaZone, hour: "numeric", minute: "2-digit", hour12: true
});

export const gigDay = (value: string | Date) => dayKey.format(new Date(value));
export const dayNumber = (day: string) => Math.floor(Date.parse(`${day}T00:00:00Z`) / 86_400_000);
export const gigDateLabel = (value: string) => dateLabel.format(new Date(value));
export const gigTimeLabel = (value: string) => timeLabel.format(new Date(value));

export function gigDate(gig: Pick<Gig, "localDate" | "startsAt">) {
  return gig.localDate ?? gigDay(gig.startsAt!);
}

export function gigWhen(gig: Pick<Gig, "localDate" | "startsAt">) {
  const date = gigDateLabel(gigDate(gig));
  return gig.startsAt ? `${date} · ${gigTimeLabel(gig.startsAt)} IST` : date;
}

export function reviewedLink(value: string | null) {
  const url = gigLink(value);
  return url && /^https:\/\/(?:in\.bookmyshow\.com|www\.skillboxes\.com)\/events\/[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)?$/.test(url)
    ? url : null;
}

export function scheduled(gig: Pick<Gig, "status">) {
  return gig.status === "Scheduled" || gig.status === "Rescheduled" || gig.status === "Sold out";
}

export function gigActions(gig: GigDetail, now = new Date()) {
  const upcoming = scheduled(gig) && gigDate(gig) >= gigDay(now);
  const age = now.getTime() - Date.parse(gig.checkedAt ?? "");
  const imminent = gig.startsAt ? Date.parse(gig.startsAt) - now.getTime() <= 72 * 3600000
    : dayNumber(gigDate(gig)) - dayNumber(gigDay(now)) <= 3;
  const tickets = upcoming && !!gig.revision && gig.status !== "Sold out" && gig.sales === "Available"
    && (!gig.startsAt || Date.parse(gig.startsAt) > now.getTime())
    && !gig.dispute && age >= 0 && age <= (imminent ? 72 : 168) * 3600000
    && !!reviewedLink(gig.sourceUrl) && !!reviewedLink(gig.ticketUrl);
  return { upcoming, tickets };
}

export function readGigFilters(query: Record<string, unknown>, now = new Date()): GigFilters {
  const day = (value: unknown) => {
    if (typeof value !== "string" || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) return;
    const parsed = new Date(`${value}T00:00:00Z`);
    if (Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value) return value;
  };
  const today = gigDay(now);
  const weekday = new Date(today).getUTCDay();
  const weekend = dayNumber(today) + (weekday ? 6 - weekday : -1);
  const iso = (number: number) => new Date(number * 86400000).toISOString().slice(0, 10);
  const range = query.when === "today" ? { from: today, to: today }
    : query.when === "weekend" ? { from: iso(weekend), to: iso(weekend + 1) } : {};
  return {
    q: readFilter(query.q), city: readFilter(query.city), region: readFilter(query.region),
    genre: readFilter(query.genre), band: readFilter(query.band),
    from: day(query.from), to: day(query.to), ...range, history: query.history === "1" ? "1" : undefined
  };
}

export function gigLink(value: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}
