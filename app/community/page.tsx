import Link from "next/link";
import { identityName } from "@/preview/model";
import { AccessLink, Field, MutationForm, Notice, PageIntro, previewMetadata, previewPage, Select, type Search } from "../preview-ui";

export const metadata = previewMetadata("Community");

export default async function CommunityPage({ searchParams }: { searchParams: Search }) {
  const { state, viewer } = await previewPage();
  const query = await searchParams;
  const managed = state.bands.filter(({ manager }) => manager === viewer?.id);
  const posts = state.posts.filter(({ hidden }) => !hidden);
  return <>
    <PageIntro title="Community">Follow announcements and conversations from the scene.</PageIntro>
    <Notice value={query.notice} />
    <div className="browse-section workspace-grid">
      <section className="workspace-panel">
        <h2>Latest posts</h2>
        {posts.length ? posts.map((post) => {
          const band = post.band && state.bands.find(({ slug }) => slug === post.band);
          return <article className="workspace-row" key={post.id} id={`post-${post.id}`}>
            <p className="workspace-meta">{band ? <Link className="inline-link" href={`/bands/${band.slug}`}>{band.name}</Link> : identityName(post.owner)}</p>
            <h3>{post.title}</h3><p className="workspace-text">{post.body}</p>
            <div className="workspace-actions"><span>{post.likes.length} {post.likes.length === 1 ? "like" : "likes"}</span>
              {viewer && <MutationForm command="like" path="/community" fields={{ id: post.id }} button={post.likes.includes(viewer.id) ? "Unlike" : "Like"} />}
            </div>
            {post.comments.length > 0 && <ul>{post.comments.map((comment) => <li key={comment.id} className="workspace-row">
              <strong>{identityName(comment.owner)}</strong><p>{comment.body}</p>
            </li>)}</ul>}
            {viewer && <>
              <MutationForm command="comment" path="/community" fields={{ id: post.id }} button="Comment">
                <Field label="Comment" name="body" required max={800} />
              </MutationForm>
              <details><summary>Report post</summary>
                <MutationForm command="report" path="/community" fields={{ id: post.id }} button="Send private report">
                  <Field label="Reason" name="reason" type="textarea" required max={1200} />
                </MutationForm>
              </details>
            </>}
          </article>;
        }) : <p className="muted">No public posts yet.</p>}
      </section>
      <section className="workspace-panel">
        <h2>New post</h2>
        {viewer ? <MutationForm command="post" path="/community" button="Publish post">
          {managed.length > 0 && <Select label="Post as" name="band" options={[["", viewer.name], ...managed.map(({ slug, name }) => [slug, name] as const)]} />}
          <Field label="Title" name="title" required />
          <Field label="Post" type="textarea" name="body" required max={2200} />
        </MutationForm> : <p><AccessLink path="/community" /> to post or comment.</p>}
      </section>
    </div>
  </>;
}
