import type { Metadata } from "next";
import Link from "next/link";
import { getArchive } from "@/catalogue/client";
import { sceneGroups } from "@/catalogue/browse";
import { PreviewNotice } from "../archive-ui";

export const metadata: Metadata = { title: "Scenes" };

export default async function ScenesPage() {
  const archive = await getArchive();
  const scenes = sceneGroups(archive.bands);
  return <>
    {archive.demo && <meta name="robots" content="noindex, nofollow" />}
    <PreviewNotice demo={archive.demo} />
    <section className="archive-hero"><div className="hero-copy">
      <h1>Scenes</h1><p>Explore rock and metal bands by city across India.</p>
    </div></section>
    <section className="browse-section" aria-label="City scenes">
      {scenes.length ? <ul className="archive-list">{scenes.map((scene) => <li key={scene.slug}>
        <Link className="entry-row" href={`/scenes/${scene.slug}`}>
          <span className="entry-primary"><span className="entry-title">{scene.city}</span>
            <span className="muted">{scene.region} · {scene.bands.length} {scene.bands.length === 1 ? "band" : "bands"}</span></span>
          <span aria-hidden="true" className="entry-arrow">↗</span>
        </Link>
      </li>)}</ul> : <p className="empty-state">No scenes have been published yet.</p>}
    </section>
  </>;
}
