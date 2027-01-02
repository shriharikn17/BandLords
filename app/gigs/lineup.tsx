"use client";

import Link from "next/link";
import { useState } from "react";
import type { GigDetail } from "@/catalogue/gigs";
import { gatewaySource } from "@/catalogue/metadata";
import { GatewayPlayer } from "../gateway-player";

export function Lineup({ lineup, order }: Pick<GigDetail, "lineup" | "order">) {
  const playable = lineup.filter(({ slug, gateway }) =>
    slug && gateway && gateway.reason.trim() && gatewaySource(gateway.url));
  const [index, setIndex] = useState(0);
  const act = playable[index];

  return <section className="browse-section" aria-labelledby="lineup-heading">
    <h2 id="lineup-heading">{act ? "Hear the Lineup" : "Lineup"}</h2>
    <p className="muted">{order && `${order} order · `}{`${playable.length} of ${lineup.length} playable`}</p>
    <ol className="archive-list" aria-label="Lineup">
      {lineup.map((slot, position) => <li key={position}>
        <div className="entry-row">
          {slot.slug ? <Link className="entry-title" href={`/bands/${encodeURIComponent(slot.slug)}`}>{slot.name}</Link>
            : <span className="entry-title">{slot.name}</span>}
          {slot.setTime && <span>{slot.setTime} IST</span>}
        </div>
      </li>)}
    </ol>
    {act && <div className="gateway">
      <p aria-live="polite">{act.name} · {index + 1} of {playable.length}</p>
      <GatewayPlayer key={index} band={act.slug!} track={act.gateway!} />
      {playable.length > 1 && <button className="library-button" type="button"
        onClick={() => setIndex((index + 1) % playable.length)}>Next</button>}
    </div>}
  </section>;
}
