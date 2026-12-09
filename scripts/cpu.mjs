// Dev tool: measures the CPU time the local Workers build spends per request, with the V8
// profiler of `wrangler dev` (inspector on :9229). Cloudflare's free plan allows about 10 ms per
// request. Its own figure for the live Worker comes from `npx wrangler tail tutorapp --format json`;
// its machines are slower than a laptop, so read these numbers as a lower bound.
// A page is a static file and never starts the Worker: it shows as 0.
//   npm run cf:preview                                  (in another terminal)
//   node scripts/cpu.mjs                                every page and Worker address, as the test tutor
//   node scripts/cpu.mjs /today /cal/<token>            only these paths
//   node scripts/cpu.mjs --top /api/p/<token>           also print where the time went
import { chromium } from "playwright-core";
import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";

config({ path: ".env.local", quiet: true });
const base = process.env.SHOTS_BASE_URL ?? "http://localhost:8787";
const inspector = process.env.INSPECTOR_URL ?? "http://127.0.0.1:9229";
const args = process.argv.slice(2);
const top = args.includes("--top");
const runs = Number(process.env.CPU_RUNS ?? 5);
const gapMs = Number(process.env.CPU_GAP_MS ?? 1);
let paths = args.filter((a) => a.startsWith("/") || a.startsWith("POST "));

// --- inspector -------------------------------------------------------------------------------
const targets = await (await fetch(`${inspector}/json`)).json();
const ws = new WebSocket(targets[0].webSocketDebuggerUrl, {
  // The inspector proxy of wrangler dev only accepts its own DevTools page.
  headers: { Origin: "https://devtools.devprod.cloudflare.dev" },
});
await new Promise((resolve, reject) => {
  ws.onopen = resolve;
  ws.onerror = () => reject(new Error(`Cannot reach the inspector at ${inspector}`));
});
let seq = 0;
const waiting = new Map();
ws.onmessage = (event) => {
  const message = JSON.parse(event.data);
  if (message.id && waiting.has(message.id)) {
    waiting.get(message.id)(message);
    waiting.delete(message.id);
  }
};
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const id = ++seq;
    waiting.set(id, (m) => (m.error ? reject(new Error(m.error.message)) : resolve(m.result)));
    ws.send(JSON.stringify({ id, method, params }));
  });
await send("Profiler.enable");
await send("Profiler.setSamplingInterval", { interval: 100 });

/** Runs `fn` under the profiler and returns the busy milliseconds, with the hottest functions. */
async function profile(fn) {
  await send("Profiler.start");
  const out = await fn();
  const { profile } = await send("Profiler.stop");
  const byId = new Map(profile.nodes.map((n) => [n.id, n]));
  const self = new Map();
  let busy = 0;
  profile.samples.forEach((id, i) => {
    const node = byId.get(id);
    const name = node.callFrame.functionName;
    // The profiler takes no samples while the Worker waits on the network, so a long gap
    // between two samples is waiting, not work. Count at most `gapMs` of it.
    const dt = Math.min(profile.timeDeltas[i] / 1000, gapMs);
    if (name === "(idle)" || name === "(root)") return;
    busy += dt;
    const file = node.callFrame.url.split("/").slice(-2).join("/");
    const key = `${name || "(anonymous)"}  ${file}:${node.callFrame.lineNumber}`;
    self.set(key, (self.get(key) ?? 0) + dt);
  });
  return { busy, self, out };
}

// --- a signed-in browser session, and the two secret links -----------------------------------
const browser = await chromium.launch({ channel: "chrome", headless: true });
const context = await browser.newContext();
const page = await context.newPage();
await page.goto(`${base}/auth/sign-in`);
await page.fill("#email", process.env.DEV_TEST_EMAIL);
await page.fill("#password", process.env.DEV_TEST_PASSWORD);
await page.click('button[type="submit"]');
await page.waitForURL("**/today", { timeout: 30000 });
const cookie = (await context.cookies()).map((c) => `${c.name}=${c.value}`).join("; ");
await browser.close();

const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const { data: tutor } = await admin.from("tutors").select("user_id").eq("email", process.env.DEV_TEST_EMAIL).single();
const { data: students } = await admin
  .from("students")
  .select("id, student_token, parent_id")
  .eq("tutor_id", tutor.user_id)
  .not("parent_id", "is", null)
  .limit(1);
const student = students?.[0];
if (!student) throw new Error("The test tutor has no students. Run: node scripts/seed-demo.mjs add");
const { data: parent } = await admin.from("parents").select("portal_token").eq("id", student.parent_id).single();

const { data: file } = await admin
  .from("materials")
  .select("id, student_id, students!inner(student_token)")
  .eq("tutor_id", tutor.user_id)
  .eq("kind", "file")
  .eq("shared", true)
  .limit(1)
  .maybeSingle();

// The test tutor's public page, when they have one that is listed: a visitor's request is the
// only thing the directory asks of the Worker. Searching and reading a page go straight to the
// database. A request written by a program is included too; it is answered without the database.
const { data: listed } = await admin
  .from("tutor_profiles")
  .select("slug")
  .eq("tutor_id", tutor.user_id)
  .eq("published", true)
  .not("approved_at", "is", null)
  .maybeSingle();
// The test parent's and student's accounts, when they exist (the e2e signs them up). A parent's
// Home reads every tutor's page it added in one request to the Worker; a student's lists its links.
const sessionOf = (email) =>
  fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, "content-type": "application/json" },
    body: JSON.stringify({ email, password: process.env.DEV_TEST_PASSWORD }),
  })
    .then((r) => r.json())
    .then((session) => session.access_token ?? null, () => null);
