import Link from "next/link";
import { merchCategories } from "@/catalogue/merch";
import { getBand } from "@/catalogue/client";
import { AccessLink, Field, MutationForm, Notice, PageIntro, previewMetadata, previewPage, Select, type Search } from "../preview-ui";

export const metadata = previewMetadata("Artist Portal");

export default async function ArtistPortalPage({ searchParams }: { searchParams: Search }) {
  const { state, viewer } = await previewPage();
  const query = await searchParams;
  const managed = viewer ? state.bands.filter(({ manager }) => manager === viewer.id) : [];
  const band = typeof query.band === "string" ? managed.find(({ slug }) => slug === query.band) : managed[0];
  const archive = band ? await getBand(band.slug) : null;
  const path = band ? `/artist-portal?band=${encodeURIComponent(band.slug)}` : "/artist-portal";

  return <>
    <PageIntro title="Artist Portal">Manage your band’s public profile and lineup.</PageIntro>
    <Notice value={query.notice} />
    <div className="browse-section workspace-stack">
      {!viewer ? <p><AccessLink path="/artist-portal" /> to manage your assigned bands.</p> : !band ?
        <p>Request management access from <Link className="inline-link" href="/host-your-band">Host Your Band</Link>.</p> : <>
          <nav aria-label="Managed bands" className="workspace-actions">
            {managed.map((item) => <Link className="library-button" aria-current={item.slug === band.slug ? "page" : undefined}
              key={item.slug} href={`/artist-portal?band=${item.slug}`}>{item.name}</Link>)}
          </nav>
          <div className="workspace-grid">
            <section className="workspace-panel"><h2>{band.name}</h2>
              <div className="workspace-actions">
                <Link className="inline-link" href={`/bands/${band.slug}`}>Public band page</Link>
                <Link className="inline-link" href={`/band-hq?band=${band.slug}`}>Band HQ</Link>
                <Link className="inline-link" href="/community">Publish an announcement</Link>
              </div>
              <MutationForm command="biography" path={path} fields={{ band: band.slug }} button="Publish biography">
                <Field label="Public biography" type="textarea" name="biography" value={band.biography || archive?.record.biography || ""} max={2400} required />
              </MutationForm>
            </section>
            <section className="workspace-panel"><h2>Lineup</h2>
              {band.members.map((member) => <article key={member.id} className="workspace-row">
                <h3>{member.name}</h3><p>{member.role} · {member.joined} · {member.left || "Current"}</p>
                {!member.left && <details><summary>Record departure</summary>
                  <MutationForm command="end-member" path={path} fields={{ band: band.slug, id: member.id }} button="Record departure">
                    <Field label="Departure date" type="date" name="date" required />
                  </MutationForm>
                </details>}
              </article>)}
              <MutationForm command="add-member" path={path} fields={{ band: band.slug }} button="Add lineup member">
                <Field label="Member name" name="name" required />
                <Field label="Instrument or role" name="role" required />
                <Field label="Join date" type="date" name="date" required />
              </MutationForm>
            </section>
          </div>
          <div className="workspace-grid">
            <section className="workspace-panel"><h2>Publish a release</h2>
              <MutationForm command="publish-release" path={path} fields={{ band: band.slug }} button="Publish release">
                <Field label="Release title" name="title" required />
                <Select label="Format" name="format" options={["Album", "EP", "Single", "Demo", "Split"].map((item) => [item, item])} />
                <Field label="Year" name="year" type="number" required />
                <Field label="First track title" name="track" required />
                <Field label="Official Spotify track link" name="spotify" type="url" max={700} />
                <Field label="Official YouTube video link" name="youtube" type="url" max={700} />
              </MutationForm>
            </section>
            <section className="workspace-panel"><h2>Publish a gig</h2>
              <MutationForm command="publish-gig" path={path} fields={{ band: band.slug }} button="Publish gig">
                <Field label="Gig title" name="title" required />
                <Field label="Date" name="date" type="date" required />
                <Field label="Time (IST)" name="time" type="time" required />
                <Field label="Venue" name="venue" required />
                <Field label="City" name="city" value={band.city} required />
                <Field label="State or territory" name="region" value={band.region} required />
                <Field label="Official event link" name="source" type="url" max={700} required />
                <Field label="Ticket link" name="ticket" type="url" max={700} />
                <Field label="Listed price" name="price" />
                <Field label="Description" name="description" type="textarea" max={1200} />
              </MutationForm>
            </section>
            <section className="workspace-panel"><h2>Publish merch</h2>
              <MutationForm command="publish-merch" path={path} fields={{ band: band.slug }} button="Publish merch">
                <Field label="Listing title" name="title" required />
                <Select label="Category" name="category" options={merchCategories.map((item) => [item, item])} />
                <Field label="Listed price in ₹" name="price" />
                <Field label="Variants (comma separated)" name="variants" max={300} />
                <Field label="External band merch link (optional)" name="link" type="url" max={700} />
                <Field label="Description" name="description" type="textarea" max={1200} required />
              </MutationForm>
            </section>
          </div>
          <div className="workspace-grid">
            {state.gigs?.some((item) => item.lineup[0]?.slug === band.slug) && <section className="workspace-panel"><h2>Published gigs</h2>
              {state.gigs.filter((item) => item.lineup[0]?.slug === band.slug).map((item) => <article className="workspace-row" key={item.slug}>
                <Link className="inline-link" href={`/gigs/${item.slug}`}>{item.title}</Link>
                <MutationForm command="gig-status" fields={{ band: band.slug, id: item.slug }} path={path} button="Update gig status">
                  <Select label="Status" name="status" value={item.status}
                    options={["Scheduled", "Rescheduled", "Postponed", "Cancelled", "Sold out"].map((value) => [value, value])} />
                  <Field label="New date (when rescheduling)" name="date" type="date" />
                  <Field label="New time in IST (when rescheduling)" name="time" type="time" />
                </MutationForm>
              </article>)}
            </section>}
            {state.merch?.some((item) => item.bandSlug === band.slug) && <section className="workspace-panel"><h2>Published merch</h2>
              {state.merch.filter((item) => item.bandSlug === band.slug).map((item) => <article className="workspace-row" key={item.slug}>
                <Link className="inline-link" href={`/merch/${item.slug}`}>{item.title}</Link>
                <MutationForm command="merch-status" fields={{ band: band.slug, id: item.slug }} path={path} button="Update availability">
                  <Select label="Availability" name="status" value={item.availability}
                    options={["Available", "Sold out", "Stock unconfirmed"].map((value) => [value, value])} />
                </MutationForm>
              </article>)}
            </section>}
          </div>
          <section className="workspace-panel"><h2>Audience activity</h2>
            <dl className="detail-facts"><div><dt>Profile visits in this preview</dt><dd>{state.metrics?.[band.slug]?.views ?? 0}</dd></div>
              <div><dt>Likes on band announcements</dt><dd>{state.posts.filter((post) => post.band === band.slug && !post.hidden)
                .reduce((total, post) => total + post.likes.length, 0)}</dd></div></dl>
          </section>
        </>}
    </div>
  </>;
}
