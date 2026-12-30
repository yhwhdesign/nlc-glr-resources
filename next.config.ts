import type { NextConfig } from "next";

// While we're on GitHub Pages the site is a static export (plain HTML/CSS/JS).
// BASE_PATH is set by the GitHub Pages workflow:
//   main (prod) -> "/<repo>"      dev -> "/<repo>/dev"
// Locally it is empty, so the site runs at http://localhost:3000.
// When real hosting arrives, remove `output: "export"` (and basePath) — see docs/ARCHITECTURE.md.
const basePath = process.env.BASE_PATH ?? "";

const nextConfig: NextConfig = {
  output: "export",
  basePath,
  trailingSlash: true,
  images: { unoptimized: true },
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath,
    NEXT_PUBLIC_SITE_ENV: process.env.SITE_ENV ?? "local",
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
