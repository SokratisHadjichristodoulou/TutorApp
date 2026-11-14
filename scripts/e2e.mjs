// Dev tool: drives the real app in a headless browser against the dev database.
//   node scripts/e2e.mjs            (expects `npm run cf:preview` on :8787 and the account in .env.local)
import { chromium } from "playwright-core";
import { config } from "dotenv";
import { execFileSync } from "node:child_process";

config({ path: ".env.local", quiet: true });
const base = process.env.SHOTS_BASE_URL ?? "http://localhost:8787";
// This run makes a few hundred server-rendered requests in two minutes. Against the live site on
// Cloudflare's free plan that uses up the CPU allowance and the site starts answering 503.
if (!/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(base) && !process.env.E2E_ALLOW_REMOTE) {
  console.error(`Refusing to run against ${base}. Use a local server (npm run dev, or npm run cf:preview on :8787), or set E2E_ALLOW_REMOTE=1.`);
  process.exit(2);
}
const results = [];
const check = (name, pass, detail = "") => {
  results.push({ name, pass });
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
};
const step = async (name, fn) => {
  try {
    const detail = await fn();
    check(name, true, typeof detail === "string" ? detail : "");
  } catch (error) {
    check(name, false, String(error.message ?? error).split("\n")[0].slice(0, 220));
  }
};

const browser = await chromium.launch({ channel: "chrome", headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: "Europe/Lisbon" });
const page = await context.newPage();
const pageErrors = [];
page.on("pageerror", (e) => pageErrors.push(String(e).slice(0, 200)));
page.on("console", (m) => m.type() === "error" && pageErrors.push(m.text().slice(0, 200)));
/**
 * Clicks a link that opens in a new tab, the way a person does, and checks the tab ends up at
 * the stored file. Fetching the address from code is not enough: Cloudflare treats a page visit
 * differently (it once answered these with the 404 page while every fetch worked).
 */
const opensFile = async (from, link) => {
  const [tab] = await Promise.all([from.context().waitForEvent("page", { timeout: 15000 }), link.click()]);
  await tab.waitForLoadState("domcontentloaded").catch(() => undefined);
  const url = tab.url();
  const notHere = await tab.getByRole("heading", { name: "This page isn't here" }).count();
  await tab.close();
  if (notHere || !url.includes("/storage/v1/object/sign/")) throw new Error(`the link opened ${url.slice(0, 80)}`);
  return "opened from a click";
};
/** Opens an address as a page visit and expects the browser to download it, like "Add to calendar". */
const downloads = async (from, url) => {
  const [download] = await Promise.all([
    from.waitForEvent("download", { timeout: 15000 }),
    from.goto(url).catch(() => undefined),
  ]);
  return download.suggestedFilename();
};
const toast = (text) => page.locator("[data-sonner-toast]", { hasText: text }).first().waitFor({ timeout: 15000 });

await step("create the throwaway account, or find it already there", async () => {
  await page.goto(`${base}/auth/sign-up`);
  await page.fill("#name", "Maria Rossi");
  await page.fill("#email", process.env.DEV_TEST_EMAIL);
  await page.fill("#password", process.env.DEV_TEST_PASSWORD);
  await page.click('button[type="submit"]');
  const outcome = await Promise.race([
    page.waitForURL("**/welcome", { timeout: 20000 }).then(() => "new"),
    page.locator('[role="alert"]').waitFor({ timeout: 20000 }).then(() => "exists"),
    page.getByRole("heading", { name: "Check your email" }).waitFor({ timeout: 20000 }).then(() => "confirm"),
  ]);
  if (outcome === "confirm") throw new Error("the project asks new users to confirm their email");
  if (outcome === "exists") return "account already existed";
  await page.fill("#set-rate", "45");
  await page.fill("#set-link", "meet.google.com/abc-defg-hij");
  await page.fill("#set-pay", "Bank transfer to NL00 BANK 0123 4567 89 (M. Rossi), or cash at the lesson.");
  await page.getByRole("button", { name: "Start using TutorApp" }).click();
  await page.waitForURL("**/today", { timeout: 20000 });
  await page.goto(`${base}/settings`);
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL("**/auth/sign-in", { timeout: 15000 });
  return "signed up and set up";
});

