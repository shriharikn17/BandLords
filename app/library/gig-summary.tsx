"use client";

import { memo } from "react";
import { useSummary } from "./use-summary";
import { gigDateLabel, gigWhen, scheduled, type Gig } from "@/catalogue/gigs";

type Summary = Pick<Gig, "startsAt" | "localDate" | "sales" | "previousDate" | "status" | "city" | "region">;

export const GigSummary = memo(function GigSummary({ slug, plan }: { slug: string; plan?: string }) {
  const summary = useSummary<Summary>("gigs", slug);

  if (!summary) return <span className="muted">{plan ?? "Saved"} · Checking gig status…</span>;
  if (summary === "unavailable") return <span className="muted">{plan ?? "Saved"} · Gig details unavailable</span>;
  return <span className="muted">{summary.sales || !scheduled(summary) ? "Saved" : plan ?? "Saved"} · {summary.status}
    {scheduled(summary) && summary.sales === "Sold out" && " · Sold out"}
    {" · "}{gigWhen(summary)}{summary.previousDate && ` · Previously ${gigDateLabel(summary.previousDate)}`}
    {" · "}{summary.city ?? summary.region}</span>;
});
