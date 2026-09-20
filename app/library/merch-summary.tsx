"use client";

import { useEffect, useState } from "react";
import { merchPrice, type MerchItem } from "@/catalogue/merch";

type Summary = Pick<MerchItem, "title" | "band" | "pricePaise" | "availability"> & { destination: string };

export function MerchSummary({ slug }: { slug: string }) {
  const [summary, setSummary] = useState<Summary | "unavailable" | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`/api/library/merch/${encodeURIComponent(slug)}`, { cache: "no-store" })
      .then(async (response) => response.ok ? await response.json() as Summary : "unavailable" as const)
      .then((value) => { if (active) setSummary(value); })
      .catch(() => { if (active) setSummary("unavailable"); });
    return () => { active = false; };
  }, [slug]);

  if (!summary) return <span className="muted">Checking listing…</span>;
  if (summary === "unavailable") return <span className="muted">Listing unavailable</span>;
  return <>
    <span className="entry-title">{summary.title}</span>
    <span className="muted">{summary.band} · {merchPrice(summary.pricePaise)} · {summary.availability} · {summary.destination}</span>
  </>;
}
