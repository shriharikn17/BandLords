import Link from "next/link";
import { AccessLink, Field, MutationForm, Notice, PageIntro, previewMetadata, previewPage, Select, type Search } from "../preview-ui";

export const metadata = previewMetadata("Musicians");

export default async function MusiciansPage({ searchParams }: { searchParams: Search }) {
  const { state, viewer } = await previewPage();
  const query = await searchParams;
  const profile = state.profiles.find(({ owner }) => owner === viewer?.id);
  const managed = state.bands.filter(({ manager }) => manager === viewer?.id);
  const myListings = state.listings.filter(({ owner }) => owner === viewer?.id);
  const applications = state.applications.filter(({ applicant }) => applicant === viewer?.id);
  const search = typeof query.q === "string" ? query.q.trim().slice(0, 120) : "";
  const city = typeof query.city === "string" ? query.city.trim().slice(0, 120) : "";
  const term = search.toLowerCase();
  const listings = state.listings.filter((item) => !item.closed && (!city || item.city === city) && (!term ||
    [item.title, item.city, item.genre, item.details].some((field) => field.toLowerCase().includes(term))));
  const profiles = state.profiles.filter((item) => (!city || item.city === city) && (!term ||
    [item.name, item.city, item.genres, item.instruments].some((field) => field.toLowerCase().includes(term))));

  return <>
    <PageIntro title="Musicians">Find collaborators and browse opportunities across the scene.</PageIntro>
    <Notice value={query.notice} />
    <div className="browse-section workspace-stack">
      <form className="workspace-filters" action="/musicians" aria-label="Search musician profiles and opportunities">
        <Field name="q" label="Search profiles and listings" type="search" value={search} />
        <Field name="city" label="City" value={city} />
        <button className="action">Search</button>
      </form>
      <div className="workspace-grid">
        <section className="workspace-panel">
          <h2>Opportunities</h2>
          {listings.length ? <ul>{listings.map((item) => <li className="workspace-row" key={item.id}>
            <Link className="inline-link" href={`/musicians/listings/${item.id}`}>{item.title}</Link>
            <p>{item.kind} · {item.city} · {item.genre}</p>
          </li>)}</ul> : <p className="muted">No open listings match.</p>}
          {viewer && (myListings.length > 0 || applications.length > 0) && <div className="workspace-row">
            <h3>Your recruitment</h3>
            <ul>{myListings.map((item) => <li key={item.id}><Link className="inline-link" href={`/musicians/listings/${item.id}`}>{item.title}</Link> · {item.closed ? "Closed" : "Open"}</li>)}
              {applications.map((item) => <li key={item.id}><Link className="inline-link" href={`/musicians/listings/${item.listing}`}>
                {state.listings.find(({ id }) => id === item.listing)?.title ?? "Your application"}</Link> · {item.shortlisted ? "Shortlisted" : "Applied"}</li>)}</ul>
          </div>}
        </section>
        <section className="workspace-panel">
          <h2>Musician profiles</h2>
          {profiles.length ? <ul>{profiles.map((item) => <li className="workspace-row" key={item.owner}>
            <Link className="inline-link" href={`/musicians/${item.owner}`}>{item.name}</Link>
            <p>{item.instruments}{item.city && ` · ${item.city}`}</p>
          </li>)}</ul> : <p className="muted">No profiles match.</p>}
        </section>
      </div>
      {viewer ? <div className="workspace-grid">
        <section className="workspace-panel"><h2>{profile ? "Edit your profile" : "Create a profile"}</h2>
          <MutationForm command="profile" path="/musicians" button="Publish profile">
            <Field label="Display name" name="name" value={profile?.name} required />
            <Field label="Instruments" name="instruments" value={profile?.instruments} required />
            <Field label="City" name="city" value={profile?.city} />
            <Field label="Genres" name="genres" value={profile?.genres} />
            <Field label="Availability" name="availability" value={profile?.availability} />
            <Field label="Experience and influences" name="bio" type="textarea" value={profile?.bio} max={1800} />
          </MutationForm>
        </section>
        <section className="workspace-panel"><h2>New listing</h2>
          {profile || managed.length ? <MutationForm command="listing" path="/musicians" button="Publish listing">
            <Select label="Listing type" name="band" options={[
              ...(profile ? [["", "Musician available"] as const] : []),
              ...managed.map(({ slug, name }) => [slug, `${name} seeking a musician`] as const)
            ]} />
            <Field label="Title" name="title" required />
            <Field label="City" name="city" required />
            <Field label="Genre" name="genre" required />
            <Field label="Details" name="details" type="textarea" required max={2000} />
          </MutationForm> : <p className="muted">Publish a musician profile to create a listing.</p>}
        </section>
      </div> : <p><AccessLink path="/musicians" /> to post a listing or create a profile.</p>}
    </div>
  </>;
}
