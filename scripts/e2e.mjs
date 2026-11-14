// Dev tool: drives the real app in a headless browser against the dev database.
//   node scripts/e2e.mjs            (expects `npm run dev` on :3000 and the account in .env.local)
import { chromium } from "playwright-core";
import { config } from "dotenv";
import { execFileSync } from "node:child_process";

config({ path: ".env.local", quiet: true });
const base = process.env.SHOTS_BASE_URL ?? "http://localhost:3000";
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
let portalUrl = "";
await step("open a student page", async () => {
  await page.goto(`${base}/students`);
  await page.getByRole("link", { name: /Alex Jansen/ }).click();
  await page.waitForURL("**/students/*");
  await page.getByRole("heading", { name: "Alex Jansen" }).waitFor();
  studentUrl = page.url();
  portalUrl = await page.getByRole("link", { name: "Preview" }).getAttribute("href");
  if (!/\/p\/[A-Za-z0-9_-]{20,}$/.test(portalUrl)) throw new Error(`bad portal url ${portalUrl}`);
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

// ---- The family side: a fresh browser with no cookies. ----
const family = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, timezoneId: "Europe/Lisbon" });
const fpage = await family.newPage();
fpage.on("pageerror", (e) => pageErrors.push(`family: ${String(e).slice(0, 200)}`));

await step("family page opens without an account", async () => {
  await fpage.goto(portalUrl);
  await fpage.getByRole("heading", { name: "Alex Jansen" }).waitFor({ timeout: 15000 });
  await fpage.getByRole("heading", { name: "Next lesson" }).waitFor();
  await fpage.getByText("Due €45.00").first().waitFor();
  await fpage.getByText("How to pay").waitFor();
  await fpage.getByRole("link", { name: "Worksheet 4 - discriminant.pdf", exact: true }).first().waitFor();
  const text = await fpage.locator("main").innerText();
  if (text.includes("Needs more practice with negative coefficients")) throw new Error("private notes leaked to the family page");
});

await step("family can download a shared file", async () => {
  const href = await fpage.getByRole("link", { name: "Worksheet 4 - discriminant.pdf", exact: true }).first().getAttribute("href");
  const response = await family.request.get(`${base}${href}?download=1`);
  const body = await response.body();
  if (response.status() !== 200 || !body.equals(pdf)) throw new Error(`status ${response.status()}`);
});

await step("family can send a file back", async () => {
  await fpage.locator('input[type="file"]').setInputFiles({ name: "homework-photo.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64") });
  await fpage.locator("[data-sonner-toast]", { hasText: "Sent to Maria" }).waitFor({ timeout: 20000 });
  await fpage.getByRole("link", { name: "homework-photo.png", exact: true }).first().waitFor({ timeout: 15000 });
});

await step("tutor sees the family's file marked as theirs", async () => {
  await page.goto(`${studentUrl}?tab=materials`);
  await page.getByRole("link", { name: "homework-photo.png", exact: true }).first().waitFor({ timeout: 15000 });
  await page.getByText("From family").first().waitFor();
});

await step("family calendar feed", async () => {
  const token = portalUrl.split("/p/")[1];
  const response = await family.request.get(`${base}/cal/${token}.ics`);
  const text = await response.text();
  if (response.status() !== 200 || !text.includes("BEGIN:VEVENT")) throw new Error(`status ${response.status()}`);
});

await step("a wrong family link shows nothing", async () => {
  await fpage.goto(`${base}/p/${"x".repeat(32)}`);
  await fpage.getByRole("heading", { name: "This page isn't here" }).waitFor({ timeout: 15000 });
});

await step("family cannot reach tutor pages or tutor files", async () => {
  const today = await family.request.get(`${base}/students`, { maxRedirects: 0 });
  const file = await family.request.get(`${base}${fileHref}`, { maxRedirects: 0 });
  if (![302, 307, 401].includes(today.status()) || ![302, 307, 401].includes(file.status())) throw new Error(`students ${today.status()}, file ${file.status()}`);
  const to = file.headers()["location"] ?? "";
  if (file.status() !== 401 && !to.includes("/auth/sign-in")) throw new Error(`file redirected to ${to}`);
  return `students ${today.status()}, file ${file.status()}`;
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
