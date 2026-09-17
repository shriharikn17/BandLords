import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { getArchive, getGigs } from "@/catalogue/client";
import { sceneGroups } from "@/catalogue/browse";
import { BandList, PreviewNotice } from "../../archive-ui";
import { BrowseGigs } from "../../browse-gigs";

type Props = { params: Promise<{ slug: string }> };
const loadScene = cache(async (slug: string) => {
  const archive = await getArchive();
  const scene = sceneGroups(archive.bands).find((item) => item.slug === slug);
  if (!scene) return null;
  const gigs = await getGigs({ city: scene.city, region: scene.region });
  return { scene, gigs, demo: archive.demo };
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const entry = await loadScene((await params).slug);
  return { title: entry ? `${entry.scene.city} scene` : "Scene unavailable",
    robots: entry?.demo ? { index: false, follow: false } : undefined };
}

export default async function ScenePage({ params }: Props) {
  const entry = await loadScene((await params).slug);
  if (!entry) notFound();
  const { scene, gigs, demo } = entry;
  return <>
    <Link className="back-link" href="/scenes">← Scenes</Link>
    <PreviewNotice demo={demo} />
    <section className="archive-hero"><div className="hero-copy">
      <h1>{scene.city}</h1><p>{scene.region} · {scene.bands.length} {scene.bands.length === 1 ? "band" : "bands"} in the archive.</p>
    </div></section>
    <section className="browse-section" aria-labelledby="scene-bands"><h2 id="scene-bands">Bands</h2>
      <BandList bands={scene.bands} />
    </section>
    <section className="browse-section" aria-labelledby="scene-gigs"><h2 id="scene-gigs">Upcoming gigs</h2>
      <BrowseGigs gigs={gigs.gigs} />
      <Link className="inline-link" href={{ pathname: "/gigs", query: { city: scene.city, region: scene.region } }}>All gigs in {scene.city}</Link>
    </section>
  </>;
}
