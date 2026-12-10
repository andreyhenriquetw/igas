import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: false,
  async redirects() {
    return [
      {
        source: "/cliente",
        destination: "/reservar",
        permanent: true,
      },
      {
        source: "/cliente-manifest.webmanifest",
        destination: "/reservar-manifest.webmanifest",
        permanent: true,
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
