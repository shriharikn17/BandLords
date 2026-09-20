import { identityName } from "@/preview/model";
import { notFound } from "next/navigation";
import { AccessLink, Field, MutationForm, Notice, PageIntro, previewMetadata, previewPage, Select, type Search } from "../preview-ui";

export const metadata = previewMetadata("Moderation");

export default async function ModerationPage({ searchParams }: { searchParams: Search }) {
  const { state, viewer } = await previewPage();
  if (viewer && viewer.role !== "moderator") notFound();
  return <>
    <PageIntro title="Moderation">Review band requests, archive submissions, and private reports.</PageIntro>
    <Notice value={(await searchParams).notice} />
    {viewer ? <div className="browse-section workspace-grid">
      <section className="workspace-panel"><h2>Band requests</h2>
        {state.claims.length ? state.claims.map((claim) => <article className="workspace-row" key={claim.id}>
          <h3>{claim.name}</h3>
          <p>{identityName(claim.owner)} · {claim.role} · {claim.contact}</p>
          <p>{claim.status} · {claim.band ? "Existing band" : "New band"}</p>
          {[claim.city, claim.region, claim.genre].some(Boolean) && <p>{[claim.city, claim.region, claim.genre].filter(Boolean).join(" · ")}</p>}
          {claim.notes && <p>{claim.notes}</p>}
          <p><a className="inline-link" href={claim.source}>Applicant’s source ↗</a></p>
          {claim.status === "Pending" ? <MutationForm command="review-claim" fields={{ id: claim.id }} path="/moderation" button="Record decision">
            <Select label="Decision" name="decision" options={[["Approved", "Approve"], ["Declined", "Decline"]]} />
            <Field label="Review note" name="review" max={1000} />
          </MutationForm> : claim.review && <p>{claim.review}</p>}
        </article>) : <p className="muted">No band requests yet.</p>}
      </section>
      <section className="workspace-panel"><h2>Reports and submissions</h2>
        {state.reports.length ? state.reports.map((report) => <article className="workspace-row" key={report.id}>
          <h3>{report.kind === "post" ? state.posts.find(({ id }) => id === report.target)?.title ?? "Reported post" : report.target}</h3>
          <p>{report.status} · {identityName(report.owner)}</p>
          <p className="workspace-text">{report.reason}</p>
          {report.proposedBiography && <p className="workspace-text"><strong>Proposed biography</strong><br />{report.proposedBiography}</p>}
          {report.source && <p><a className="inline-link" href={report.source}>Supporting evidence ↗</a></p>}
          {report.status === "Pending" && <MutationForm command="review-report" path="/moderation" fields={{ id: report.id }} button="Record decision">
            <Select label="Decision" name="decision" options={report.kind === "post"
              ? [["dismiss", "Dismiss"], ["hide", "Hide reported post"], ["resolve", "Mark reviewed"]]
              : report.kind === "trivia"
                ? [["approve", "Approve and publish"], ["dismiss", "Decline"]]
                : report.proposedBiography
                ? [["approve", "Approve and publish"], ["dismiss", "Decline"]]
                : [["dismiss", "Dismiss"], ["resolve", "Mark reviewed"]]} />
          </MutationForm>}
        </article>) : <p className="muted">No reports or corrections yet.</p>}
      </section>
    </div> : <p className="browse-section"><AccessLink path="/moderation" /> as the demo moderator to review submissions.</p>}
  </>;
}
