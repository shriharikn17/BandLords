"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <section className="browse-section" aria-labelledby="unavailable">
      <h1 id="unavailable">Archive unavailable</h1>
      <p className="muted detail-copy">We couldn’t load the archive. Try again in a moment.</p>
      <button className="action" type="button" onClick={reset}>Try again</button>
    </section>
  );
}
