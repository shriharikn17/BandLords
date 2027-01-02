import type { Metadata } from "next";
import { database, origin } from "@/curator/config";

export const metadata: Metadata = { title: "Report a correction", robots: { index: false } };

export default async function Submit({ searchParams }: {
  searchParams: Promise<{ kind?: string; target?: string; source?: string; receipt?: string }>;
}) {
  const { kind, target, source, receipt } = await searchParams;
  const tip = kind === "gig" && !target;
  const sent = typeof receipt === "string" && /^[a-f0-9-]{36}$/.test(receipt);
  return <section className="max-w-xl">
    <h1>{tip ? "Tip a gig" : "Report a correction"}</h1>
    {sent ? <p className="workspace-notice wrap-anywhere">Receipt {receipt}</p> : <>
      {(!database || !origin) && <p className="workspace-notice">Submissions are unavailable here.</p>}
      <form className="workspace-form" action="/api/submit" method="post">
        {tip ? <>
          <input type="hidden" name="kind" value="gig" />
          <label className="form-field">Event or lineup<input name="event" maxLength={160} required /></label>
          <label className="form-field">City<input name="city" maxLength={160} required /></label>
          <label className="form-field">Date<input type="date" name="date" required /></label>
        </> : <>
        <label className="form-field">Report type
          <select name="kind" defaultValue={kind}>
            <option value="band">Band correction</option>
            <option value="gig">Gig correction</option>
            <option value="playback">Playback problem</option>
          </select>
        </label>
        <label className="form-field">Listing slug
          <input name="target" defaultValue={typeof target === "string" ? target : ""} required maxLength={160} />
        </label>
        </>}
        <label className="form-field">{tip ? "Venue and entry details (optional)" : "What changed?"}
          <textarea name="claim" required={!tip} maxLength={tip ? 1000 : 1500} />
        </label>
        <label className="form-field">Source or broken playback URL
          <input type="url" name="source" defaultValue={kind === "playback" && typeof source === "string" ? source : ""} required maxLength={1000} placeholder="https://" />
        </label>
        <label className="form-field">Private reply email (optional)
          <input type="email" name="contact" maxLength={254} />
        </label>
        <input type="hidden" name="website" />
        <button className="action" disabled={!database || !origin}>Send report</button>
      </form>
    </>}
  </section>;
}
