"use client";

import { useState } from "react";
import { setGigPlan, useLibrary, type GigPlan } from "../library-store";

export function GigPlanControl({ slug, title }: { slug: string; title: string }) {
  const entries = useLibrary();
  const [error, setError] = useState(false);
  const saved = entries?.find((item) => item.kind === "gigs" && item.slug === slug);

  function choose(plan: GigPlan | null) {
    try {
      setGigPlan({ kind: "gigs", slug, title }, plan);
      setError(false);
    } catch {
      setError(true);
    }
  }

  return <div className="library-controls">
    <div className="workspace-actions" role="group" aria-label="Your gig plan">
      {(["Interested", "Going"] as const).map((plan) => <button key={plan} type="button"
        className="library-button" aria-pressed={saved?.plan === plan} disabled={entries === null}
        onClick={() => choose(plan)}>{plan}</button>)}
      {saved && <button type="button" className="library-button" onClick={() => choose(null)}>Remove from library</button>}
    </div>
    {saved && <p className="muted">Saved {saved.plan ? `as ${saved.plan}` : "in your library"}.</p>}
    {error && <p role="alert" className="muted">Browser storage is unavailable. Your gig plan could not be updated.</p>}
  </div>;
}
