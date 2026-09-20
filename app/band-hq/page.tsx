import Link from "next/link";
import { identities, identityName } from "@/preview/model";
import { AccessLink, Field, MutationForm, Notice, PageIntro, previewMetadata, previewPage, Select, type Search } from "../preview-ui";

export const metadata = previewMetadata("Band HQ");

export default async function BandHqPage({ searchParams }: { searchParams: Search }) {
  const { state, viewer } = await previewPage();
  const query = await searchParams;
  const bands = viewer ? state.bands.filter((item) => item.manager === viewer.id || state.workspaces[item.slug]?.invited.includes(viewer.id)) : [];
  const band = typeof query.band === "string" ? bands.find(({ slug }) => slug === query.band) : bands[0];
  const path = band ? `/band-hq?band=${encodeURIComponent(band.slug)}` : "/band-hq";

  if (!viewer || !band) return <>
    <PageIntro title="Band HQ">Plan rehearsals and setlists in your private band workspace.</PageIntro>
    <p className="browse-section">{viewer ? "You don’t have access to a band workspace yet." : <><AccessLink path="/band-hq" /> to open a workspace.</>}</p>
  </>;

  const manager = band.manager === viewer.id;
  const { invited, rehearsals, setlists, tasks } = state.workspaces[band.slug] ?? { invited: [], rehearsals: [], setlists: [], tasks: [] };
  const bandField = { band: band.slug };
  const candidates = identities.filter(({ id, role }) => id !== viewer.id && role !== "moderator" && !invited.includes(id));
  return <>
    <PageIntro title="Band HQ">{band.name} · private workspace</PageIntro>
    <Notice value={query.notice} />
    <div className="browse-section workspace-stack">
      <nav className="workspace-actions" aria-label="Band workspace">
        {bands.map(({ slug, name }) => <Link className="library-button" aria-current={slug === band.slug ? "page" : undefined}
          href={`/band-hq?band=${slug}`} key={slug}>{name}</Link>)}
      </nav>
      <div className="workspace-grid">
        <section className="workspace-panel"><h2>Rehearsals</h2>
          {rehearsals.map((item) => <article className="workspace-row" key={item.id}>
            <h3>{item.title}</h3><p>{item.date} · {item.time} IST · {item.venue}</p>
            {Object.keys(item.responses).length > 0 && <ul>{Object.entries(item.responses).map(([person, response]) =>
              <li key={person}>{identityName(person)} · {response}</li>)}</ul>}
            <MutationForm command="availability" path={path} fields={{ ...bandField, id: item.id }} button="Save availability">
              <Select label="Your availability" name="response" value={item.responses[viewer.id]}
                options={[["Going", "Going"], ["Maybe", "Maybe"], ["Unavailable", "Unavailable"]]} />
            </MutationForm>
          </article>)}
          <MutationForm command="rehearsal" path={path} fields={bandField} button="Add rehearsal">
            <Field label="Title" name="title" required />
            <Field label="Date" type="date" name="date" required />
            <Field label="Time (IST)" type="time" name="time" required />
            <Field label="Venue" name="venue" required />
          </MutationForm>
        </section>
        <section className="workspace-panel"><h2>Setlists</h2>
          {setlists.map((item) => <article className="workspace-row" key={item.id}>
            <h3>{item.title}</h3><ol>{item.songs.split("\n").filter(Boolean).map((song, index) => <li key={index}>{index + 1}. {song}</li>)}</ol>
            {item.notes && <p className="workspace-text">{item.notes}</p>}
            {(manager || item.owner === viewer.id) && <details><summary>Edit set order</summary>
              <MutationForm command="setlist" path={path} fields={{ ...bandField, id: item.id }} button="Save set order">
                <Field label="Title" name="title" value={item.title} required />
                <Field label="Songs in order, one per line" type="textarea" name="songs" value={item.songs} max={2400} required />
              </MutationForm>
            </details>}
          </article>)}
          <MutationForm command="setlist" path={path} fields={bandField} button="Create setlist">
            <Field label="Title" name="title" required />
            <Field label="Songs in order, one per line" type="textarea" name="songs" max={2400} required />
            <Field label="Notes" name="notes" type="textarea" max={1200} />
          </MutationForm>
        </section>
        <section className="workspace-panel"><h2>Tasks</h2>
          {tasks.map((task) => <article className="workspace-row" key={task.id}>
            <h3>{task.title}</h3><p>{identityName(task.owner)} · {task.status}</p>
            {(manager || task.owner === viewer.id) && <MutationForm command="task-status" path={path}
              fields={{ ...bandField, id: task.id, status: task.status === "Done" ? "Open" : "Done" }}
              button={task.status === "Done" ? "Reopen" : "Mark done"} />}
          </article>)}
          {manager && <MutationForm command="task" path={path} fields={bandField} button="Assign task">
            <Field label="Task title" name="title" required />
            <Select label="Assign to" name="person" options={[viewer.id, ...invited].map((id) => [id, identityName(id)])} />
          </MutationForm>}
        </section>
      </div>
      {manager && <section className="workspace-panel"><h2>Workspace access</h2>
        <ul>{invited.map((person) => <li className="workspace-row" key={person}>
          <div className="workspace-actions"><strong>{identityName(person)}</strong>
            <MutationForm command="revoke" path={path} fields={{ ...bandField, person }} button="Remove access" />
          </div>
        </li>)}</ul>
        {candidates.length > 0 && <MutationForm command="invite" path={path} fields={bandField} button="Grant access">
          <Select label="Invite demo member" name="person" options={candidates.map(({ id, name }) => [id, name])} />
        </MutationForm>}
      </section>}
    </div>
  </>;
}