await step("load the sample data", async () => execFileSync("node", ["scripts/seed-demo.mjs", "add"], { encoding: "utf8" }).trim());

await step("signed-out visitor is sent to sign-in", async () => {
  await page.goto(`${base}/today`);
  await page.waitForURL("**/auth/sign-in**", { timeout: 15000 });
});

await step("wrong password shows a specific message", async () => {
  await page.fill("#email", process.env.DEV_TEST_EMAIL);
  await page.fill("#password", "definitely-wrong-password");
  await page.click('button[type="submit"]');
  await page.locator('[role="alert"]', { hasText: "don't match" }).waitFor({ timeout: 15000 });
});

await step("sign in", async () => {
  await page.fill("#password", process.env.DEV_TEST_PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForURL("**/today", { timeout: 20000 });
  await page.getByRole("heading", { name: "To log" }).waitFor();
});

await step("session survives a reload", async () => {
  await page.reload();
  await page.getByRole("heading", { name: "Next lesson" }).waitFor({ timeout: 15000 });
});

await step("one-tap Done on the to-log queue", async () => {
  const before = await page.locator("section", { hasText: "To log" }).getByRole("button", { name: "Done" }).count();
  if (before === 0) return "queue already empty";
  await page.locator("section", { hasText: "To log" }).getByRole("button", { name: "Done" }).first().click();
  await toast("Marked as done");
  await page.waitForFunction(
    (n) => document.querySelectorAll("section").length > 0 && [...document.querySelectorAll("section")].find((s) => s.textContent.includes("To log")).querySelectorAll("li").length < n,
    before,
    { timeout: 15000 },
  );
});

await step("log a lesson with summary and homework", async () => {
  const section = page.locator("section", { hasText: "To log" });
  if ((await section.getByRole("button", { name: /^More for/ }).count()) === 0) return "queue empty";
  await section.getByRole("button", { name: /^More for/ }).first().click();
  await page.getByRole("menuitem", { name: "Log this lesson" }).click();
  await page.fill("#log-summary", "Unseen poetry: structure and voice in two short poems.");
  await page.fill("#log-homework", "Annotate the poem on page 18.");
  await page.getByRole("button", { name: "Save to record" }).click();
  await toast("Lesson logged");
  if (!(await page.locator("[data-sonner-toast]", { hasText: "Send to parent" }).count())) throw new Error("no Send to parent action");
});

await step("share dialog opens with a WhatsApp and Email link", async () => {
  await page.locator("[data-sonner-toast] button", { hasText: "Send to parent" }).first().click();
  await page.getByRole("dialog", { name: "Send the lesson summary" }).waitFor();
  const wa = await page.getByRole("link", { name: "WhatsApp" }).getAttribute("href");
  const mail = await page.getByRole("link", { name: "Email" }).getAttribute("href");
  if (!wa.startsWith("https://wa.me/") || !wa.includes("text=")) throw new Error(`bad wa link ${wa}`);
  if (!mail.startsWith("mailto:")) throw new Error(`bad mailto ${mail}`);
  await page.keyboard.press("Escape");
});

let studentUrl = "";
let studentPageUrl = "";
let parentPageUrl = "";
await step("a student has two links: their own page and the parent's", async () => {
  await page.goto(`${base}/students`);
  await page.getByRole("link", { name: /Alex Jansen/ }).click();
  await page.waitForURL("**/student?id=*");
  await page.getByRole("heading", { name: "Alex Jansen" }).waitFor();
  studentUrl = page.url();
  const links = page.getByRole("region", { name: "Pages to share" }).getByRole("link", { name: "Preview" });
  studentPageUrl = await links.nth(0).getAttribute("href");
  parentPageUrl = await links.nth(1).getAttribute("href");
  if (!/\/s\/[A-Za-z0-9_-]{20,}$/.test(studentPageUrl)) throw new Error(`bad student url ${studentPageUrl}`);
  if (!/\/p\/[A-Za-z0-9_-]{20,}$/.test(parentPageUrl)) throw new Error(`bad parent url ${parentPageUrl}`);
  if (studentPageUrl.split("/s/")[1] === parentPageUrl.split("/p/")[1]) throw new Error("the two links share one secret");
});

await step("the parent's invitation covers both children", async () => {
  const share = page.getByRole("region", { name: "Pages to share" });
  await share.getByText("One page for Alex Jansen and Emma Jansen").waitFor();
  await share.getByRole("button", { name: "Send" }).nth(1).click();
  const dialog = page.getByRole("dialog", { name: "Send Sofie their page" });
  await dialog.waitFor();
  const text = await dialog.locator("#share-text").inputValue();
  if (!text.includes("Alex and Emma's lessons") || !text.includes(parentPageUrl)) throw new Error(text.slice(0, 160));
  const wa = await dialog.getByRole("link", { name: "WhatsApp" }).getAttribute("href");
  if (!wa.startsWith("https://wa.me/31612345678?")) throw new Error(`parent number missing: ${wa.slice(0, 60)}`);
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
});

await step("the student's invitation goes to no saved contact and mentions no money", async () => {
  await page.getByRole("region", { name: "Pages to share" }).getByRole("button", { name: "Send" }).nth(0).click();
  const dialog = page.getByRole("dialog", { name: "Send Alex their page" });
  await dialog.waitFor();
  const text = await dialog.locator("#share-text").inputValue();
  if (!text.includes(studentPageUrl) || /paid|due|balance/i.test(text)) throw new Error(text.slice(0, 160));
  const wa = await dialog.getByRole("link", { name: "WhatsApp" }).getAttribute("href");
  if (!wa.startsWith("https://wa.me/?")) throw new Error(`should have no number: ${wa.slice(0, 60)}`);
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
});

const pdf = Buffer.from(
  "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 144]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n",
);
let fileHref = "";
await step("upload a file to materials (direct to storage)", async () => {
  await page.getByRole("tab", { name: /Materials/ }).click();
  await page.locator('input[type="file"]').first().setInputFiles({ name: "Worksheet 4 - discriminant.pdf", mimeType: "application/pdf", buffer: pdf });
  await toast("Worksheet 4 - discriminant.pdf added");
  const link = page.getByRole("link", { name: "Worksheet 4 - discriminant.pdf", exact: true }).first();
  await link.waitFor();
  fileHref = await link.getAttribute("href");
});

await step("tutor can download the uploaded file", async () => {
  const response = await context.request.get(`${base}${fileHref}?download=1`);
  const body = await response.body();
  if (response.status() !== 200 || !body.equals(pdf)) throw new Error(`status ${response.status()}, ${body.length} bytes`);
  return `${body.length} bytes round-tripped`;
});

await step("tutor opens the uploaded file by clicking it", async () =>
  opensFile(page, page.getByRole("link", { name: "Worksheet 4 - discriminant.pdf", exact: true }).first()),
);

await step("add a link to materials", async () => {
  await page.getByRole("button", { name: "Add a link" }).click();
  await page.fill("#mat-url", "desmos.com/calculator");
  await page.fill("#mat-title", "Desmos graphing calculator");
  await page.getByRole("button", { name: "Add link" }).click();
  await toast("Link added");
  const href = await page.getByRole("link", { name: "Desmos graphing calculator" }).first().getAttribute("href");
  if (href !== "https://desmos.com/calculator") throw new Error(`href ${href}`);
});

await step("record a payment and see the balance drop", async () => {
  await page.getByRole("tab", { name: "Payments" }).click();
  await page.getByRole("button", { name: "Record payment" }).first().click();
  await page.fill("#pay-amount", "45");
  await page.getByRole("button", { name: "Record payment" }).last().click();
  await toast("Payment of €45.00 recorded");
  await page.getByText("€45.00 due", { exact: false }).first().waitFor({ timeout: 15000 });
});

await step("schedule: clicking an empty slot opens a prefilled lesson", async () => {
  await page.goto(`${base}/schedule`);
  await page.getByRole("button", { name: /^Add a lesson on Sunday/ }).click();
  await page.getByRole("dialog", { name: "New lesson" }).waitFor();
  const day = await page.inputValue("#lesson-day");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) throw new Error(`day ${day}`);
  await page.keyboard.press("Escape");
  return `prefilled ${day}`;
});

