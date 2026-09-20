import Link from "next/link";
import { notFound } from "next/navigation";
import { previewMetadata, previewPage, PageIntro } from "../../preview-ui";

export const metadata = previewMetadata("Musician profile");

export default async function ProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { state } = await previewPage();
  const { id } = await params;
  const profile = state.profiles.find(({ owner }) => owner === id);
  if (!profile) notFound();
  const listings = state.listings.filter(({ owner, closed, band }) => owner === id && !closed && !band);
  return <>
    <Link className="back-link" href="/musicians">← Musicians</Link>
    <PageIntro title={profile.name}>{[profile.instruments, profile.city].filter(Boolean).join(" · ")}</PageIntro>
    <section className="browse-section workspace-panel">
      <h2>About</h2>
      {profile.bio && <p className="workspace-text">{profile.bio}</p>}
      {profile.genres && <p>Genres · {profile.genres}</p>}
      {profile.availability && <p>Availability · {profile.availability}</p>}
      {listings.length > 0 && <ul>{listings.map((item) => <li className="workspace-row" key={item.id}>
        <Link className="inline-link" href={`/musicians/listings/${item.id}`}>{item.title}</Link>
      </li>)}</ul>}
    </section>
  </>;
}
