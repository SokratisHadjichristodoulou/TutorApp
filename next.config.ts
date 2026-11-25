import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

// The site is a static export: `next build` writes plain files to out/, and Cloudflare serves
// them without running any code. That is what keeps it inside the free plan's CPU limit (see
// README, "Why the site is static"). The little that needs a server is the Worker in src/worker.
//
// Response headers and the address rewrites for /s/<link> and /p/<link> live in public/_headers
// and public/_redirects, which Cloudflare reads from the output.
const base: NextConfig = {
  poweredByHeader: false,
  // No image optimisation is used, which keeps every host the same.
  images: { unoptimized: true },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

// `npm run dev` has no Cloudflare in front of it, so it does the same rewrites itself and passes
// the Worker's addresses to `npm run cf:preview` (port 8787) when that is running.
const worker = process.env.WORKER_URL ?? "http://localhost:8787";
const development: NextConfig = {
  ...base,
  async rewrites() {
    return [
      { source: "/s/:token/files/:id", destination: `${worker}/s/:token/files/:id` },
      { source: "/s/:token", destination: "/s" },
      { source: "/p/:token", destination: "/p" },
      { source: "/t/:slug", destination: "/t" },
      { source: "/api/:path*", destination: `${worker}/api/:path*` },
      { source: "/cal/:token", destination: `${worker}/cal/:token` },
      { source: "/files/:id", destination: `${worker}/files/:id` },
    ];
  },
};

export default function config(phase: string): NextConfig {
  return phase === PHASE_DEVELOPMENT_SERVER ? development : { ...base, output: "export" };
}