await step("calendar feed for the tutor", async () => {
  await page.goto(`${base}/settings`);
  const url = await page.getByLabel("Calendar address").inputValue();
  const response = await context.request.get(url);
  const text = await response.text();
  if (response.status() !== 200 || !response.headers()["content-type"].includes("text/calendar")) throw new Error(`status ${response.status()}`);
  const events = (text.match(/BEGIN:VEVENT/g) ?? []).length;
  if (events < 10) throw new Error(`only ${events} events`);
  return `${events} events`;
});

await step("add a brother or sister to a parent who is already there", async () => {
  await page.goto(`${base}/students`);
  await page.getByRole("button", { name: "Add student" }).click();
  const dialog = page.getByRole("dialog", { name: "Add a student" });
  await dialog.waitFor();
  await page.fill("#st-name", "Pedro Costa");
  const option = await page.locator("#st-parent-choice option", { hasText: "Rui Costa" }).getAttribute("value");
  await page.selectOption("#st-parent-choice", option);
  if ((await page.inputValue("#st-email")) !== "rui.costa@example.com") throw new Error("the parent's details were not filled in");
  await dialog.getByRole("button", { name: "Add student" }).click();
  await page.waitForURL(/\/student\?id=[0-9a-f-]{36}$/, { timeout: 20000 });
  await page.getByRole("region", { name: "Pages to share" }).getByText("One page for Pedro Costa and Mila Costa").waitFor({ timeout: 15000 });
});

