import { readFilter } from "./filters";

export type Gig = {
  slug: string;
  title: string;
  kind: "Show" | "Festival" | "Competition";
  startsAt: string;
  venue: string | null;
  city: string | null;
  region: string;
  genres: string[];
  status: "Scheduled" | "Rescheduled" | "Postponed" | "Cancelled" | "Sold out";
};

export type GigDetail = Gig & {
  description: string | null;
  artwork: string | null;
  price: string | null;
  ageRestriction: string | null;
  ticketUrl: string | null;
  sourceUrl: string | null;
  applicationDeadline: string | null;
  lineup: { name: string; slug: string | null }[];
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

export function readGigFilters(query: Record<string, unknown>): GigFilters {
  const day = (value: unknown) => {
    if (typeof value !== "string" || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) return;
    const parsed = new Date(`${value}T00:00:00Z`);
    if (Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value) return value;
  };
  return {
    q: readFilter(query.q), city: readFilter(query.city), region: readFilter(query.region),
    genre: readFilter(query.genre), band: readFilter(query.band),
    from: day(query.from), to: day(query.to), history: query.history === "1" ? "1" : undefined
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
