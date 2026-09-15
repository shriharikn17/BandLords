import { ArchiveBack } from "./archive-ui";

export default function NotFound() {
  return (
    <section className="browse-section" aria-labelledby="missing">
      <h1 id="missing">Entry not found</h1>
      <p className="muted detail-copy">This entry may have moved or may be unavailable.</p>
      <ArchiveBack />
    </section>
  );
}