await step("what siblings owe is one line and one reminder for the parent", async () => {
  await page.goto(`${base}/payments`);
  await page.getByText("2 children on one bill").waitFor({ timeout: 15000 });
  await page.getByRole("button", { name: "Remind for all" }).click();
  const dialog = page.getByRole("dialog", { name: "Remind Sofie" });
  await dialog.waitFor();
  const text = await dialog.locator("#share-text").inputValue();
  if (!text.includes("€90.00 is outstanding for 2 lessons with Alex and Emma.")) throw new Error(text.slice(0, 200));
  await page.keyboard.press("Escape");
});

// ---- The student's side: a fresh browser with no cookies. ----
const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, timezoneId: "Europe/Lisbon" };
const studentSide = await browser.newContext(phone);
const spage = await studentSide.newPage();
spage.on("pageerror", (e) => pageErrors.push(`student: ${String(e).slice(0, 200)}`));

await step("student page opens without an account and shows materials, never money", async () => {
  await spage.goto(studentPageUrl);
  await spage.getByRole("heading", { name: "Alex Jansen" }).waitFor({ timeout: 15000 });
  await spage.getByRole("heading", { name: "Materials" }).waitFor();
  await spage.getByRole("heading", { name: "Homework" }).waitFor();
  await spage.getByRole("link", { name: "Worksheet 4 - discriminant.pdf", exact: true }).first().waitFor();
  const text = await spage.locator("body").innerText();
  if (/€|How to pay|outstanding|\bDue\b|\bPaid\b/i.test(text)) throw new Error("money is visible on the student page");
  if (text.includes("Needs more practice with negative coefficients")) throw new Error("private notes leaked to the student page");
});

await step("student can download a shared file", async () => {
  const href = await spage.getByRole("link", { name: "Worksheet 4 - discriminant.pdf", exact: true }).first().getAttribute("href");
  const response = await studentSide.request.get(`${base}${href}?download=1`);
  const body = await response.body();
  if (response.status() !== 200 || !body.equals(pdf)) throw new Error(`status ${response.status()}`);
});

await step("student opens a shared file by clicking it", async () =>
  opensFile(spage, spage.getByRole("link", { name: "Worksheet 4 - discriminant.pdf", exact: true }).first()),
);

await step("student can upload their work", async () => {
  await spage.locator('input[type="file"]').setInputFiles({ name: "homework-photo.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64") });
  await spage.locator("[data-sonner-toast]", { hasText: "Sent to Maria" }).waitFor({ timeout: 20000 });
  await spage.getByRole("link", { name: "homework-photo.png", exact: true }).first().waitFor({ timeout: 15000 });
  await spage.getByText("Sent by you").first().waitFor();
});

