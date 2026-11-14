// Cloudflare adapter config (@opennextjs/cloudflare).
//
// The few prerendered pages (sign-in, sign-up, not-found) are read straight from the static
// assets instead of being rendered by the Worker on every visit. That keeps them cheap, and it
// keeps them up when the Worker itself is short of CPU time. Every other page is rendered per
// request and nothing is revalidated, so no writable cache (R2, KV) is needed.
import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

export default defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
  enableCacheInterception: true,
});
