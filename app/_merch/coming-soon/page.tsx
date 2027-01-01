import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Merch coming soon" };

export default function ComingSoonPage() {
  return <section className="archive-hero"><div className="hero-copy">
    <h1>Coming Soon</h1><p>BandLords merch sales are planned for a future release.</p>
    <div className="listen-links"><Link className="action" href="/merch">Back to merch</Link></div>
  </div></section>;
}
