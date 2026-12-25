"use client";

import { memo } from "react";
import { useSummary } from "./use-summary";
import { merchPrice, type MerchItem } from "@/catalogue/merch";

type Summary = Pick<MerchItem, "title" | "band" | "pricePaise" | "availability"> & { destination: string };

export const MerchSummary = memo(function MerchSummary({ slug }: { slug: string }) {
  const summary = useSummary<Summary>("merch", slug);

  if (!summary) return <span className="muted">Checking listing…</span>;
  if (summary === "unavailable") return <span className="muted">Listing unavailable</span>;
  return <>
    <span className="entry-title">{summary.title}</span>
    <span className="muted">{summary.band} · {merchPrice(summary.pricePaise)} · {summary.availability} · {summary.destination}</span>
  </>;
});
