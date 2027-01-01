import type { NextConfig } from "next";

const config: NextConfig = {
  devIndicators: false,
  async redirects() {
    return [
      { source: "/discover", destination: "/explore", permanent: false },
      { source: "/archives", destination: "/explore", permanent: false }
    ];
  },
  turbopack: { root: import.meta.dirname }
};

export default config;
