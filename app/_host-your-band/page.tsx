import { getBand } from "@/catalogue/client";
import { AccessLink, Field, MutationForm, Notice, PageIntro, previewMetadata, previewPage, type Search } from "../preview-ui";

export const metadata = previewMetadata("Host Your Band");

export default async function HostBandPage({ searchParams }: { searchParams: Search }) {
  const { state, viewer } = await previewPage();
  const query = await searchParams;
  const target = typeof query.band === "string" ? await getBand(query.band.slice(0, 120)) : null;
  const band = target?.record;
  const path = band ? `/host-your-band?band=${encodeURIComponent(band.slug)}` : "/host-your-band";
  const claims = viewer ? state.claims.filter(({ owner }) => owner === viewer.id) : [];

  return <>
    <PageIntro title="Host Your Band">{band ? `Request management access for ${band.name}.` : "Request a new band page or open an existing band page to submit a claim."}</PageIntro>
    <Notice value={query.notice} />
    <div className="browse-section workspace-grid">
      <section className="workspace-panel">
        <h2>{band ? "Claim request" : "New band request"}</h2>
        {viewer ? <MutationForm command="claim" path={path} fields={band ? { band: band.slug } : {}} button="Submit request">
          {!band && <>
            <Field label="Band name" name="name" required />
            <Field label="City" name="city" required />
            <Field label="State or territory" name="region" required />
            <Field label="Genre" name="genre" required />
          </>}
          <Field label="Your role in the band" name="role" required />
          <Field label="Contact email" type="email" name="contact" required />
          <Field label="Official band link" type="url" name="source" required max={700} />
          <Field label="Review notes" type="textarea" name="notes" max={2000} />
        </MutationForm> : <p><AccessLink path={path} /> to submit a request.</p>}
      </section>
      {viewer && <section className="workspace-panel">
        <h2>Your requests</h2>
        {claims.length ? <ul>{claims.map((claim) => <li className="workspace-row" key={claim.id}>
          <strong>{claim.name}</strong><p>{claim.status}</p>{claim.review && <p>{claim.review}</p>}
        </li>)}</ul> : <p className="muted">You haven’t submitted a request.</p>}
      </section>}
    </div>
  </>;
}