await step("student can filter old materials", async () => {
  await spage.getByRole("radiogroup", { name: "Show" }).getByText(/^From you/).click();
  await spage.getByRole("link", { name: "Worksheet 4 - discriminant.pdf", exact: true }).waitFor({ state: "detached", timeout: 5000 });
  await spage.getByRole("link", { name: "homework-photo.png", exact: true }).first().waitFor();
  await spage.getByRole("radiogroup", { name: "Show" }).getByText(/^From Maria/).click();
  await spage.getByRole("link", { name: "homework-photo.png", exact: true }).waitFor({ state: "detached", timeout: 5000 });
  await spage.getByRole("link", { name: "Desmos graphing calculator" }).first().waitFor();
});

await step("tutor sees the student's file marked as theirs", async () => {
  await page.goto(`${studentUrl}&tab=materials`);
  await page.getByRole("link", { name: "homework-photo.png", exact: true }).first().waitFor({ timeout: 15000 });
  await page.getByText("From student").first().waitFor();
});

await step("tutor opens the student's file by clicking it", async () =>
  opensFile(page, page.getByRole("link", { name: "homework-photo.png", exact: true }).first()),
);

await step("an old address of a student's page still opens it", async () => {
  const id = studentUrl.split("id=")[1].split("&")[0];
  await page.goto(`${base}/students/${id}`);
  await page.waitForURL(`**/student?id=${id}`, { timeout: 15000 });
  await page.getByRole("heading", { name: "Alex Jansen" }).waitFor();
});

await step("student calendar feed", async () => {
  const token = studentPageUrl.split("/s/")[1];
  const response = await studentSide.request.get(`${base}/cal/${token}.ics`);
  const text = await response.text();
  if (response.status() !== 200 || !text.includes("BEGIN:VEVENT")) throw new Error(`status ${response.status()}`);
  if (text.includes("Emma Jansen")) throw new Error("a sibling's lessons are in the student's feed");
});

await step("student's Add to calendar button downloads the feed", async () => {
  const href = await spage.getByRole("link", { name: "Add your lessons to your calendar" }).getAttribute("href");
  const name = await downloads(spage, `${base}${href}`);
  if (!name.endsWith(".ics")) throw new Error(`downloaded ${name}`);
  await spage.goto(studentPageUrl);
  return name.replace(/^.{6}.*(\.ics)$/, "<token>$1");
});

// ---- The parent's side: another fresh browser. ----
const parentSide = await browser.newContext(phone);
const ppage = await parentSide.newPage();
ppage.on("pageerror", (e) => pageErrors.push(`parent: ${String(e).slice(0, 200)}`));

await step("parent page opens without an account and adds up both children", async () => {
  await ppage.goto(parentPageUrl);
  await ppage.getByRole("heading", { name: "Alex and Emma" }).waitFor({ timeout: 15000 });
  await ppage.getByRole("heading", { name: "To pay" }).waitFor();
  await ppage.getByText("€90.00", { exact: true }).first().waitFor();
  await ppage.getByText("How to pay").waitFor();
  await ppage.getByRole("heading", { name: "Alex Jansen" }).waitFor();
  await ppage.getByRole("heading", { name: "Emma Jansen" }).waitFor();
  await ppage.getByText("Due €45.00").first().waitFor();
  const text = await ppage.locator("body").innerText();
  if (text.includes("Worksheet 4 - discriminant.pdf") || text.includes("homework-photo.png")) throw new Error("materials are listed on the parent page");
  if (text.includes("Needs more practice with negative coefficients")) throw new Error("private notes leaked to the parent page");
});

await step("parent can open the statement and the lesson record", async () => {
  const alex = ppage.locator("section", { has: ppage.getByRole("heading", { name: "Alex Jansen" }) });
  await alex.getByText("Payments and charges").click();
  await alex.getByText("Bank transfer").first().waitFor();
  await alex.getByText("All lessons so far").click();
  await alex.getByText("Factorising quadratics with a leading coefficient of 1.", { exact: false }).waitFor();
});

