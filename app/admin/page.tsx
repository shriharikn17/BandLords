import { cookies } from "next/headers";
import type { Metadata } from "next";
import { provider } from "@/curator/auth";
import { cookie, database, origin } from "@/curator/config";
import { dashboard } from "@/curator/service";

export const metadata: Metadata = { title: "Curator", robots: { index: false, follow: false } };
type Review = NonNullable<Awaited<ReturnType<typeof dashboard>>>["reviews"][number];

function Reason() {
  return <label className="form-field">Reason<input name="reason" required maxLength={500} /></label>;
}

function Decision({ action, label, id }: { action: string; label: string; id: string }) {
  const key = action === "resolve" ? "receipt" : action === "withdraw" ? "slug" : "revision";
  return <form className="workspace-form" action="/api/admin" method="post">
    <input type="hidden" name="action" value={action} />
    <input type="hidden" name={key} value={id} />
    <Reason />
    <button className="library-button">{label}</button>
  </form>;
}

function RecordingForm({ review }: { review?: Review }) {
  return <form className="workspace-form" action="/api/admin" method="post">
    <input type="hidden" name="revision" value={review?.revision_id ?? ""} />
    <label className="form-field">Band slug<input name="band" defaultValue={review?.band} readOnly={!!review} required /></label>
    <label className="form-field">Track slug<input name="track" defaultValue={review?.track} readOnly={!!review} required /></label>
    {!review && <>
      <label className="form-field">New single title<input name="title" /></label>
      <label className="form-field">New single duration in seconds<input type="number" name="duration" min="1" max="86400" /></label>
    </>}
    <label className="form-field">Recording version<input name="version" defaultValue={review?.version_label} readOnly={!!review} required /></label>
    <label className="form-field">Official Spotify or YouTube URL
      <input type="url" name="url" defaultValue={review?.url} readOnly={!!review} required />
    </label>
    <label className="form-field">Rights and version evidence<textarea name="evidence" required maxLength={1500} /></label>
    <label className="form-field">Cue in seconds (optional)
      <input type="number" name="cue" min="0" defaultValue={review?.cue_seconds ?? ""} />
    </label>
    <label className="form-field">Recheck in days<input type="number" name="days" min="1" max="365" defaultValue="30" required /></label>
    <label className="workspace-check">
      <input name="verified" type="checkbox" value="yes" required />
      I verified this version, its source, embedding rights and any cue.
    </label>
    <label className="form-field">Public Gateway reason (optional)
      <textarea name="introduction" defaultValue={review?.introduction ?? ""} maxLength={500} />
    </label>
    <p>For a sound match, explain the connection in the public reason and fill in both fields below.</p>
    <label className="form-field">Reference artist
      <input name="reference" defaultValue={review?.reference_artist ?? ""} maxLength={120} />
    </label>
    <label className="form-field">Shared characteristic
      <input name="characteristic" defaultValue={review?.characteristic ?? ""} maxLength={120} />
    </label>
    <Reason />
    <button className="action" name="action" value="review">{review ? "Save correction" : "Review existing track"}</button>
    {!review && <button className="library-button" name="action" value="single">Publish new single</button>}
  </form>;
}

async function load() {
  const token = (await cookies()).get(cookie)?.value;
  if (!database || !origin || !token) return null;
  const auth = provider();
  return auth ? dashboard(database, auth, token) : null;
}

export default async function Admin({ searchParams }: { searchParams: Promise<{ logout?: string }> }) {
  const data = await load().catch(() => null);
  if (!data) return <section className="max-w-lg">
    <h1>Curator sign in</h1>
    {(await searchParams).logout === "failed" && <p className="workspace-notice">Session revocation failed. End the session in Supabase.</p>}
    <form className="workspace-form" action="/api/admin" method="post">
      <input type="hidden" name="action" value="login" />
      <label className="form-field">Email<input name="email" type="email" autoComplete="username" required /></label>
      <label className="form-field">Password<input name="password" type="password" autoComplete="current-password" required /></label>
      <button className="action">Sign in</button>
    </form>
  </section>;

  return <div className="workspace-stack wrap-anywhere">
    <h1>Curator</h1>
    <form action="/api/admin" method="post">
      <button className="library-button" name="action" value="logout">Sign out</button>
    </form>
    <section className="workspace-panel">
      <h2>Review queue</h2>
      {!data.queue.length && <p>No pending reports.</p>}
      {data.queue.map(item => <article key={item.receipt} className="workspace-row">
        <h3>{item.kind} · {item.slug}</h3>
        <p className="workspace-text">{item.claim}</p>
        <p>{item.source}</p>
        {item.contact && <p>Private reply email · {item.contact}</p>}
        <Decision action="resolve" label="Resolve report" id={item.receipt} />
      </article>)}
    </section>
    <div className="workspace-grid">
      <section className="workspace-panel">
        <h2>Bands</h2>
        <details>
          <summary>New draft</summary>
          <form className="workspace-form" action="/api/admin" method="post">
            {["name", "slug", "city", "region", "genre"].map(key =>
              <label className="form-field capitalize" key={key}>{key}<input name={key} required maxLength={160} /></label>)}
            <label className="form-field">Biography<textarea name="biography" maxLength={1500} /></label>
            <label className="form-field">Profile source<input type="url" name="source" required /></label>
            <Reason />
            <button className="action" name="action" value="draft">Save draft</button>
          </form>
        </details>
        {data.bands.map(band => <details key={band.slug} className="workspace-row">
          <summary>{band.name} · {band.published ? "Published" : "Private"}</summary>
          <p>{band.slug}</p>
          <p>{band.source_url}</p>
          {band.published ? <Decision action="withdraw" label="Withdraw band" id={band.slug} /> :
            <form className="workspace-form" action="/api/admin" method="post">
              <input type="hidden" name="slug" value={band.slug} />
              <label className="form-field">Verified profile source
                <input name="source" type="url" defaultValue={band.source_url ?? ""} required />
              </label>
              <Reason />
              <button className="action" name="action" value="publish">Publish band</button>
            </form>}
        </details>)}
      </section>
      <section className="workspace-panel">
        <h2>Recordings</h2>
        <details><summary>Review a source</summary><RecordingForm /></details>
        {data.reviews.map(review => <details key={review.revision_id} className="workspace-row">
          <summary>{review.band} · {review.track} · {review.version_label}</summary>
          <p>{review.url}</p>
          <p>Cue {review.cue_seconds ?? "—"} · Reviewed by {review.reviewer} on {review.checked_at.toISOString()}</p>
          <p>Recheck by {review.next_check_at.toISOString()}</p>
          <p className="workspace-text">{review.evidence}</p>
          <details><summary>Correct evidence or cue</summary><RecordingForm review={review} /></details>
          <Decision action="withdraw-review" label="Withdraw review" id={review.revision_id} />
        </details>)}
      </section>
    </div>
  </div>;
}
