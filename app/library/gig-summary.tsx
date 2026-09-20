"use client";

import { useEffect, useState } from "react";
import { gigDateLabel, gigTimeLabel, type Gig } from "@/catalogue/gigs";

type Summary = Pick<Gig, "startsAt" | "status" | "city" | "region">;

export function GigSummary({ slug, plan }: { slug: string; plan?: string }) {
  const [summary, setSummary] = useState<Summary | "unavailable" | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`/api/library/gigs/${encodeURIComponent(slug)}`, { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) return "unavailable" as const;
        return await response.json() as Summary;
      })
      .then((value) => { if (active) setSummary(value); })
      .catch(() => { if (active) setSummary("unavailable"); });
    return () => { active = false; };
  }, [slug]);

  if (!summary) return <span className="muted">{plan ?? "Saved"} · Checking gig status…</span>;
  if (summary === "unavailable") return <span className="muted">{plan ?? "Saved"} · Gig details unavailable</span>;
  return <span className="muted">{plan ?? "Saved"} · {summary.status}
    {" · "}{gigDateLabel(summary.startsAt)} · {gigTimeLabel(summary.startsAt)} IST
    {" · "}{summary.city ?? summary.region}</span>;
}
