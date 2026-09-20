import Link from "next/link";
import { AccessLink, Field, MutationForm, Notice, PageIntro, previewMetadata, previewPage, type Search } from "../preview-ui";

export const metadata = previewMetadata("Settings");

export default async function SettingsPage({ searchParams }: { searchParams: Search }) {
  const { state, viewer } = await previewPage();
  const query = await searchParams;
  const preferences = viewer ? state.preferences[viewer.id] : null;
  return <>
    <PageIntro title="Settings">Set your preferred scene and the music you want to discover.</PageIntro>
    <Notice value={query.notice} />
    <section className="browse-section workspace-panel">
      {viewer ? <>
        <MutationForm command="preferences" path="/settings" button="Save preferences">
          <Field label="City (leave blank for All India)" name="city" value={preferences?.city} />
          <Field label="Favourite genres (comma separated)" name="genres" value={preferences?.genres} max={300} />
          <Field label="Favourite bands (comma separated)" name="artists" value={preferences?.artists} max={300} />
          <label className="workspace-check"><input name="localFirst" value="1" type="checkbox" defaultChecked={preferences?.localFirst} />Prioritise my city</label>
        </MutationForm>
        <Link className="inline-link" href="/">{preferences ? "Continue to Home" : "Skip for now"}</Link>
      </> : <p><AccessLink path="/settings" /> to save your preferences.</p>}
    </section>
  </>;
}
