import { AccessLink, Field, MutationForm, Notice, PageIntro, previewMetadata, previewPage, type Search } from "../preview-ui";

export const metadata = previewMetadata("Archive contributions");

export default async function ContributePage({ searchParams }: { searchParams: Search }) {
  const { state, viewer } = await previewPage();
  const query = await searchParams;
  const target = typeof query.record === "string" ? query.record.slice(0, 180) : undefined;
  const history = viewer ? state.reports.filter((item) => item.owner === viewer.id && item.kind !== "post") : [];
  return <>
    <PageIntro title="Contribute">Propose a sourced band fact or biography correction.</PageIntro>
    <Notice value={query.notice} />
    <div className="browse-section workspace-grid">
      <section className="workspace-panel">
        <h2>Archive submission</h2>
        {viewer ? <MutationForm command="correction" path="/contribute" button="Submit for review">
          <Field label="Band page slug" name="target" value={target} required max={180} />
          <Field label="Proposed biography" type="textarea" name="biography" required max={2400} />
          <Field label="Reason for correction" type="textarea" name="reason" required max={1200} />
          <Field label="Evidence URL" type="url" name="source" required max={700} />
        </MutationForm> : <p><AccessLink path="/contribute" /> to submit evidence.</p>}
      </section>
      <section className="workspace-panel"><h2>Band fact</h2>
        {viewer ? <MutationForm command="trivia" path="/contribute" button="Submit fact for review">
          <Field label="Band page slug" name="target" value={target} required max={180} />
          <Field label="Fact" name="fact" type="textarea" required max={1200} />
          <Field label="Source URL" name="source" type="url" required max={700} />
        </MutationForm> : <p><AccessLink path="/contribute" /> to submit a sourced fact.</p>}
      </section>
      {viewer && <section className="workspace-panel"><h2>Your submissions</h2>
        {history.length ? <ul>{history.map((report) => <li className="workspace-row" key={report.id}>
          <strong>{report.target}</strong><p>{report.status}</p><p>{report.reason}</p>
          {report.proposedBiography && <p className="workspace-text">{report.proposedBiography}</p>}
        </li>)}</ul> : <p className="muted">You haven’t submitted an archive change.</p>}
      </section>}
    </div>
  </>;
}
