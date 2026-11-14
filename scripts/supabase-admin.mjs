// Dev tool: one-off project setup through the Supabase Management API.
// Reads SUPABASE_ACCESS_TOKEN and SUPABASE_PROJECT_REF from .env.supabase.local (git-ignored).
//   node scripts/supabase-admin.mjs migrate [name]     run every file in supabase/migrations, or only
//                                                      those whose file name contains [name]
//   node scripts/supabase-admin.mjs keys               write the project URL and keys to .env.local
//   node scripts/supabase-admin.mjs auth <site-url>    set the site URL, redirect URLs and sign-up rules
//   node scripts/supabase-admin.mjs sql "select 1"     run one statement
import { config } from "dotenv";
import { readFileSync, readdirSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";

config({ path: ".env.supabase.local", quiet: true });
const token = process.env.SUPABASE_ACCESS_TOKEN;
const ref = process.env.SUPABASE_PROJECT_REF;
if (!token || !ref) throw new Error("Set SUPABASE_ACCESS_TOKEN and SUPABASE_PROJECT_REF in .env.supabase.local");

async function api(path, init = {}) {
  const response = await fetch(`https://api.supabase.com/v1/projects/${ref}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...init.headers },
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`${init.method ?? "GET"} ${path} -> ${response.status} ${text.slice(0, 500)}`);
  return text ? JSON.parse(text) : null;
}
const sql = (query) => api("/database/query", { method: "POST", body: JSON.stringify({ query }) });

const [command, arg] = process.argv.slice(2);

if (command === "migrate") {
  const dir = "supabase/migrations";
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".sql") && (!arg || f.includes(arg))).sort()) {
    await sql(readFileSync(join(dir, file), "utf8"));
    console.log(`applied ${file}`);
  }
} else if (command === "keys") {
  const keys = await api("/api-keys?reveal=true");
  const find = (name) => keys.find((k) => k.name === name)?.api_key;
  const anon = find("anon");
  const service = find("service_role");
  if (!anon || !service) throw new Error(`Keys not found. Names available: ${keys.map((k) => k.name).join(", ")}`);
  const wanted = {
    NEXT_PUBLIC_SUPABASE_URL: `https://${ref}.supabase.co`,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: anon,
    SUPABASE_SERVICE_ROLE_KEY: service,
  };
  const path = ".env.local";
  let lines = existsSync(path) ? readFileSync(path, "utf8").split("\n") : [];
  lines = lines.filter((line) => !Object.keys(wanted).some((key) => line.startsWith(`${key}=`)));
  for (const [key, value] of Object.entries(wanted)) lines.push(`${key}=${value}`);
  writeFileSync(path, lines.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n", { mode: 0o600 });
  console.log(`wrote ${Object.keys(wanted).join(", ")} to ${path} (values not shown)`);
} else if (command === "auth") {
  const site = (arg ?? "http://localhost:3000").replace(/\/+$/, "");
  const allow = ["http://localhost:3000/**", "http://localhost:8787/**", `${site}/**`];
  await api("/config/auth", {
    method: "PATCH",
    body: JSON.stringify({
      site_url: site,
      uri_allow_list: [...new Set(allow)].join(","),
      // New tutors can sign in straight away. Supabase's built-in mailer only reaches the
      // project's own team, so a confirmation email would lock real users out until custom
      // SMTP is configured.
      mailer_autoconfirm: true,
      password_min_length: 8,
      disable_signup: false,
    }),
  });
  const now = await api("/config/auth");
  console.log(JSON.stringify({ site_url: now.site_url, uri_allow_list: now.uri_allow_list, mailer_autoconfirm: now.mailer_autoconfirm, password_min_length: now.password_min_length }));
} else if (command === "sql") {
  console.log(JSON.stringify(await sql(arg)).slice(0, 4000));
} else {
  console.log("Commands: migrate | keys | auth <site-url> | sql \"<statement>\"");
}
