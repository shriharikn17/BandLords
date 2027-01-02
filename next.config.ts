import type { NextConfig } from "next";

const config: NextConfig = {
  devIndicators: false,
  async headers() {
    return ["/admin", "/api/admin", "/api/submit"].map(source => ({
      source, headers: [
        { key: "Cache-Control", value: "private, no-store" },
        { key: "Content-Security-Policy", value: "frame-ancestors 'none'; form-action 'self'" },
        { key: "Referrer-Policy", value: "no-referrer" }
      ]
    }));
  },
  async redirects() {
    return [
      { source: "/discover", destination: "/explore", permanent: false },
      { source: "/archives", destination: "/explore", permanent: false }
    ];
  },
  turbopack: { root: import.meta.dirname }
};

export default config;
