"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function PrimaryNav({ preview }: { preview: boolean }) {
  const pathname = usePathname();
  const home = pathname === "/";
  const inGigs = pathname === "/gigs" || pathname.startsWith("/gigs/");
  const more = [
    ["/archives", "Archives"], ["/merch", "Merch"],
    ["/scenes", "Scenes"], ["/genres", "Genres"],
    ...(preview ? [["/community", "Community"], ["/musicians", "Musicians"], ["/host-your-band", "Host Your Band"],
      ["/contribute", "Contribute"], ["/account", "Account"]] : [])
  ];

  return (
    <nav className={home ? "record-nav" : "primary-nav"} aria-label="Primary">
      {!home && <Link className="nav-link" href="/">Home</Link>}
      <Link className="nav-link" href="/discover" aria-current={pathname === "/discover" ? "page" : undefined}>Discover</Link>
      {home && <>
        <a className="record-nav-extra" href="#for-artists">Artists</a>
        <a className="record-nav-extra" href="#for-bands">Bands</a>
        <a className="record-nav-extra" href="#cities">Cities</a>
      </>}
      <Link className="nav-link" href="/gigs" aria-current={inGigs ? (pathname === "/gigs" ? "page" : "location") : undefined}>Gigs</Link>
      <Link className="nav-link" href="/library" aria-current={pathname === "/library" ? "page" : undefined}>Library</Link>
      <details className="more-nav" key={pathname}>
        <summary className="nav-link">More</summary>
        <ul>{more.map(([href, label]) => <li key={href}><Link href={href} aria-current={pathname === href ? "page" : undefined}
          onClick={(event) => event.currentTarget.closest("details")?.removeAttribute("open")}>{label}</Link></li>)}</ul>
      </details>
    </nav>
  );
}