await step("parent can write to the tutor, and say they have paid", async () => {
  const paid = await ppage.getByRole("link", { name: "Tell Maria you've paid" }).getAttribute("href");
  const ask = await ppage.getByRole("link", { name: "A question about a payment" }).getAttribute("href");
  for (const href of [paid, ask]) {
    if (!href.startsWith("mailto:") && !href.startsWith("https://wa.me/")) throw new Error(`bad link ${href.slice(0, 60)}`);
  }
  if (!decodeURIComponent(paid).includes("I have just paid €90.00 for Alex and Emma's lessons")) throw new Error(decodeURIComponent(paid).slice(0, 200));
});

await step("parent calendar feed has every child's lessons", async () => {
  const token = parentPageUrl.split("/p/")[1];
  const response = await parentSide.request.get(`${base}/cal/${token}.ics`);
  const text = await response.text();
  if (response.status() !== 200 || !text.includes("Alex Jansen") || !text.includes("Emma Jansen")) throw new Error(`status ${response.status()}`);
});

await step("each link only opens its own page", async () => {
  const studentToken = studentPageUrl.split("/s/")[1];
  const parentToken = parentPageUrl.split("/p/")[1];
  await ppage.goto(`${base}/p/${studentToken}`);
  await ppage.getByRole("heading", { name: "This page isn't here" }).waitFor({ timeout: 15000 });
  await ppage.goto(`${base}/s/${parentToken}`);
  await ppage.getByRole("heading", { name: "This page isn't here" }).waitFor({ timeout: 15000 });
  await ppage.goto(`${base}/s/${"x".repeat(32)}`);
  await ppage.getByRole("heading", { name: "This page isn't here" }).waitFor({ timeout: 15000 });
  const fileId = fileHref.split("/").pop();
  const viaParent = await parentSide.request.get(`${base}/s/${parentToken}/files/${fileId}`, { maxRedirects: 0 });
  if (viaParent.status() !== 404) throw new Error(`the parent's link opened a file: ${viaParent.status()}`);
});

await step("neither can reach tutor pages, tutor data or tutor files", async () => {
  // A tutor page is the same static file for everyone; what matters is that it shows nothing
  // and sends a visitor without a session to sign-in.
  await spage.goto(`${base}/students`);
  await spage.waitForURL("**/auth/sign-in**", { timeout: 15000 });
  const shell = await (await studentSide.request.get(`${base}/students`)).text();
  if (shell.includes("Alex Jansen")) throw new Error("a student's name is in the static page");
  // The database refuses a browser without a session, whatever it asks for.
  for (const table of ["students", "lessons", "transactions", "materials", "parents", "tutors"]) {
    const rows = await parentSide.request.get(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/${table}?select=*&limit=1`, {
      headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY },
    });
    const body = await rows.text();
    if (rows.ok() && body.trim() !== "[]") throw new Error(`${table} is readable without a session`);
  }
  const file = await parentSide.request.get(`${base}${fileHref}`, { maxRedirects: 0 });
  if (![302, 307, 401].includes(file.status())) throw new Error(`file ${file.status()}`);
  const to = file.headers()["location"] ?? "";
  if (file.status() !== 401 && !to.includes("/auth/sign-in")) throw new Error(`file redirected to ${to}`);
  const upload = await parentSide.request.post(`${base}/api/uploads`, { data: { studentId: studentUrl.split("id=")[1], fileName: "x.pdf", size: 10, contentType: "application/pdf" } });
  if (upload.status() !== 401) throw new Error(`upload without a session answered ${upload.status()}`);
  return `file ${file.status()}, upload ${upload.status()}`;
});

await step("sign out", async () => {
  await page.goto(`${base}/settings`);
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL("**/auth/sign-in", { timeout: 15000 });
  await page.goto(`${base}/today`);
  await page.waitForURL("**/auth/sign-in**", { timeout: 15000 });
});

await browser.close();
const failed = results.filter((r) => !r.pass);
if (pageErrors.length) console.log("\nBROWSER ERRORS:\n" + [...new Set(pageErrors)].join("\n"));
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
