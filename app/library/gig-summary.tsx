"use client";

import { memo } from "react";
import { useSummary } from "./use-summary";
import { gigDateLabel, gigTimeLabel, type Gig } from "@/catalogue/gigs";

type Summary = Pick<Gig, "startsAt" | "status" | "city" | "region">;

export const GigSummary = memo(function GigSummary({ slug, plan }: { slug: string; plan?: string }) {
  const summary = useSummary<Summary>("gigs", slug);

  if (!summary) return <span className="muted">{plan ?? "Saved"} · Checking gig status…</span>;
  if (summary === "unavailable") return <span className="muted">{plan ?? "Saved"} · Gig details unavailable</span>;
  return <span className="muted">{plan ?? "Saved"} · {summary.status}
    {" · "}{gigDateLabel(summary.startsAt)} · {gigTimeLabel(summary.startsAt)} IST
    {" · "}{summary.city ?? summary.region}</span>;
});
