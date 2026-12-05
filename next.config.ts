import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Leaders upload chapter materials (PDFs) through a server action.
  experimental: { serverActions: { bodySizeLimit: "4.5mb" } },
  async redirects() {
    return [
      // v1 routes kept alive after the information architecture changed.
      { source: "/how-it-works", destination: "/in-practice", permanent: true },
      { source: "/focus10", destination: "/philosophy/focus10", permanent: true },
    ];
  },
};

export default nextConfig;
