import Link from "next/link";
import { identities } from "@/preview/model";
import { enterPreview, leavePreview } from "../preview-actions";
import { getPreview, Notice, PageIntro, previewMetadata, Select, type Search } from "../preview-ui";

export const metadata = previewMetadata("Account");

export default async function AccountPage({ searchParams }: { searchParams: Search }) {
  const query = await searchParams;
  const next = typeof query.next === "string" ? query.next : "/settings";
  const preview = await getPreview();
  const viewerId = preview?.viewer?.id;
  const canManage = preview?.state.bands.some(({ manager }) => manager === viewerId);
  const canEnterHq = canManage || (viewerId && preview && Object.values(preview.state.workspaces).some(({ invited }) => invited.includes(viewerId)));
  return <>
    <PageIntro title="Account">{preview ? "Choose a demo identity to try the local workflows." : "Account sign-in is unavailable in this build."}</PageIntro>
    <Notice value={query.notice} />
    {preview && <div className="browse-section workspace-grid">
      <section className="workspace-panel">
        <h2>{preview.viewer ? "Switch identity" : "Open demo session"}</h2>
        <p className="muted">Demo identities use fictional data. Use sample contact details when testing forms.</p>
        <form className="workspace-form" action={enterPreview.bind(null, next)}>
          <Select label="Demo identity" name="identity" options={identities.map(({ id, name }) => [id, name])} />
          <button className="action">Continue</button>
        </form>
      </section>
      {preview.viewer && <section className="workspace-panel">
        <h2>{preview.viewer.name}</h2>
        <div className="workspace-actions">
          <Link className="inline-link" href="/settings">Settings</Link>
          {canManage && <Link className="inline-link" href="/artist-portal">Artist Portal</Link>}
          {canEnterHq && <Link className="inline-link" href="/band-hq">Band HQ</Link>}
          {preview.viewer.role === "moderator" && <Link className="inline-link" href="/moderation">Moderation</Link>}
        </div>
        <form action={leavePreview}><button className="library-button">End session</button></form>
      </section>}
    </div>}
  </>;
}
