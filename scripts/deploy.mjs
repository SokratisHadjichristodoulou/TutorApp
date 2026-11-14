// Builds the static site and deploys it with the Worker to Cloudflare (npm run cf:deploy).
// The Worker needs the Supabase project URL at run time; it is the same public value the pages
// are built with, read here from the environment (GitHub Actions) or from .env.local.
import { config } from "dotenv";
import { execFileSync } from "node:child_process";

config({ path: ".env.local", quiet: true });
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
if (!url || !/^https:\/\/[\w.-]+$/.test(url) || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY before deploying.");
  process.exit(1);
}
const run = (args) => execFileSync("npx", args, { stdio: "inherit" });
run(["next", "build"]);
run(["wrangler", "deploy", "--var", `NEXT_PUBLIC_SUPABASE_URL:${url}`]);
