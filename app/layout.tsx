import type { Metadata } from "next";
import Link from "next/link";
import localFont from "next/font/local";
import { previewEnabled } from "@/preview/session";
import "./globals.css";
import { PrimaryNav } from "./primary-nav";

const archivo = localFont({
  src: "../assets/fonts/archivo.woff",
  variable: "--font-home-display",
  weight: "100 900",
  display: "swap",
  preload: false
});

const jetbrains = localFont({
  src: "../assets/fonts/jetbrains-mono.woff",
  variable: "--font-home-mono",
  weight: "100 800",
  display: "swap",
  preload: false
});

export const metadata: Metadata = {
  title: { default: "BandLords | Indian rock & metal", template: "%s | BandLords" },
  description: "Explore India's rock and metal archive, from bands and discographies to individual tracks."
};

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-IN">
      <body className={`${archivo.variable} ${jetbrains.variable}`}>
        <a className="skip-link" href="#main">Skip to content</a>
        <header className="site-header">
          <div className="shell flex min-h-16 items-center justify-between gap-4 sm:min-h-18">
            <Link className="wordmark" href="/">Band<span>Lords</span></Link>
            <PrimaryNav preview={previewEnabled()} />
          </div>
        </header>
        <main id="main" className="shell py-8 sm:py-12" tabIndex={-1}>{children}</main>
        <footer className="site-footer">
          <div className="shell flex flex-wrap items-center justify-between gap-3 py-6">
            <Link className="wordmark" href="/">Band<span>Lords</span></Link>
            <span>Indian rock &amp; metal archive</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
