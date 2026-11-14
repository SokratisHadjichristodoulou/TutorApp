import type { NextConfig } from "next";

// Host-agnostic: no adapter-specific options. Works with `next start` and on
// Cloudflare via @opennextjs/cloudflare. Every page is rendered per request.
const nextConfig: NextConfig = {
  poweredByHeader: false,
  // No image optimisation is used, which keeps every host the same.
  images: { unoptimized: true },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
          { key: "Strict-Transport-Security", value: "max-age=31536000" },
          // Nothing here is public content.
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
        ],
      },
      {
        // Parent pages, student pages and calendar feeds carry a secret in the address: never
        // leak it onwards.
        source: "/(p|s|cal)/:path*",
        headers: [
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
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