const parentSession = await sessionOf(process.env.DEV_TEST_PARENT_EMAIL ?? "demo.parent@example.com");
const studentSession = await sessionOf(process.env.DEV_TEST_STUDENT_EMAIL ?? "demo.student@example.com");
// A student or parent page opens only for the account that added its link: measure each with the
// test account's own session, on a page it holds (the e2e leaves them holding some).
const accountOf = (session) => (session ? JSON.parse(Buffer.from(session.split(".")[1], "base64url").toString()).sub : null);
const held = async (table, session) => {
  const account = accountOf(session);
  if (!account) return null;
  const { data } = await admin.from(table).select("token").eq("account_id", account).limit(1);
  return data?.[0]?.token ?? null;
};
const heldStudent = await held("student_links", studentSession);
const heldParent = await held("parent_links", parentSession);
const { data: heldFile } = heldStudent
  ? await admin
      .from("materials")
      .select("id, students!inner(student_token)")
      .eq("students.student_token", heldStudent)
      .eq("kind", "file")
      .eq("shared", true)
      .limit(1)
      .maybeSingle()
  : { data: null };

const enquiry = (extra) =>
  JSON.stringify({ name: "CPU test", email: "cpu-test@example.com", forWhom: "me", message: "A request sent by scripts/cpu.mjs to measure the Worker.", took: 9000, ...extra });

if (paths.length === 0) {
  paths = [
    // Pages: static files.
    "/auth/sign-in",
    "/today",
    "/students",
    `/student?id=${student.id}`,
    "/schedule",
    "/payments",
    "/settings",
    `/s/${student.student_token}`,
    `/p/${parent.portal_token}`,
    // The Worker. Signed out, a family page's data is refused at once; signed in, it is read.
    `/api/s/${student.student_token}`,
    ...(heldStudent ? [`STUDENT /api/s/${heldStudent}`] : []),
    ...(heldParent ? [`PARENT /api/p/${heldParent}`] : []),
    ...(parentSession ? ["PARENT /api/home"] : []),
    ...(studentSession ? ["STUDENT /api/home"] : []),
    `/cal/${student.student_token}.ics`,
    `/cal/${parent.portal_token}.ics`,
    ...(file ? [`/files/${file.id}`] : []),
    ...(heldFile ? [`STUDENT /s/${heldStudent}/files/${heldFile.id}`] : []),
    `POST /api/uploads ${JSON.stringify({ studentId: student.id, fileName: "cpu-test.pdf", size: 1000, contentType: "application/pdf" })}`,
    "/find",
    ...(listed
      ? [
          `/t/${listed.slug}`,
          `POST /api/t/${listed.slug}/enquiries ${enquiry({})}`,
          `POST /api/t/${listed.slug}/enquiries ${enquiry({ website: "filled-in-by-a-program" })}`,
        ]
      : []),
  ];
}

const show = (path) =>
  path
    .replace(/ \{.*$/, "")
    .replace(/\/(s|p|cal)\/[^/?.]+/, "/$1/<token>")
    .replace(/[0-9a-f]{8}-[0-9a-f-]{27}/, "<id>");
const publicLink = (path) => /^\/(api\/)?(s|p|cal|t)\//.test(path) || path === "/find";
const get = async (target) => {
  // "PARENT /api/home": as the test parent's account, not the tutor's. "STUDENT ": the student's.
  const member = target.startsWith("PARENT ") ? parentSession : target.startsWith("STUDENT ") ? studentSession : null;
  const [, method = "GET", path, body] = /^(?:(POST) )?(\S+)(?: (.*))?$/.exec(target.replace(/^(PARENT|STUDENT) /, ""));
  const response = await fetch(`${base}${path}`, {
    method,
    redirect: "manual",
    // A browser names the page a form was sent from; a visitor's request is refused without it.
    headers: {
      ...(member ? { authorization: `Bearer ${member}` } : publicLink(path) ? {} : { cookie }),
      ...(body ? { "content-type": "application/json", origin: base } : {}),
    },
    body,
  });
  const bytes = (await response.arrayBuffer()).byteLength;
  return { status: response.status, bytes };
};

console.log(`CPU per request on ${base}, median of ${runs} (after one warm-up)\n`);
console.log("request".padEnd(34), "status".padEnd(7), "bytes".padStart(8), "cpu ms".padStart(8), " each run");
let worst = 0;
for (const path of paths) {
  await get(path);
  const samples = [];
  let last;
  for (let i = 0; i < runs; i++) {
    last = await profile(() => get(path));
    samples.push(last.busy);
  }
  const each = samples.map((s) => s.toFixed(1)).join(" ");
  samples.sort((a, b) => a - b);
  const median = samples[Math.floor(samples.length / 2)];
  worst = Math.max(worst, samples[samples.length - 1]);
  console.log(
    show(path).padEnd(34),
    String(last.out.status).padEnd(7),
    String(last.out.bytes).padStart(8),
    median.toFixed(1).padStart(8),
    ` ${each}`,
  );
  if (top) {
    [...last.self.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 15)
      .forEach(([key, ms]) => console.log(`      ${ms.toFixed(2).padStart(7)}  ${key.slice(0, 110)}`));
  }
}
console.log(`\nSlowest single request: ${worst.toFixed(1)} ms`);
ws.close();
process.exit(0);
