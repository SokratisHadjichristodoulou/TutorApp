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
page.on("console", (m) => m.type() === "error" && pageErrors.push(`${m.text().slice(0, 200)} ${m.location().url ?? ""}`.trim()));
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
    page.getByText("An account with that email already exists").waitFor({ timeout: 20000 }).then(() => "exists"),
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

const LESSON = "Lesson 5: Quadratic formula";
const lessonBlock = (on) => on.getByRole("listitem", { name: `Lesson: ${LESSON}` });
const lessonFiles = ["1 - Slides.pdf", "2 - Worksheet.pdf", "3 - Answers.pdf"];
await step("materials: upload three files as one lesson, with a few words about it", async () => {
  await page.getByRole("button", { name: "Upload a lesson" }).click();
  const dialog = page.getByRole("dialog", { name: "Upload a lesson" });
  await dialog.getByLabel("Title").fill(LESSON);
  await dialog.getByLabel(/^Description/).fill("Where the formula comes from, then practice. Answers are for checking.");
  // Chosen in another order: a lesson lists its files by name.
  await dialog.getByLabel("Lesson files").setInputFiles(
    [2, 0, 1].map((i) => ({ name: lessonFiles[i], mimeType: "application/pdf", buffer: pdf })),
  );
  await dialog.getByRole("button", { name: "Upload 3 files" }).click();
  await toast(`3 files added to ${LESSON}`);
  const lesson = lessonBlock(page);
  await lesson.getByText("Where the formula comes from").waitFor({ timeout: 15000 });
  const files = lesson.getByRole("list", { name: `In ${LESSON}` }).getByRole("link");
  await files.nth(2).waitFor({ timeout: 15000 });
  const names = await files.allInnerTexts();
  if (names.join("|") !== lessonFiles.join("|")) throw new Error(`lesson holds ${names.join(", ")}`);
});

await step("materials: add a link to the lesson from its menu", async () => {
  await page.getByRole("button", { name: "More for Desmos graphing calculator" }).first().click();
  await page.getByRole("menuitem", { name: "Add to a lesson" }).click();
  const dialog = page.getByRole("dialog", { name: "Add Desmos graphing calculator to a lesson" });
  await dialog.getByLabel("Lesson", { exact: true }).selectOption({ label: LESSON });
  await dialog.getByRole("button", { name: "Add to lesson", exact: true }).click();
  await toast(`Added to ${LESSON}`);
  await lessonBlock(page).getByRole("link", { name: "Desmos graphing calculator" }).waitFor({ timeout: 15000 });
});

await step("materials: tick two items and make a new lesson of them, then take them out again", async () => {
  await page.getByRole("checkbox", { name: "Select Worksheet 4 - discriminant.pdf" }).first().check();
  await page.getByRole("checkbox", { name: "Select Formula sheet: quadratics" }).first().check();
  const bar = page.getByRole("region", { name: "Selected items" });
  await bar.getByText("2 selected").waitFor();
  await bar.getByRole("button", { name: "Add to a lesson" }).click();
  const dialog = page.getByRole("dialog", { name: "Add 2 items to a lesson" });
  await dialog.getByLabel("Lesson", { exact: true }).selectOption({ label: "A new lesson" });
  await dialog.getByLabel("Title").fill("Revision pack");
  await dialog.getByLabel(/^Description/).fill("For the mock exam.");
  await dialog.getByRole("button", { name: "Make lesson" }).click();
  await toast("Added 2 items to Revision pack");
  const pack = page.getByRole("listitem", { name: "Lesson: Revision pack" });
  await pack.getByRole("link", { name: "Worksheet 4 - discriminant.pdf", exact: true }).waitFor({ timeout: 15000 });
  await pack.getByText("Formula sheet: quadratics").waitFor();
  await pack.getByText("For the mock exam.").waitFor();
  if ((await bar.count()) > 0) throw new Error("the selection stayed after the move");

  // Every item of the lesson at once, with its own box, and out again.
  await page.getByRole("checkbox", { name: "Select everything in Revision pack" }).check();
  await bar.getByText("2 selected").waitFor();
  await bar.getByRole("button", { name: "Take out of lesson" }).click();
  await toast("Taken out of the lesson");
  await pack.getByText("No files yet").waitFor({ timeout: 15000 });
  if ((await pack.getByRole("link").count()) > 0) throw new Error("items are still in the lesson");
});

await step("record a payment and see the balance drop", async () => {
  await page.getByRole("tab", { name: "Payments" }).click();
  await page.getByRole("button", { name: "Record payment" }).first().click();
  await page.fill("#pay-amount", "45");
  await page.getByRole("button", { name: "Record payment" }).last().click();
  await toast("Payment of €45.00 recorded");
  await page.getByText("€45.00 due", { exact: false }).first().waitFor({ timeout: 15000 });
});

await step("move a student onto a monthly fee: this month's fee is added at once", async () => {
  await page.goto(`${base}/students`);
  await page.getByRole("link", { name: /Tomás Silva/ }).click();
  await page.getByRole("heading", { name: "Tomás Silva" }).waitFor({ timeout: 15000 });
  await page.getByRole("tab", { name: "Payments" }).click();
  await page.getByText("Charged per lesson").waitFor();
  await page.getByRole("button", { name: "Change" }).click();
  const dialog = page.getByRole("dialog", { name: "Edit details" });
  await dialog.waitFor();
  await dialog.getByRole("radiogroup", { name: "How you charge" }).getByText("Monthly fee").click();
  await page.fill("#st-monthly", "160");
  await page.selectOption("#st-start", "this");
  await dialog.getByRole("button", { name: "Save details" }).click();
  await toast("Details saved");
  await page.getByText("Monthly fee €160.00").waitFor({ timeout: 15000 });
  const month = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" }).format(new Date());
  // A lesson logged earlier in this run stays charged: the fee only covers what comes after.
  await page.getByText(`Monthly fee · ${month}`).first().waitFor({ timeout: 15000 });
});

await step("saving again does not add the fee twice", async () => {
  await page.getByRole("button", { name: "Change" }).click();
  const dialog = page.getByRole("dialog", { name: "Edit details" });
  await dialog.waitFor();
  if (await page.locator("#st-start").count()) throw new Error("asked for a first fee again");
  await dialog.getByRole("button", { name: "Save details" }).click();
  await toast("Details saved");
  await page.waitForTimeout(1500);
  const fees = await page.getByText(/^Monthly fee · /).count();
  if (fees !== 1) throw new Error(`${fees} monthly fees`);
});

await step("a monthly student's lesson starts unticked, and can still be charged", async () => {
  await page.getByRole("tab", { name: "Lessons" }).click();
  const row = page.locator("li", { hasText: "Ratios in recipes" }).first();
  await row.getByRole("button", { name: /^More for/ }).click();
  await page.getByRole("menuitem", { name: "Log this lesson" }).click();
  const dialog = page.getByRole("dialog").last();
  await dialog.getByText("Covered by the monthly fee.").waitFor();
  const box = dialog.getByRole("checkbox", { name: /Charge for this lesson/ });
  if (await box.isChecked()) throw new Error("charged by default");
  await box.check();
  await dialog.getByText("Charged on top of the monthly fee, for an extra lesson.").waitFor();
  await page.keyboard.press("Escape");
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

// Every student and parent page is an invite to an account: the test student and parent sign up
// from their invites (or sign in, from an earlier run) and keep their sessions from here on.
const PARENT_EMAIL = process.env.DEV_TEST_PARENT_EMAIL ?? "demo.parent@example.com";
const STUDENT_EMAIL = process.env.DEV_TEST_STUDENT_EMAIL ?? "demo.student@example.com";
/** Opens an invite signed out, makes an account of its kind from it (or signs in), and lands on Home. */
const acceptInvite = async (p, url, kind, name, email) => {
  await p.goto(url);
  await p.getByRole("heading", { name: "Your tutor invited you" }).waitFor({ timeout: 15000 });
  await p.getByRole("link", { name: `Create a ${kind} account` }).click();
  await p.getByRole("heading", { name: `Create your ${kind} account` }).waitFor({ timeout: 15000 });
  if (await p.getByRole("radio").count()) throw new Error("an invite's sign-up still asks which kind of account");
  await p.fill("#name", name);
  await p.fill("#email", email);
  await p.fill("#password", process.env.DEV_TEST_PASSWORD);
  await p.click('button[type="submit"]');
  const outcome = await Promise.race([
    p.waitForURL("**/home", { timeout: 20000 }).then(() => "new"),
    p.getByText("An account with that email already exists").waitFor({ timeout: 20000 }).then(() => "exists"),
  ]);
  if (outcome === "exists") {
    // The sign-in link carries the invite along.
    await p.getByRole("link", { name: "Sign in", exact: true }).click();
    await p.waitForURL("**/auth/sign-in?**", { timeout: 15000 });
    await p.fill("#email", email);
    await p.fill("#password", process.env.DEV_TEST_PASSWORD);
    await p.click('button[type="submit"]');
    await p.waitForURL("**/home", { timeout: 20000 });
  }
  await p.getByRole("heading", { name: `Hello, ${name.split(" ")[0]}` }).waitFor({ timeout: 15000 });
  return outcome === "new" ? "signed up" : "signed in";
};
/** Opens a family page as the account that holds it. A first visit adds it and opens Home: go back to it. */
const openPage = async (p, url) => {
  await p.goto(url);
  const footer = p.getByText("This page is on your account");
  const where = await Promise.race([
    p.waitForURL("**/home", { timeout: 20000 }).then(() => "home"),
    footer.waitFor({ timeout: 20000 }).then(() => "page"),
  ]);
  if (where === "home") {
    await p.goto(url);
    await footer.waitFor({ timeout: 15000 });
  }
};

await step("a student link shows only an invite to an account, and nothing of the student", async () => {
  await spage.goto(studentPageUrl);
  await spage.getByRole("heading", { name: "Your tutor invited you" }).waitFor({ timeout: 15000 });
  const text = await spage.locator("body").innerText();
  if (/Alex|Maria|Worksheet|Homework/.test(text)) throw new Error(`the invite shows the student's page: ${text.slice(0, 160)}`);
  const token = studentPageUrl.split("/s/")[1];
  const api = await studentSide.request.get(`${base}/api/s/${token}`);
  if (api.status() !== 401) throw new Error(`the page's data answered ${api.status()} signed out`);
  const file = await studentSide.request.get(`${base}${fileHref.replace(/^\/files\//, `/s/${token}/files/`)}`, { maxRedirects: 0 });
  if (file.status() !== 302 || !String(file.headers()["location"]).endsWith(`/s/${token}`)) throw new Error(`a file answered ${file.status()} signed out`);
});

await step("a student makes an account from the invite, and lands on Home with this tutor", async () => {
  const how = await acceptInvite(spage, studentPageUrl, "student", "Alex Jansen", STUDENT_EMAIL);
  await spage.getByRole("region", { name: "Calendar" }).waitFor({ timeout: 15000 });
  await spage.getByRole("region", { name: /with Maria Rossi$/ }).first().waitFor();
  return how;
});

await step("student page shows materials, never money", async () => {
  await openPage(spage, studentPageUrl);
  await spage.getByRole("heading", { name: "Alex Jansen" }).waitFor({ timeout: 15000 });
  await spage.getByRole("heading", { name: "Materials" }).waitFor();
  await spage.getByRole("heading", { name: "Homework" }).waitFor();
  await spage.getByRole("link", { name: "Worksheet 4 - discriminant.pdf", exact: true }).first().waitFor();
  const text = await spage.locator("body").innerText();
  if (/€|How to pay|outstanding|\bDue\b|\bPaid\b/i.test(text)) throw new Error("money is visible on the student page");
  if (text.includes("Needs more practice with negative coefficients")) throw new Error("private notes leaked to the student page");
});

await step("student page shows the lesson as one, with its description and files", async () => {
  const lesson = lessonBlock(spage);
  await lesson.waitFor({ timeout: 15000 });
  await lesson.getByText("Where the formula comes from").waitFor();
  // The download buttons are links too, with no text of their own.
  const names = (await lesson.getByRole("list", { name: `In ${LESSON}` }).getByRole("link").allInnerTexts()).filter(Boolean);
  const want = [...lessonFiles, "Desmos graphing calculator"].sort();
  if ([...names].sort().join("|") !== want.join("|")) throw new Error(`lesson holds ${names.join(", ")}`);
  await opensFile(spage, lesson.getByRole("link", { name: "2 - Worksheet.pdf", exact: true }));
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

await step("materials: hiding a lesson takes it off the student's page, deleting it removes its files", async () => {
  await page.getByRole("button", { name: `More for ${LESSON}` }).click();
  await page.getByRole("menuitem", { name: "Hide from the student" }).click();
  await toast(`${LESSON} is hidden from the student`);
  await lessonBlock(page).getByText("Hidden from the student").first().waitFor({ timeout: 15000 });
  await spage.reload();
  await spage.getByRole("heading", { name: "Materials" }).waitFor({ timeout: 15000 });
  await spage.getByRole("link", { name: "Worksheet 4 - discriminant.pdf", exact: true }).first().waitFor();
  if ((await lessonBlock(spage).count()) > 0) throw new Error("a hidden lesson is on the student's page");
  if ((await spage.getByRole("link", { name: "1 - Slides.pdf" }).count()) > 0) throw new Error("a hidden lesson's file is on the student's page");

  await page.getByRole("button", { name: `More for ${LESSON}` }).click();
  await page.getByRole("menuitem", { name: "Delete lesson" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete lesson and 4 items" }).click();
  await toast("Lesson deleted");
  await lessonBlock(page).waitFor({ state: "detached", timeout: 15000 });
  if ((await page.getByRole("link", { name: "1 - Slides.pdf" }).count()) > 0) throw new Error("the lesson's files are still there");
  await page.getByRole("link", { name: "Worksheet 4 - discriminant.pdf", exact: true }).first().waitFor();
});

await step("an old address of a student's page still opens it", async () => {
  const id = studentUrl.split("id=")[1].split("&")[0];
  await page.goto(`${base}/students/${id}`);
  await page.waitForURL(`**/student?id=${id}`, { timeout: 15000 });
  await page.getByRole("heading", { name: "Alex Jansen" }).waitFor();
});

/* ---- The whiteboard ---- */
const board = page.locator("[data-whiteboard]");
const boardCount = async () => Number(await board.getAttribute("data-items"));
/** What the board saved in this browser, read straight from IndexedDB. */
const savedItems = () =>
  page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const open = indexedDB.open("tutorapp-whiteboard");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const all = open.result.transaction("boards").objectStore("boards").getAll();
          all.onsuccess = () => {
            const board = all.result.sort((a, b) => b.updatedAt - a.updatedAt)[0];
            resolve(board?.pages?.[board.page]?.items ?? []);
          };
        };
      }),
  );
/** The camera of the board on screen, as last saved: where it looks and how far it is zoomed. */
const savedCamera = () =>
  page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const open = indexedDB.open("tutorapp-whiteboard");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const all = open.result.transaction("boards").objectStore("boards").getAll();
          all.onsuccess = () => resolve(all.result.sort((a, b) => b.updatedAt - a.updatedAt)[0]?.camera);
        };
      }),
  );
let canvasBox;
// The tools and the board controls float along the top, about 60px tall: drawing stays below them.
const onBoard = (x, y) => [canvasBox.x + x, canvasBox.y + y];

await step("whiteboard: pen, straight line and text", async () => {
  await page.goto(`${base}/whiteboard`);
  await board.waitFor();
  await page.locator("[data-whiteboard][data-ready]").waitFor();
  canvasBox = await page.locator("[data-whiteboard] canvas").boundingBox();
  await page.getByRole("button", { name: "Pen (P)" }).click();
  await page.mouse.move(...onBoard(300, 250));
  await page.mouse.down();
  for (let i = 0; i <= 30; i++) await page.mouse.move(...onBoard(300 + i * 10, 250 + Math.sin(i / 3) * 30));
  await page.mouse.up();
  await page.keyboard.press("l");
  await page.mouse.move(...onBoard(300, 400));
  await page.mouse.down();
  await page.mouse.move(...onBoard(600, 400), { steps: 5 });
  await page.mouse.up();
  await page.keyboard.press("t");
  await page.mouse.click(...onBoard(300, 120));
  await page.keyboard.type("Solve x² - 5x + 6 = 0");
  await page.keyboard.press("Escape");
  if ((await boardCount()) !== 3) throw new Error(`${await boardCount()} items on the board`);
  await page.waitForTimeout(800); // the board saves half a second after the last change
  const kinds = (await savedItems()).map((i) => i.kind).join(",");
  if (kinds !== "stroke,line,text") throw new Error(`saved ${kinds}`);
});

await step("whiteboard: paste a picture and turn it", async () => {
  await page.evaluate(async () => {
    const c = document.createElement("canvas");
    c.width = 400;
    c.height = 200;
    c.getContext("2d").fillRect(0, 0, 400, 200);
    const blob = await new Promise((r) => c.toBlob(r, "image/png"));
    const dt = new DataTransfer();
    dt.items.add(new File([blob], "worksheet.png", { type: "image/png" }));
    document.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true }));
  });
  await page.waitForFunction(() => document.querySelector("[data-whiteboard]")?.dataset.items === "4");
  // The pasted picture sits in the middle, selected; its turn handle is 28px above its top edge.
  const cx = canvasBox.width / 2;
  const cy = canvasBox.height / 2;
  await page.mouse.move(...onBoard(cx, cy - 100 - 28));
  await page.mouse.down();
  await page.mouse.move(...onBoard(cx + 200, cy), { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(700);
  const picture = (await savedItems()).find((i) => i.kind === "image");
  if (!picture || Math.abs(picture.r - Math.PI / 2) > 0.1) throw new Error(`picture turned to ${picture?.r}`);
  return `turned ${Math.round((picture.r * 180) / Math.PI)} degrees`;
});

await step("whiteboard: the eraser cuts through ink", async () => {
  await page.keyboard.press("e");
  await page.mouse.move(...onBoard(450, 200));
  await page.mouse.down();
  await page.mouse.move(...onBoard(450, 300), { steps: 8 });
  await page.mouse.up();
  if ((await boardCount()) !== 5) throw new Error(`${await boardCount()} items after erasing`);
});

await step("whiteboard: select by dragging a box, delete, undo", async () => {
  await page.keyboard.press("v");
  await page.mouse.move(...onBoard(200, 80));
  await page.mouse.down();
  await page.mouse.move(...onBoard(canvasBox.width - 20, canvasBox.height - 20), { steps: 5 });
  await page.mouse.up();
  if ((await board.getAttribute("data-selected")) !== "5") throw new Error(`${await board.getAttribute("data-selected")} selected`);
  await page.keyboard.press("Delete");
  if ((await boardCount()) !== 0) throw new Error("delete left items");
  await page.keyboard.press("Control+z");
  if ((await boardCount()) !== 5) throw new Error("undo did not bring them back");
});

await step("whiteboard: kept after a reload", async () => {
  await page.waitForTimeout(800);
  await page.reload();
  await page.locator("[data-whiteboard][data-ready]").waitFor();
  await page.waitForFunction(() => document.querySelector("[data-whiteboard]")?.dataset.items === "5", null, { timeout: 10000 });
});

await step("whiteboard: send to a student's materials", async () => {
  await page.getByRole("button", { name: /^Send/ }).click();
  await page.getByRole("dialog").getByLabel("Send to", { exact: true }).selectOption({ label: "Alex Jansen" });
  await page.getByRole("dialog").getByRole("button", { name: "Send", exact: true }).click();
  await toast("Sent to Alex Jansen's materials");
  await page.goto(`${studentUrl}&tab=materials`);
  await page.getByRole("link", { name: /^Board 1 .*\.pdf$/ }).first().waitFor({ timeout: 15000 });
});

await step("whiteboard: right-drag moves the board and the mouse wheel zooms", async () => {
  await page.goto(`${base}/whiteboard`);
  await page.locator("[data-whiteboard][data-ready]").waitFor();
  canvasBox = await page.locator("[data-whiteboard] canvas").boundingBox();
  const items = await boardCount();
  const before = await savedCamera();
  await page.mouse.move(...onBoard(700, 400));
  await page.mouse.down({ button: "right" });
  await page.mouse.move(...onBoard(500, 300), { steps: 6 });
  await page.mouse.up({ button: "right" });
  await page.waitForTimeout(800);
  const moved = await savedCamera();
  if (Math.round((moved.x - before.x) * before.z) !== 200 || Math.round((moved.y - before.y) * before.z) !== 100)
    throw new Error(`right-drag moved the view by ${moved.x - before.x}, ${moved.y - before.y}`);
  if ((await boardCount()) !== items) throw new Error("right-drag drew or erased something");
  await page.mouse.move(...onBoard(600, 350));
  await page.mouse.wheel(0, -100);
  await page.waitForTimeout(800);
  const zoomed = await savedCamera();
  if (!(zoomed.z > moved.z)) throw new Error(`the wheel did not zoom in (${moved.z} to ${zoomed.z})`);
  for (let i = 0; i < 8; i++) await page.mouse.wheel(0, 100);
  await page.waitForTimeout(800);
  const out = await savedCamera();
  if (!(out.z < zoomed.z / 2)) throw new Error(`the wheel did not zoom out (${zoomed.z} to ${out.z})`);
  return `zoom ${moved.z.toFixed(2)} → ${zoomed.z.toFixed(2)} → ${out.z.toFixed(2)}`;
});

await step("whiteboard: colours open from the pen, close while writing, and the pointer is a pen", async () => {
  // The whole page back in view.
  await page.keyboard.press("0");
  const options = page.getByRole("group", { name: "Colour and size" });
  const pen = page.getByRole("button", { name: "Pen (P)" });
  const tools = await page.getByRole("toolbar", { name: "Tools" }).boundingBox();
  if (!tools || tools.y > canvasBox.y + 80) throw new Error("the tools are not along the top");
  await pen.click();
  await options.waitFor();
  await options.getByRole("radio", { name: "Blue" }).click();
  await options.getByRole("radio", { name: "Bold" }).click();
  if ((await pen.getAttribute("aria-expanded")) !== "true") throw new Error("the pen does not say its options are open");
  const before = await boardCount();
  await page.mouse.move(...onBoard(500, 500));
  const cursor = await page.locator("[data-whiteboard] canvas").evaluate((c) => c.style.cursor);
  if (!cursor.startsWith('url("data:image/svg+xml') || !cursor.includes(encodeURIComponent("#2459c7"))) throw new Error(`cursor ${cursor.slice(0, 60)}`);
  await page.mouse.down();
  await page.mouse.move(...onBoard(560, 520), { steps: 4 });
  await options.waitFor({ state: "detached", timeout: 2000 });
  await page.mouse.up();
  if ((await boardCount()) !== before + 1) throw new Error("the stroke was not drawn");
  // Pressing the pen again brings them back, and again puts them away.
  await pen.click();
  await options.getByRole("radio", { name: "Blue", checked: true }).waitFor();
  await pen.click();
  await options.waitFor({ state: "detached", timeout: 2000 });
  await page.keyboard.press("Control+z");
  if ((await boardCount()) !== before) throw new Error("undo did not remove the stroke");
  // Back to black and medium, as it was.
  await pen.click();
  await options.getByRole("radio", { name: "Black" }).click();
  await options.getByRole("radio", { name: "Medium" }).click();
  await page.keyboard.press("Escape");
  await options.waitFor({ state: "detached", timeout: 2000 });
});

await step("whiteboard: the highlighter marks over writing without hiding it", async () => {
  await page.keyboard.press("0");
  await page.getByRole("button", { name: /^Highlighter/ }).click();
  const options = page.getByRole("group", { name: "Colour and size" });
  await options.getByRole("radiogroup", { name: "Highlighter colour" }).getByRole("radio", { name: "Green" }).click();
  await options.getByRole("radio", { name: "Wide" }).click();
  await page.mouse.move(...onBoard(290, 250));
  const cursor = await page.locator("[data-whiteboard] canvas").evaluate((c) => c.style.cursor);
  if (!cursor.includes(encodeURIComponent("#a8ee8c"))) throw new Error("the pointer is not the green highlighter");
  const before = await boardCount();
  // Shift held: one straight mark along the start of the first page's writing.
  await page.keyboard.down("Shift");
  await page.mouse.down();
  await page.mouse.move(...onBoard(470, 262), { steps: 6 });
  await page.mouse.up();
  await page.keyboard.up("Shift");
  if ((await boardCount()) !== before + 1) throw new Error("the highlight was not drawn");
  await page.waitForTimeout(800);
  const mark = (await savedItems()).at(-1);
  if (!mark?.highlight || mark.color !== "#a8ee8c" || mark.points.length !== 4)
    throw new Error(`saved ${JSON.stringify({ highlight: mark?.highlight, color: mark?.color, points: mark?.points.length })}`);
  // On blank paper it shows green; over the pen's ink, the ink stays dark.
  const pixels = (x, y) =>
    page.locator("[data-whiteboard] canvas").evaluate(
      (c, [x, y]) => {
        const dpr = c.width / c.getBoundingClientRect().width;
        const d = c.getContext("2d").getImageData(Math.round(x * dpr) - 2, Math.round(y * dpr) - 2, 5, 5).data;
        const all = [];
        for (let i = 0; i < d.length; i += 4) all.push([d[i], d[i + 1], d[i + 2]]);
        const darkest = all.reduce((a, b) => (a[0] + a[1] + a[2] <= b[0] + b[1] + b[2] ? a : b));
        const middle = all[12];
        return { darkest, middle };
      },
      [x, y],
    );
  const paper = await pixels(440, 255);
  const [r, g, b] = paper.middle;
  if (!(g > 200 && g - r > 40 && g - b > 60)) throw new Error(`blank paper under the highlight is ${paper.middle}`);
  const ink = await pixels(300, 250);
  if (ink.darkest[0] + ink.darkest[1] + ink.darkest[2] > 240) throw new Error(`the ink under the highlight faded to ${ink.darkest}`);
  return `paper ${paper.middle.join(",")}, ink ${ink.darkest.join(",")}`;
});

await step("whiteboard: add a page, turn it upright, and the PDF has every page", async () => {
  const pages = page.getByRole("toolbar", { name: "Pages" });
  const onFirst = await boardCount();
  await pages.getByRole("button", { name: "Add page" }).click();
  await page.waitForFunction(() => document.querySelector("[data-whiteboard]")?.dataset.pages === "2");
  if ((await board.getAttribute("data-page")) !== "2") throw new Error("the new page did not open");
  if ((await boardCount()) !== 0) throw new Error("the new page is not blank");
  await pages.getByRole("button", { name: "Portrait page (upright)" }).click();
  if ((await pages.getByRole("button", { name: "Portrait page (upright)" }).getAttribute("aria-pressed")) !== "true")
    throw new Error("the page did not turn upright");
  // Upright, the sheet is taller than it is wide: a line down its middle lands on it.
  await page.keyboard.press("l");
  const middle = canvasBox.width / 2;
  await page.mouse.move(...onBoard(middle, 200));
  await page.mouse.down();
  await page.mouse.move(...onBoard(middle, 600), { steps: 5 });
  await page.mouse.up();
  if ((await boardCount()) !== 1) throw new Error("the line did not land on the new page");
  // Off the sheet, nothing is drawn.
  await page.mouse.move(...onBoard(20, 400));
  await page.mouse.down();
  await page.mouse.move(...onBoard(60, 420), { steps: 3 });
  await page.mouse.up();
  if ((await boardCount()) !== 1) throw new Error("ink went down off the sheet");

  // Page Up goes back to the first page, as it was.
  await page.keyboard.press("PageUp");
  await page.waitForFunction(() => document.querySelector("[data-whiteboard]")?.dataset.page === "1");
  if ((await boardCount()) !== onFirst) throw new Error(`the first page has ${await boardCount()} items, not ${onFirst}`);

  const [download] = await Promise.all([
    page.waitForEvent("download", { timeout: 20000 }),
    page.getByRole("button", { name: "Download as a PDF" }).click(),
  ]);
  if (download.suggestedFilename() !== "Board 1.pdf") throw new Error(`downloaded ${download.suggestedFilename()}`);
  const pdf = (await import("node:fs")).readFileSync(await download.path()).toString("latin1");
  if (!pdf.startsWith("%PDF-") || !/\/Count 2 /.test(pdf)) throw new Error("the PDF does not have both pages");
  if (!pdf.includes("/MediaBox [0 0 841.89 595.28]") || !pdf.includes("/MediaBox [0 0 595.28 841.89]"))
    throw new Error("the PDF's pages are not one sideways, one upright");

  await page.getByRole("button", { name: /^Send/ }).click();
  await page.getByRole("dialog").getByLabel("Send to", { exact: true }).selectOption({ label: "Alex Jansen" });
  await page.getByRole("dialog").getByRole("button", { name: "Send", exact: true }).click();
  await page.locator("[data-sonner-toast]", { hasText: "Sent 2 pages to Alex Jansen's materials" }).first().waitFor({ timeout: 30000 });

  // The second page goes again; the board is back to one.
  await page.keyboard.press("PageDown");
  await page.waitForFunction(() => document.querySelector("[data-whiteboard]")?.dataset.page === "2");
  await pages.getByRole("button", { name: "Delete this page" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete page" }).click();
  await page.waitForFunction(() => document.querySelector("[data-whiteboard]")?.dataset.pages === "1");
  if ((await boardCount()) !== onFirst) throw new Error("the first page did not come back after the delete");
  return `${pdf.length} bytes`;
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
  await openPage(spage, studentPageUrl);
  return name.replace(/^.{6}.*(\.ics)$/, "<token>$1");
});

// ---- The parent's side: another fresh browser. ----
const parentSide = await browser.newContext(phone);
const ppage = await parentSide.newPage();
ppage.on("pageerror", (e) => pageErrors.push(`parent: ${String(e).slice(0, 200)}`));

await step("a parent link shows only an invite; a parent makes an account from it and lands on Home", async () => {
  await ppage.goto(parentPageUrl);
  await ppage.getByRole("heading", { name: "Your tutor invited you" }).waitFor({ timeout: 15000 });
  if (/Alex|Emma|€/.test(await ppage.locator("body").innerText())) throw new Error("the invite shows the parent's page");
  const api = await parentSide.request.get(`${base}/api/p/${parentPageUrl.split("/p/")[1]}`);
  if (api.status() !== 401) throw new Error(`the page's data answered ${api.status()} signed out`);
  const how = await acceptInvite(ppage, parentPageUrl, "parent", "Sofie Jansen", PARENT_EMAIL);
  await ppage.getByRole("region", { name: "To pay" }).getByRole("listitem", { name: "Maria Rossi" }).waitFor({ timeout: 15000 });
  return how;
});

await step("parent page adds up both children", async () => {
  await openPage(ppage, parentPageUrl);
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
  // Signed in, a student is sent to their own home from a tutor page.
  await spage.goto(`${base}/students`);
  await spage.waitForURL("**/home", { timeout: 15000 });
  // A signed-in parent opens no tutor's file.
  const theirs = await ppage.context().request.get(`${base}${fileHref}`, { maxRedirects: 0 });
  if (theirs.status() !== 404) throw new Error(`a parent's session opened a tutor's file: ${theirs.status()}`);
  // A tutor page is the same static file for everyone; what matters is that it shows nothing
  // and sends a visitor without a session to sign-in.
  const outsider = await browser.newContext(phone);
  const opage = await outsider.newPage();
  await opage.goto(`${base}/students`);
  await opage.waitForURL("**/auth/sign-in**", { timeout: 15000 });
  const parentSide = outsider;
  const shell = await (await outsider.request.get(`${base}/students`)).text();
  if (shell.includes("Alex Jansen")) throw new Error("a student's name is in the static page");
  // The database refuses a browser without a session, whatever it asks for.
  for (const table of ["students", "lessons", "transactions", "materials", "parents", "tutors", "groups", "group_members"]) {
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
  await outsider.close();
  return `file ${file.status()}, upload ${upload.status()}`;
});

// ---- Groups: several students taught together. ----
const GROUP = "Year 10 Maths";
const daysFromNow = (n) => new Date(Date.now() + n * 86_400_000).toLocaleDateString("en-CA", { timeZone: "Europe/Lisbon" });
const tomorrow = daysFromNow(1);
let groupUrl = "";
let milaPage = "";
let milaParentPage = "";
const groupSection = (title) => page.locator("section", { has: page.getByRole("heading", { name: title, exact: true }) });

await step("groups: make a group of three students", async () => {
  await page.goto(`${base}/students`);
  await page.getByRole("button", { name: "New group" }).click();
  const dialog = page.getByRole("dialog", { name: "New group" });
  await dialog.locator("#gr-name").fill(GROUP);
  await dialog.locator("#gr-subject").fill("Maths");
  for (const name of ["Mila Costa", "Noah Fischer", "Tomás Silva"]) await dialog.getByRole("checkbox", { name }).check();
  await dialog.locator("#gr-price").fill("20");
  await dialog.locator("#gr-link").fill("meet.google.com/grp-abcd-efg");
  await dialog.getByRole("button", { name: "Make group" }).click();
  await page.waitForURL("**/group?id=*", { timeout: 15000 });
  await page.getByRole("heading", { name: GROUP }).waitFor({ timeout: 15000 });
  groupUrl = page.url();
  await page.getByText("3 students · €20.00 each per lesson").waitFor();
});

await step("groups: a student sees their group before any lesson is scheduled", async () => {
  await page.goto(`${base}/students`);
  await page.getByRole("link", { name: /Mila Costa/ }).click();
  await page.getByRole("heading", { name: "Mila Costa" }).waitFor({ timeout: 15000 });
  const links = page.getByRole("region", { name: "Pages to share" }).getByRole("link", { name: "Preview" });
  milaPage = await links.nth(0).getAttribute("href");
  milaParentPage = await links.nth(1).getAttribute("href");
  await openPage(spage, milaPage);
  const groups = spage.getByRole("region", { name: "Your group" });
  await groups.waitFor({ timeout: 15000 });
  await groups.getByText(GROUP, { exact: true }).waitFor();
  await groups.getByText("No group lesson scheduled yet", { exact: false }).waitFor();
  const text = await groups.innerText();
  if (/Noah|Tomás|€/.test(text)) throw new Error("the group card names another student or shows money");
  await page.goto(groupUrl);
  await page.getByRole("heading", { name: GROUP }).waitFor({ timeout: 15000 });
});

let groupFileHref = "";
await step("groups: materials shared with the group reach every student in it", async () => {
  await page.goto(groupUrl);
  const shelf = page.getByRole("region", { name: "Materials" });
  await shelf.getByRole("button", { name: "Add a link" }).click();
  const add = page.getByRole("dialog", { name: "Add a link" });
  await add.locator("#mat-url").fill("example.com/algebra-practice");
  await add.locator("#mat-title").fill("Algebra practice");
  await add.getByRole("button", { name: "Add link" }).click();
  await toast("Link added");
  await shelf.locator('input[type="file"]').first().setInputFiles({ name: "Group worksheet 1.pdf", mimeType: "application/pdf", buffer: pdf });
  await toast("Group worksheet 1.pdf added");
  await shelf.getByRole("link", { name: "Group worksheet 1.pdf", exact: true }).waitFor({ timeout: 15000 });

  // Mila finds both under her group, and opens the file by clicking it.
  await openPage(spage, milaPage);
  const card = spage.getByRole("region", { name: "Your group" });
  await card.getByRole("link", { name: "Algebra practice", exact: true }).waitFor({ timeout: 15000 });
  const file = card.getByRole("link", { name: "Group worksheet 1.pdf", exact: true });
  groupFileHref = await file.getAttribute("href");
  await opensFile(spage, file);

  // Tomás, also in the group, finds the same file.
  await page.goto(`${base}/students`);
  await page.getByRole("link", { name: /Tomás Silva/ }).click();
  await page.getByRole("heading", { name: "Tomás Silva" }).waitFor({ timeout: 15000 });
  const tomasPage = await page.getByRole("region", { name: "Pages to share" }).getByRole("link", { name: "Preview" }).nth(0).getAttribute("href");
  await openPage(spage, tomasPage);
  await spage.getByRole("region", { name: "Your group" }).getByRole("link", { name: "Group worksheet 1.pdf", exact: true }).waitFor({ timeout: 15000 });
  // The next steps start on the group's page.
  await page.goto(groupUrl);
  await page.getByRole("heading", { name: GROUP }).waitFor({ timeout: 15000 });
  return "on Mila's and Tomás's pages";
});

await step("groups: a lesson shared with the group shows as one on a student's page", async () => {
  const shelf = page.getByRole("region", { name: "Materials" });
  await shelf.getByRole("button", { name: "Upload a lesson" }).click();
  const dialog = page.getByRole("dialog", { name: "Upload a lesson" });
  await dialog.getByLabel("Title").fill("Week 2: Simultaneous equations");
  await dialog.getByLabel(/^Description/).fill("Read the notes before Thursday.");
  await dialog.getByLabel("Lesson files").setInputFiles([
    { name: "Notes.pdf", mimeType: "application/pdf", buffer: pdf },
    { name: "Exercises.pdf", mimeType: "application/pdf", buffer: pdf },
  ]);
  await dialog.getByRole("button", { name: "Upload 2 files" }).click();
  await toast("2 files added to Week 2: Simultaneous equations");
  await openPage(spage, milaPage);
  const lesson = spage
    .getByRole("region", { name: "Your group" })
    .getByRole("listitem", { name: "Lesson: Week 2: Simultaneous equations" });
  await lesson.getByText("Read the notes before Thursday.").waitFor({ timeout: 15000 });
  await lesson.getByRole("link", { name: "Exercises.pdf", exact: true }).waitFor();
  await lesson.getByRole("link", { name: "Notes.pdf", exact: true }).waitFor();
});

await step("groups: a group's file stays shut to students outside it, and off the parent's page", async () => {
  // Alex is not in the group: his link cannot open the group's file, even with its id.
  const fileId = groupFileHref.split("/").pop();
  const alexToken = studentPageUrl.split("/s/")[1];
  const viaAlex = await studentSide.request.get(`${base}/s/${alexToken}/files/${fileId}`, { maxRedirects: 0 });
  if (viaAlex.status() !== 404) throw new Error(`a student outside the group opened its file: ${viaAlex.status()}`);
  await openPage(spage, studentPageUrl);
  await spage.getByRole("heading", { name: "Alex Jansen" }).waitFor({ timeout: 15000 });
  if (/Group worksheet 1\.pdf|Algebra practice/.test(await spage.locator("body").innerText())) throw new Error("the group's materials are on another student's page");
  await openPage(ppage, milaParentPage);
  await ppage.getByRole("heading", { name: "Mila Costa" }).first().waitFor({ timeout: 15000 });
  if (/Group worksheet 1\.pdf|Algebra practice/.test(await ppage.locator("body").innerText())) throw new Error("the group's materials are on the parent's page");
  return `Alex's link answered ${viaAlex.status()}`;
});

await step("groups: schedule a weekly lesson once for the whole group", async () => {
  await page.getByRole("button", { name: "New group lesson" }).first().click();
  const dialog = page.getByRole("dialog", { name: "New lesson" });
  if ((await dialog.locator("#lesson-group").inputValue()) !== groupUrl.split("id=")[1]) throw new Error("the group is not chosen");
  if ((await dialog.locator("#lesson-price").inputValue()) !== "20") throw new Error("the price per student is not the group's");
  await dialog.locator("#lesson-day").fill(tomorrow);
  await dialog.locator("#lesson-time").fill("18:30");
  await dialog.locator("#lesson-repeat").selectOption("4");
  await dialog.locator("#lesson-topic").fill("Linear equations");
  await dialog.getByRole("button", { name: "Add group lesson" }).click();
  await toast("4 group lessons added for 3 students");
  await groupSection("Coming up").getByText("· 3 students").first().waitFor({ timeout: 15000 });
  const rows = await groupSection("Coming up").getByText("· 3 students").count();
  if (rows !== 4) throw new Error(`${rows} rows, not 4`);
});

await step("groups: the schedule shows a group lesson once, not once per student", async () => {
  await page.goto(`${base}/schedule?week=${tomorrow}`);
  await page.getByRole("heading", { name: "Schedule" }).waitFor({ timeout: 15000 });
  // The week grid; the list for phones is on the page too, hidden.
  const blocks = page.locator("button:visible", { hasText: GROUP });
  await blocks.first().waitFor({ timeout: 15000 });
  const count = await blocks.count();
  if (count !== 1) throw new Error(`${count} blocks for one group lesson`);
});

await step("groups: each student's page has the group lesson and the group's link", async () => {
  await page.goto(`${base}/students`);
  await page.getByRole("link", { name: /Mila Costa/ }).click();
  await page.getByRole("heading", { name: "Mila Costa" }).waitFor({ timeout: 15000 });
  const links = page.getByRole("region", { name: "Pages to share" }).getByRole("link", { name: "Preview" });
  milaPage = await links.nth(0).getAttribute("href");
  milaParentPage = await links.nth(1).getAttribute("href");
  await page.getByText(GROUP, { exact: true }).first().waitFor();
  await openPage(spage, milaPage);
  await spage.getByText(`Next group lesson · ${GROUP}`).waitFor({ timeout: 15000 });
  const join = await spage.getByRole("link", { name: "Join" }).getAttribute("href");
  if (!join.includes("meet.google.com/grp-abcd-efg")) throw new Error(`Join goes to ${join}`);
  // The group card points at the same lesson rather than offering a second Join button.
  await spage.getByRole("region", { name: "Your group" }).getByText("Your next lesson, above.").waitFor();
  const text = await spage.locator("body").innerText();
  if (/Noah|Tomás/.test(text)) throw new Error("another student in the group is named on the page");
  if (/€/.test(text)) throw new Error("money is visible on the student page");
});

await step("groups: the parent's page lists it under the group's name", async () => {
  await openPage(ppage, milaParentPage);
  await ppage.getByRole("heading", { name: "Mila Costa" }).first().waitFor({ timeout: 15000 });
  await ppage.getByText(`Group: ${GROUP}`).first().waitFor();
  if (/Noah|Tomás/.test(await ppage.locator("body").innerText())) throw new Error("another student in the group is named on the page");
});

await step("groups: one log records everyone, with a student who missed it and is not charged", async () => {
  await page.goto(groupUrl);
  await groupSection("Coming up").getByRole("button", { name: /^More for/ }).first().click();
  await page.getByRole("menuitem", { name: "Log this lesson" }).click();
  const dialog = page.getByRole("dialog", { name: "Log group lesson" });
  await dialog.getByRole("radiogroup", { name: "Did Tomás Silva come?" }).getByText("Missed").click();
  await dialog.getByRole("checkbox", { name: "Charge Tomás Silva" }).uncheck();
  await dialog.locator("#group-log-summary").fill("Linear equations: balancing both sides.");
  await dialog.locator("#group-log-homework").fill("Exercise 5, questions 1 to 10.");
  await dialog.getByRole("button", { name: "Save to record" }).click();
  await toast("Group lesson logged");
  await groupSection("Record").getByText("Linear equations: balancing both sides.").waitFor({ timeout: 15000 });

  await openPage(ppage, milaParentPage);
  const mila = ppage.locator("section", { has: ppage.getByRole("heading", { name: "Mila Costa" }) });
  await mila.getByText("All lessons so far").click();
  const lessonRow = mila.locator("li", { hasText: "Linear equations: balancing both sides." }).first();
  await lessonRow.waitFor({ timeout: 15000 });
  const lessonText = await lessonRow.innerText();
  if (!lessonText.includes("€20.00")) throw new Error("Mila's group lesson is not charged at the price per student");
  if (!lessonText.includes(`Group: ${GROUP}`)) throw new Error("the lesson does not say it was the group's");

  await page.goto(`${base}/students`);
  await page.getByRole("link", { name: /Tomás Silva/ }).click();
  await page.getByRole("heading", { name: "Tomás Silva" }).waitFor({ timeout: 15000 });
  const record = page.locator("section", { has: page.getByRole("heading", { name: "Record", exact: true }) });
  const row = record.locator("li", { hasText: GROUP }).first();
  await row.waitFor({ timeout: 15000 });
  if (!(await row.innerText()).includes("Linear equations: balancing both sides.")) throw new Error("the shared notes are not on Tomás's row");
  if (/€20\.00/.test(await row.innerText())) throw new Error("Tomás is charged for a lesson he missed");
});

await step("groups: a student who joins gets the lessons still to come", async () => {
  await page.goto(groupUrl);
  await page.getByRole("button", { name: "Edit group" }).click();
  const dialog = page.getByRole("dialog", { name: "Edit group" });
  await dialog.getByRole("checkbox", { name: "Léa Dubois-Martin" }).check();
  await dialog.locator("#gr-link").fill("meet.google.com/new-link-xyz");
  await dialog.getByRole("button", { name: "Save group" }).click();
  await toast("Group saved");
  await page.getByText("4 students · €20.00 each per lesson").waitFor({ timeout: 15000 });
  const rows = await groupSection("Coming up").getByText("· 4 students").count();
  if (rows !== 3) throw new Error(`${rows} lessons for four students, not 3`);
});

await step("groups: a new link reaches every student's lessons still to come", async () => {
  // Mila's own lesson comes first now, so her feed shows the group's lessons and their links.
  const token = milaPage.split("/s/")[1];
  const text = await (await studentSide.request.get(`${base}/cal/${token}.ics`)).text();
  const group = text.split("BEGIN:VEVENT").filter((event) => event.includes("group lesson with"));
  if (group.length !== 4) throw new Error(`${group.length} group lessons in Mila's feed`);
  const linked = group.filter((event) => event.includes("meet.google.com/new-link-xyz")).length;
  if (linked !== 3) throw new Error(`${linked} of the 3 lessons still to come have the new link`);
  // Her page's group card still shows the group's next lesson, with the new link.
  await openPage(spage, milaPage);
  const card = spage.getByRole("region", { name: "Your group" });
  await card.getByText("Next:", { exact: false }).waitFor({ timeout: 15000 });
  const join = await card.getByRole("link", { name: "Join" }).getAttribute("href");
  if (!join.includes("meet.google.com/new-link-xyz")) throw new Error(`the group's Join goes to ${join}`);
});

await step("groups: moving a lesson and the following ones moves each of them once", async () => {
  await page.goto(groupUrl);
  await groupSection("Coming up").getByRole("button", { name: /^More for/ }).first().click();
  await page.getByRole("menuitem", { name: "Change time or details" }).click();
  const dialog = page.getByRole("dialog", { name: "Change group lesson" });
  if ((await dialog.locator("#lesson-day").inputValue()) !== daysFromNow(8)) throw new Error("not the first lesson still to come");
  await dialog.locator("#lesson-day").fill(daysFromNow(9));
  await dialog.getByText("This and following").click();
  await dialog.getByRole("button", { name: "Save changes" }).click();
  await toast("This and the following lessons changed");
});

await step("groups: the tutor's calendar has each group lesson once, on the right days", async () => {
  await page.goto(`${base}/settings`);
  const url = await page.getByLabel("Calendar address").inputValue();
  const text = await (await context.request.get(url)).text();
  const starts = text
    .split("BEGIN:VEVENT")
    .filter((event) => event.includes(`SUMMARY:${GROUP} (group)`))
    .map((event) => /DTSTART:(\d{8})/.exec(event)?.[1])
    .sort();
  // The first was given; the other three each moved one day later, once.
  const want = [1, 9, 16, 23].map((n) => daysFromNow(n).replaceAll("-", ""));
  if (JSON.stringify(starts) !== JSON.stringify(want)) throw new Error(`group lessons on ${starts.join(", ")}, not ${want.join(", ")}`);
});

await step("groups: Done, then Add notes, leaves a student on a monthly fee uncharged", async () => {
  // A one-off group lesson yesterday, so it waits in To log. Noah is billed per month.
  await page.goto(groupUrl);
  await page.getByRole("button", { name: "New group lesson" }).first().click();
  const dialog = page.getByRole("dialog", { name: "New lesson" });
  await dialog.locator("#lesson-day").fill(daysFromNow(-1));
  await dialog.locator("#lesson-time").fill("09:00");
  await dialog.locator("#lesson-topic").fill("Simultaneous equations");
  await dialog.getByRole("button", { name: "Add group lesson" }).click();
  await toast("Group lesson added");
  await page.goto(`${base}/today`);
  const row = page.locator("section", { hasText: "To log" }).locator("li", { hasText: GROUP }).first();
  await row.waitFor({ timeout: 15000 });
  await row.getByRole("button", { name: "Done" }).click();
  await page.locator("[data-sonner-toast]", { hasText: "Marked as done for everyone" }).getByRole("button", { name: "Add notes" }).click();
  const record = page.getByRole("dialog", { name: "Group lesson record" });
  if (await record.getByRole("checkbox", { name: "Charge Noah Fischer" }).isChecked()) throw new Error("Noah is ticked to be charged");
  if (!(await record.getByRole("checkbox", { name: "Charge Mila Costa" }).isChecked())) throw new Error("Mila is not ticked to be charged");
  await record.locator("#group-log-summary").fill("Simultaneous equations by elimination.");
  await record.getByRole("button", { name: "Save changes" }).click();
  await toast("Group lesson logged");
  await page.goto(`${base}/students`);
  await page.getByRole("link", { name: /Noah Fischer/ }).click();
  await page.getByRole("heading", { name: "Noah Fischer" }).waitFor({ timeout: 15000 });
  const noah = page.locator("li", { hasText: "Simultaneous equations by elimination." }).first();
  await noah.waitFor({ timeout: 15000 });
  if ((await noah.innerText()).includes("€")) throw new Error("Noah was charged for a lesson his monthly fee covers");
});

await step("groups: deleting the group keeps the lesson already given", async () => {
  await page.goto(groupUrl);
  await page.getByRole("button", { name: `More for ${GROUP}`, exact: true }).click();
  await page.getByRole("menuitem", { name: "Delete group" }).click();
  await page.getByRole("button", { name: "Delete group" }).click();
  await page.waitForURL("**/students", { timeout: 15000 });
  await openPage(spage, milaPage);
  await spage.getByRole("heading", { name: "Mila Costa" }).waitFor({ timeout: 15000 });
  if (await spage.getByText(`Next group lesson · ${GROUP}`).count()) throw new Error("a deleted group's lesson is still coming up");
  if (await spage.getByRole("region", { name: "Your group" }).count()) throw new Error("a deleted group is still on the student's page");
  const file = await studentSide.request.get(`${base}${groupFileHref}`, { maxRedirects: 0 });
  if (file.status() !== 404) throw new Error(`a deleted group's file still opens: ${file.status()}`);
  await openPage(ppage, milaParentPage);
  const mila = ppage.locator("section", { has: ppage.getByRole("heading", { name: "Mila Costa" }) });
  await mila.getByText("All lessons so far").click();
  await mila.getByText("Linear equations: balancing both sides.").first().waitFor({ timeout: 15000 });
});

// ---- The tutor directory: a public profile, the search anyone can use, and requests. ----
// Its own address and an unlikely subject, so a real tutor in the same database is never touched.
const SLUG = "maria-rossi-e2e";
const SUBJECT = "Zymurgy";
const COURSE = "Zymurgy for beginners";
const visitorSide = await browser.newContext(phone);
const vpage = await visitorSide.newPage();
vpage.on("pageerror", (e) => pageErrors.push(`visitor: ${String(e).slice(0, 200)}`));
const database = process.env.NEXT_PUBLIC_SUPABASE_URL;
const asNobody = { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY };
const searchFor = async (words) => {
  await vpage.goto(`${base}/find`);
  await vpage.getByRole("heading", { name: "Find a tutor" }).waitFor({ timeout: 15000 });
  await vpage.getByRole("searchbox", { name: "What do you want to learn?" }).fill(words);
  await vpage.getByRole("button", { name: "Search" }).click();
  await vpage.waitForURL(/\/find\?q=/, { timeout: 15000 });
  // Either a list of tutors or the empty state has replaced the previous answer.
  await vpage.getByRole("heading", { name: new RegExp(`for “${words}”|No tutors found`) }).waitFor({ timeout: 15000 });
  return vpage.getByRole("link", { name: /Maria Rossi/ }).count();
};
const sendRequest = (body) =>
  visitorSide.request.post(`${base}/api/t/${SLUG}/enquiries`, {
    headers: { origin: base, "content-type": "application/json" },
    data: { name: "Anna Petrou", email: "anna.petrou@example.com", forWhom: "me", took: 9000, ...body },
  });

await step("directory: the tutor writes a public profile, and nothing is public yet", async () => {
  await page.goto(`${base}/profile`);
  await page.getByRole("heading", { name: "Public profile" }).waitFor({ timeout: 15000 });
  await page.getByText("Nothing about you is public").waitFor();
  if ((await page.locator("#pf-name").inputValue()) !== "Maria Rossi") throw new Error("the public name does not start as the account name");
  await page.fill("#pf-slug", SLUG);
  await page.fill("#pf-headline", "Brewing science, from first principles");
  await page.fill("#pf-about", "Ten years of teaching.\nPatient with beginners.");
  await page.getByRole("checkbox", { name: "In person" }).check();
  await page.fill("#pf-city", "Lisbon");
  await page.getByRole("checkbox", { name: "English" }).check();
  await page.getByRole("checkbox", { name: "Portuguese" }).check();
  await page.getByRole("button", { name: "Save profile" }).click();
  await toast("Profile saved");
  await page.getByText("Not published", { exact: true }).waitFor({ timeout: 15000 });
  await vpage.goto(`${base}/t/${SLUG}`);
  await vpage.getByRole("heading", { name: "This tutor isn't listed" }).waitFor({ timeout: 15000 });
});

await step("directory: publishing needs a course", async () => {
  await page.getByRole("button", { name: "Publish" }).click();
  await page.locator("[data-sonner-toast]", { hasText: "Add a course first" }).first().waitFor({ timeout: 15000 });
});

await step("directory: add courses, and hide one", async () => {
  await page.getByRole("button", { name: "Add a course" }).first().click();
  let dialog = page.getByRole("dialog", { name: "Add a course" });
  await dialog.locator("#co-title").fill(COURSE);
  await dialog.locator("#co-subject").fill(SUBJECT);
  await dialog.locator("#co-level").fill("Adults");
  await dialog.locator("#co-minutes").selectOption("90");
  await dialog.locator("#co-price").fill("40");
  await dialog.locator("#co-description").fill("Yeast, malt and patience.");
  // The page re-reads the list a moment after "Course added". Hold that read back, and open
  // "Add a course" again in between, from the empty list's own button: the dialog must stay
  // open when the list arrives and that button goes. (It used to vanish, half filled in.)
  const slowList = async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 2000));
    await route.continue();
  };
  const listRead = (url) => url.pathname.endsWith("/rest/v1/tutor_courses") && url.searchParams.has("order");
  await page.route(listRead, slowList);
  const reloaded = page.waitForResponse((response) => listRead(new URL(response.url())), { timeout: 15000 });
  await dialog.getByRole("button", { name: "Add course" }).click();
  await toast("Course added");
  await page.getByRole("button", { name: "Add a course" }).first().click();
  dialog = page.getByRole("dialog", { name: "Add a course" });
  await dialog.waitFor();
  // The list arrives behind the open dialog (which hides the page from screen readers, so look
  // for the row itself rather than its buttons).
  await reloaded;
  await page.locator("li", { hasText: COURSE }).first().waitFor({ timeout: 15000 });
  await page.unroute(listRead, slowList);
  if (!(await dialog.isVisible())) throw new Error("the Add a course dialog closed when the list reloaded");
  await dialog.locator("#co-title").fill("Unfinished draft course");
  await dialog.locator("#co-subject").fill("Draftology");
  await dialog.getByRole("button", { name: "Add course" }).click();
  await dialog.waitFor({ state: "detached", timeout: 15000 });
  await page.getByRole("button", { name: "More for Unfinished draft course" }).click();
  await page.getByRole("menuitem", { name: "Hide from my page" }).click();
  await toast("Hidden from your page");
  const row = page.locator("li", { hasText: COURSE }).first();
  if (!(await row.innerText()).includes("Adults · One to one · 1 h 30 min · €40.00 a lesson")) throw new Error(await row.innerText());
});

await step("directory: a photo is shrunk in the browser and stored as a small JPEG", async () => {
  await page.getByLabel("Choose a photo").setInputFiles({ name: "portrait.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64") });
  await toast("Photo updated");
  const src = await page.locator('img[src*="/profile-photos/"]').first().getAttribute("src");
  const stored = await visitorSide.request.get(src);
  if (stored.status() !== 200 || !String(stored.headers()["content-type"]).startsWith("image/jpeg")) throw new Error(`photo ${stored.status()} ${stored.headers()["content-type"]}`);
  if ((await stored.body()).length > 200_000) throw new Error("the photo was not shrunk");
});

await step("directory: a published profile waits for the owner's approval", async () => {
  await page.getByRole("button", { name: "Publish" }).click();
  await toast("It shows in the search once you are approved");
  await page.getByText("Waiting for approval", { exact: true }).waitFor({ timeout: 15000 });
  await vpage.goto(`${base}/t/${SLUG}`);
  await vpage.getByRole("heading", { name: "This tutor isn't listed" }).waitFor({ timeout: 15000 });
  if (await searchFor(SUBJECT)) throw new Error("a tutor nobody approved is in the search");
});

await step("directory: the tutor can preview their page, and nobody else can", async () => {
  await page.goto(`${base}/t/${SLUG}?preview=1`);
  await page.getByText("Only you can see this page").waitFor({ timeout: 15000 });
  await page.getByRole("heading", { name: "Maria Rossi" }).waitFor();
  await page.getByRole("heading", { name: COURSE }).waitFor();
  if (await page.getByText("Unfinished draft course").count()) throw new Error("a hidden course is on the preview");
  await vpage.goto(`${base}/t/${SLUG}?preview=1`);
  await vpage.getByRole("heading", { name: "This tutor isn't listed" }).waitFor({ timeout: 15000 });
});

await step("directory: the owner approves the tutor", async () => execFileSync("node", ["scripts/seed-demo.mjs", "approve"], { encoding: "utf8" }).trim());

await step("directory: a visitor finds the tutor by subject, even with a typing mistake", async () => {
  if ((await searchFor(SUBJECT.toLowerCase())) !== 1) throw new Error("not found by the subject");
  const row = vpage.getByRole("link", { name: /Maria Rossi/ });
  const text = await row.innerText();
  if (!text.includes(COURSE) || !text.includes("€40.00 a lesson")) throw new Error(text.slice(0, 200));
  if (text.includes("Unfinished draft")) throw new Error("a hidden course is in the search");
  if ((await searchFor("zymurgi")) !== 1) throw new Error("not found with a typing mistake");
  if ((await searchFor("draftology")) !== 0) throw new Error("found by a hidden course");
  if ((await searchFor("qqqzzzxxx")) !== 0) throw new Error("found by nonsense");
});

await step("directory: the filters narrow the search", async () => {
  await vpage.goto(`${base}/find?q=${SUBJECT}&lang=Greek`);
  await vpage.getByRole("heading", { name: "No tutors found" }).waitFor({ timeout: 15000 });
  await vpage.goto(`${base}/find?q=${SUBJECT}&near=1&city=lisb&lang=Portuguese`);
  await vpage.getByRole("link", { name: /Maria Rossi/ }).waitFor({ timeout: 15000 });
  await vpage.goto(`${base}/find?q=${SUBJECT}&near=1&city=Porto`);
  await vpage.getByRole("heading", { name: "No tutors found" }).waitFor({ timeout: 15000 });
});

await step("directory: the tutor's page shows what they published and nothing private", async () => {
  await searchFor(SUBJECT);
  await vpage.getByRole("link", { name: /Maria Rossi/ }).click();
  await vpage.waitForURL(`**/t/${SLUG}`, { timeout: 15000 });
  await vpage.getByRole("heading", { name: "Maria Rossi" }).waitFor({ timeout: 15000 });
  await vpage.getByRole("heading", { name: COURSE }).waitFor();
  const text = await vpage.locator("body").innerText();
  for (const shown of ["Brewing science, from first principles", "Patient with beginners.", "Online · In person in Lisbon", "English, Portuguese", "From €40.00 a lesson", "Yeast, malt and patience."]) {
    if (!text.includes(shown)) throw new Error(`missing: ${shown}`);
  }
  for (const hidden of [process.env.DEV_TEST_EMAIL, "NL00 BANK", "Alex Jansen", "Unfinished draft course", "meet.google.com"]) {
    if (text.includes(hidden)) throw new Error(`the public page shows ${hidden}`);
  }
});

await step("directory: without an account, the database gives out only the two public answers", async () => {
  for (const table of ["tutor_profiles", "tutor_courses", "enquiries", "students", "tutors"]) {
    const response = await visitorSide.request.get(`${database}/rest/v1/${table}?select=*`, { headers: asNobody });
    const rows = response.ok() ? await response.json() : [];
    if (rows.length > 0) throw new Error(`anyone can read ${table}`);
  }
  const write = await visitorSide.request.post(`${database}/rest/v1/rpc/record_enquiry`, {
    headers: { ...asNobody, "content-type": "application/json" },
    data: { p_slug: SLUG, p_course: null, p_name: "x", p_email: "x@example.com", p_phone: null, p_for: "me", p_student: null, p_message: "straight to the database", p_sender: "0123456789abcdef0123" },
  });
  if (write.ok()) throw new Error("anyone can record a request without the site's checks");
  const page1 = await visitorSide.request.post(`${database}/rest/v1/rpc/tutor_page`, { headers: { ...asNobody, "content-type": "application/json" }, data: { p_slug: SLUG } });
  const profile = JSON.stringify(await page1.json());
  if (!profile.includes(COURSE)) throw new Error("the public page function does not answer");
  if (/tutor_id|user_id|approved|example\.com|rate_cents|calendar|Unfinished draft/.test(profile)) throw new Error(`private fields are public: ${profile.slice(0, 200)}`);
});

await step("directory: a visitor sends a request from the tutor's page", async () => {
  await vpage.getByRole("button", { name: `Ask about ${COURSE}` }).click();
  const dialog = vpage.getByRole("dialog", { name: "Write to Maria" });
  await dialog.getByRole("button", { name: "Send to Maria" }).click();
  // The browser asks for the name first; nothing has been sent.
  await dialog.locator("#enq-name").fill("Anna Petrou");
  await dialog.locator("#enq-message").fill("My son wants to learn the basics over the summer. Do you have space on Tuesdays?");
  await dialog.getByRole("button", { name: "Send to Maria" }).click();
  await dialog.locator('[role="alert"]', { hasText: "email address or a phone number" }).waitFor({ timeout: 15000 });
  await dialog.locator("#enq-email").fill("anna.petrou@example.com");
  await dialog.locator("#enq-phone").fill("+357 99 123456");
  await dialog.getByText("My child", { exact: true }).click();
  await dialog.locator("#enq-student").fill("Nikos");
  if ((await dialog.locator("#enq-course").inputValue()) === "") throw new Error("the course asked about is not chosen in the form");
  await vpage.waitForTimeout(2200);
  await dialog.getByRole("button", { name: "Send to Maria" }).click();
  await dialog.getByText("Your message is with Maria.").waitFor({ timeout: 15000 });
});

await step("directory: the request is on Today and in Requests, for this tutor only", async () => {
  await page.goto(`${base}/today`);
  const panel = page.locator("section", { has: page.getByRole("heading", { name: "New requests" }) });
  await panel.getByText("Anna Petrou").waitFor({ timeout: 15000 });
  await panel.getByRole("link", { name: "Answer in Requests" }).click();
  await page.waitForURL("**/requests", { timeout: 15000 });
  const row = page.getByRole("button", { name: /Anna Petrou/ });
  await row.waitFor({ timeout: 15000 });
  const text = await row.innerText();
  if (!text.includes(COURSE) || !text.includes("For Nikos, their child") || !/new/i.test(text)) throw new Error(text.slice(0, 200));
});

await step("directory: the reply is written for WhatsApp and email", async () => {
  await page.getByRole("button", { name: /Anna Petrou/ }).click();
  const dialog = page.getByRole("dialog", { name: "Request from Anna Petrou" });
  await dialog.getByText("Do you have space on Tuesdays?").waitFor();
  const wa = await dialog.getByRole("link", { name: "WhatsApp" }).getAttribute("href");
  const mail = await dialog.getByRole("link", { name: "Email" }).getAttribute("href");
  if (!wa.startsWith("https://wa.me/35799123456?text=")) throw new Error(`bad wa link ${wa}`);
  if (!decodeURIComponent(wa).includes(`Hi Anna,\n\nThank you for your message about ${COURSE}.`)) throw new Error(decodeURIComponent(wa).slice(0, 200));
  if (!mail.startsWith("mailto:anna.petrou%40example.com?subject=")) throw new Error(`bad mailto ${mail}`);
});

await step("directory: Add as student fills in the student and the parent", async () => {
  await page.getByRole("button", { name: "Add as student" }).click();
  const dialog = page.getByRole("dialog", { name: "Add a student" });
  const value = (id) => dialog.locator(id).inputValue();
  if ((await value("#st-name")) !== "Nikos") throw new Error(`student ${await value("#st-name")}`);
  if ((await value("#st-subject")) !== COURSE) throw new Error(`subject ${await value("#st-subject")}`);
  if ((await value("#st-parent")) !== "Anna Petrou") throw new Error(`parent ${await value("#st-parent")}`);
  if ((await value("#st-email")) !== "anna.petrou@example.com") throw new Error(`email ${await value("#st-email")}`);
  if ((await value("#st-phone")) !== "+357 99 123456") throw new Error(`phone ${await value("#st-phone")}`);
  if ((await value("#st-minutes")) !== "90") throw new Error(`minutes ${await value("#st-minutes")}`);
  if (!(await value("#st-notes")).includes("Do you have space on Tuesdays?")) throw new Error("the message is not in the notes");
  await dialog.getByRole("button", { name: "Add student" }).click();
  await toast("Student added");
  // The request leaves the new ones and is stamped as a student among the answered.
  const row = page.locator("section", { has: page.getByRole("heading", { name: "Answered" }) }).getByRole("button", { name: /Anna Petrou/ });
  await row.waitFor({ timeout: 15000 });
  if (!/student/i.test(await row.innerText())) throw new Error((await row.innerText()).slice(0, 200));
  await page.goto(`${base}/students`);
  await page.getByRole("link", { name: /Nikos/ }).waitFor({ timeout: 15000 });
  if (await page.getByRole("link", { name: /new request/ }).count()) throw new Error("an answered request still counts as new");
});

await step("directory: a program's request is dropped, and a real sender is slowed down", async () => {
  const quiet = await (await sendRequest({ message: "Filled in by a program, with the hidden field.", website: "https://spam.example" })).json();
  const hasty = await (await sendRequest({ message: "Sent faster than anyone can write.", took: 50 })).json();
  if (!quiet.ok || !hasty.ok) throw new Error("a program was told it had been caught");
  const foreign = await visitorSide.request.post(`${base}/api/t/${SLUG}/enquiries`, {
    headers: { origin: "https://evil.example", "content-type": "application/json" },
    data: { name: "Anna", email: "a@example.com", forWhom: "me", message: "From another site's form.", took: 9000 },
  });
  if (foreign.status() !== 404) throw new Error(`another site's form got ${foreign.status()}`);
  const second = await (await sendRequest({ message: "A second question, about group lessons." })).json();
  const third = await (await sendRequest({ message: "A third question, about weekends." })).json();
  const fourth = await (await sendRequest({ message: "A fourth question, a minute later." })).json();
  if (!second.ok || !third.ok) throw new Error(`a second or third request was refused: ${JSON.stringify([second, third])}`);
  if (fourth.ok || !/several requests/.test(fourth.error)) throw new Error(`a fourth request in an hour was taken: ${JSON.stringify(fourth)}`);
  await page.goto(`${base}/requests`);
  await page.getByRole("list", { name: "New requests" }).getByRole("button").nth(1).waitFor({ timeout: 15000 });
  const fresh = await page.getByRole("list", { name: "New requests" }).getByRole("button").count();
  if (fresh !== 2) throw new Error(`${fresh} new requests, expected the second and third only`);
  if (await page.getByText("hidden field").count()) throw new Error("a program's request was stored");
});

await step("directory: decline keeps the request, struck through; spam blocks the sender", async () => {
  const list = page.getByRole("list", { name: "New requests" });
  await list.getByRole("button", { name: /about weekends/ }).click();
  let dialog = page.getByRole("dialog", { name: "Request from Anna Petrou" });
  await dialog.getByRole("button", { name: "Decline" }).click();
  await toast("Declined");
  // The request stays open and its reply turns into a kind no.
  await dialog.getByText("Let Anna know").waitFor({ timeout: 15000 });
  const sorry = decodeURIComponent(await dialog.getByRole("link", { name: "Email" }).getAttribute("href"));
  if (!sorry.includes("I can't take on new students at the moment")) throw new Error(sorry.slice(0, 200));
  await dialog.getByRole("button", { name: "Done" }).click();
  await page.getByRole("button", { name: /about weekends[\s\S]*Declined/i }).waitFor({ timeout: 15000 });
  await list.getByRole("button", { name: /group lessons/ }).click();
  dialog = page.getByRole("dialog", { name: "Request from Anna Petrou" });
  await dialog.getByRole("button", { name: "Mark as spam" }).click();
  await toast("Marked as spam");
  // The blocked sender hears "sent", and nothing arrives.
  const blocked = await (await sendRequest({ message: "Writing again after being marked as spam." })).json();
  if (!blocked.ok) throw new Error(`a blocked sender was told so: ${JSON.stringify(blocked)}`);
  await page.reload();
  await page.getByRole("heading", { name: "Answered" }).waitFor({ timeout: 15000 });
  if (await page.getByText("after being marked as spam").count()) throw new Error("a blocked sender's request was stored");
  if (await page.getByRole("list", { name: "New requests" }).count()) throw new Error("something is still waiting");
});

await step("directory: unpublishing takes the page and the search result down at once", async () => {
  await page.goto(`${base}/profile`);
  await page.getByText("Published", { exact: true }).waitFor({ timeout: 15000 });
  await page.getByRole("button", { name: "Unpublish" }).click();
  await toast("Your page is no longer public");
  await page.getByText("Not published", { exact: true }).waitFor({ timeout: 15000 });
  await vpage.goto(`${base}/t/${SLUG}`);
  await vpage.getByRole("heading", { name: "This tutor isn't listed" }).waitFor({ timeout: 15000 });
  if (await searchFor(SUBJECT)) throw new Error("an unpublished tutor is still in the search");
  const gone = await (await sendRequest({ message: "Writing to a page that has been taken down." })).json();
  if (gone.ok) throw new Error("an unpublished tutor still receives requests");
});

await step("directory: the photo can be removed", async () => {
  await page.getByRole("button", { name: "Remove", exact: true }).click();
  await toast("Photo removed");
  await page.getByRole("button", { name: "Add a photo" }).waitFor({ timeout: 15000 });
  if (await page.locator('img[src*="/profile-photos/"]').count()) throw new Error("the photo is still on the profile");
});

await step("directory: the privacy page opens for anyone", async () => {
  await vpage.goto(`${base}/privacy`);
  await vpage.getByRole("heading", { name: "Privacy" }).waitFor({ timeout: 15000 });
  await vpage.getByText("deleted after 90 days").waitFor();
});

// ---- Accounts: every family page is an invite to an account, and each Home gathers every tutor. ----
// The test student (spage) and parent (ppage) signed up from their invites above. A second student
// account (mpage) checks that an invite opens for one account only.
const SECOND_STUDENT_EMAIL = process.env.DEV_TEST_STUDENT2_EMAIL ?? "demo.student2@example.com";
const memberSide = await browser.newContext(phone);
const mpage = await memberSide.newPage();
mpage.on("pageerror", (e) => pageErrors.push(`member: ${String(e).slice(0, 200)}`));
/** A session for that account, signed in straight with Supabase, as anyone could from outside the app. */
const memberTokens = new Map();
const memberToken = async (email) => {
  if (memberTokens.has(email)) return memberTokens.get(email);
  const response = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ email, password: process.env.DEV_TEST_PASSWORD }),
  });
  const session = await response.json();
  if (!session.access_token) throw new Error(`could not sign in as ${email} (${response.status})`);
  memberTokens.set(email, session.access_token);
  return session.access_token;
};
/** What that account's own session gets from the database, straight from its API. */
const asMember = async (email, path, init = {}) => {
  const response = await fetch(`${database}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      Authorization: `Bearer ${await memberToken(email)}`,
      "Content-Type": "application/json",
      ...init.headers,
    },
  });
  return { status: response.status, body: await response.text() };
};
const offTutorPages = async (p, email) => {
  for (const path of ["/today", "/students", "/payments", "/whiteboard", "/welcome"]) {
    await p.goto(`${base}${path}`);
    await p.waitForURL("**/home", { timeout: 15000 });
  }
  // The database gives a member nothing of any tutor's, and won't make them a tutor.
  for (const table of ["tutors", "students", "lessons", "transactions", "materials", "parents", "groups", "group_members", "enquiries"]) {
    // Nothing comes back: no rows, or (where not even the columns are granted) a refusal.
    const read = await asMember(email, `${table}?select=*&limit=5`);
    const empty = (read.status === 200 && read.body === "[]") || read.status === 401 || read.status === 403;
    if (!empty) throw new Error(`${table}: ${read.status} ${read.body.slice(0, 80)}`);
  }
  const mine = JSON.parse((await asMember(email, "accounts?select=kind")).body);
  const self = JSON.parse(Buffer.from((await memberToken(email)).split(".")[1], "base64url").toString()).sub;
  const becomeTutor = await asMember(email, "tutors", {
    method: "POST",
    body: JSON.stringify({ user_id: "00000000-0000-0000-0000-000000000000", name: "x", email: "x@example.com", calendar_token: "x".repeat(32) }),
  });
  const ownRow = await asMember(email, "tutors", {
    method: "POST",
    body: JSON.stringify({ user_id: self, name: "x", email: "x@example.com", calendar_token: "y".repeat(32) }),
  });
  const relabel = await asMember(email, "accounts?kind=neq.tutor", { method: "PATCH", body: JSON.stringify({ kind: "tutor" }) });
  // Links are added only through the Worker, which checks the invite.
  const forged = await asMember(email, "student_links", {
    method: "POST",
    body: JSON.stringify({ account_id: self, student_id: "00000000-0000-0000-0000-000000000000", token: "x".repeat(32) }),
  });
  if (becomeTutor.status < 400 || ownRow.status < 400) throw new Error(`a member made a tutor row (${becomeTutor.status}, ${ownRow.status})`);
  if (relabel.status < 400) throw new Error(`a member changed their own kind (${relabel.status})`);
  if (forged.status < 400) throw new Error(`a member wrote a link themselves (${forged.status})`);
  return mine.map((a) => a.kind).join(",");
};
/** Signs up with the plain form, or signs in if that account is already there. Lands on Home. */
const memberSignIn = async (p, kind, name, emailAddress) => {
  await p.goto(`${base}/auth/sign-up`);
  await p.getByRole("radio", { name: kind === "parent" ? /I'm a parent/ : /I'm a student/ }).check();
  await p.fill("#name", name);
  await p.fill("#email", emailAddress);
  await p.fill("#password", process.env.DEV_TEST_PASSWORD);
  await p.click('button[type="submit"]');
  // The form's own message, not any role="alert" (the page always has an empty one, for
  // announcing page changes, and waiting for that would leave before the sign-up is done).
  const outcome = await Promise.race([
    p.waitForURL("**/home", { timeout: 20000 }).then(() => "new"),
    p.getByText("An account with that email already exists").waitFor({ timeout: 20000 }).then(() => "exists"),
    p.getByRole("heading", { name: "Check your email" }).waitFor({ timeout: 20000 }).then(() => "confirm"),
  ]);
  if (outcome === "confirm") throw new Error("the project asks new users to confirm their email");
  if (outcome === "exists") {
    await p.goto(`${base}/auth/sign-in`);
    await p.fill("#email", emailAddress);
    await p.fill("#password", process.env.DEV_TEST_PASSWORD);
    await p.click('button[type="submit"]');
    await p.waitForURL("**/home", { timeout: 20000 });
  }
  await p.getByRole("heading", { name: `Hello, ${name.split(" ")[0]}` }).waitFor({ timeout: 15000 });
  return outcome === "new" ? "signed up" : "signed in";
};
// Alex and Emma's parent page on the parent's home (the same account also holds Mila's, from the groups steps).
const tutorRow = () =>
  ppage.getByRole("region", { name: "To pay" }).getByRole("listitem", { name: "Maria Rossi" }).filter({ hasText: "Alex and Emma" });
// Alex's own page on the student's home (the same account also holds Mila's and Tomás's).
const studentShelf = () =>
  spage
    .getByRole("region", { name: /with Maria Rossi$/ })
    .filter({ has: spage.getByRole("link", { name: "Worksheet 4 - discriminant.pdf", exact: true }) });
const PIXEL = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
/** The tutor replaces a student's or the parent's link, and returns the new one. */
const replaceLink = async (which) => {
  const index = which === "student" ? 0 : 1;
  const old = which === "student" ? studentPageUrl : parentPageUrl;
  await page.goto(studentUrl);
  await page.getByRole("button", { name: "More for Alex Jansen", exact: true }).click();
  await page.getByRole("menuitem", { name: `New link for the ${which}` }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Make a new link" }).click();
  await toast("New link ready");
  const part = which === "student" ? "/s/" : "/p/";
  await page.waitForFunction(([p, o]) => [...document.querySelectorAll("a")].some((a) => a.href.includes(p) && !a.href.endsWith(o)), [part, old.split(part)[1]]);
  const fresh = await page.getByRole("region", { name: "Pages to share" }).getByRole("link", { name: "Preview" }).nth(index).getAttribute("href");
  if (fresh === old) throw new Error(`the ${which}'s link did not change`);
  return fresh;
};

await step("accounts: sign-up asks whether you are a tutor, a parent or a student", async () => {
  await mpage.goto(`${base}/auth/sign-up`);
  for (const label of [/I'm a tutor/, /I'm a parent/, /I'm a student/]) await mpage.getByRole("radio", { name: label }).waitFor();
  if (!(await mpage.getByRole("radio", { name: /I'm a tutor/ }).isChecked())) throw new Error("tutor is not the first choice");
  await mpage.goto(`${base}/auth/sign-up?as=parent`);
  if (!(await mpage.getByRole("radio", { name: /I'm a parent/ }).isChecked())) throw new Error("?as=parent did not choose parent");
});

await step("accounts: a parent is kept off tutor pages and gets nothing of any tutor's from the database", async () =>
  `account kind ${await offTutorPages(ppage, PARENT_EMAIL)}`,
);

await step("accounts: a parent's Home shows what is owed, the calendar and the children", async () => {
  await openPage(ppage, parentPageUrl);
  // What the parent page itself says is due, to compare with Home.
  const balance = ppage.locator("section.card", { has: ppage.getByRole("heading", { name: /^(To pay|Balance)$/ }) }).first();
  const due = (await balance.innerText()).match(/€[\d,.]+/)?.[0] ?? "nothing";
  await ppage.getByRole("link", { name: "All your tutors" }).click();
  await ppage.waitForURL("**/home", { timeout: 15000 });
  const row = tutorRow();
  await row.waitFor({ timeout: 15000 });
  const owed = await row.innerText();
  if (due !== "nothing" && !owed.includes(due)) throw new Error(`Home says ${owed.replace(/\s+/g, " ")}, the page says ${due}`);
  for (const name of ["Alex Jansen", "Emma Jansen"]) await ppage.getByRole("region", { name }).getByText("with Maria Rossi").first().waitFor();
  await ppage.getByRole("region", { name: "Calendar" }).waitFor();
  return `${due} due, on both`;
});

await step("accounts: an invite opens for one account only", async () => {
  const how = await memberSignIn(mpage, "student", "Nikos Petrou", SECOND_STUDENT_EMAIL);
  // Alex's invite is on Alex's account: another student's account can't take it.
  await mpage.goto(studentPageUrl);
  await mpage.getByRole("heading", { name: "This invite can't be opened" }).waitFor({ timeout: 15000 });
  await mpage.getByText("already on another account").waitFor();
  if (/Worksheet|Homework/.test(await mpage.locator("body").innerText())) throw new Error("another account sees the student's page");
  const api = await memberSide.request.get(`${base}/api/s/${studentPageUrl.split("/s/")[1]}`, {
    headers: { Authorization: `Bearer ${await memberToken(SECOND_STUDENT_EMAIL)}` },
  });
  if (api.status() !== 403) throw new Error(`another account's session answered ${api.status()}`);
  // A parent's invite is for a parent's account.
  await mpage.goto(parentPageUrl);
  await mpage.getByRole("heading", { name: "This invite is for a parent account" }).waitFor({ timeout: 15000 });
  return how;
});

await step("accounts: when the tutor replaces the parent's link, the page lapses until the new one is opened", async () => {
  const fresh = await replaceLink("parent");
  await ppage.goto(`${base}/home`);
  await ppage.getByText("sent you a new link since you added their page").waitFor({ timeout: 15000 });
  if ((await tutorRow().count()) > 0) throw new Error("the replaced link still shows the tutor's page");
  // The old link opens nothing now.
  await ppage.goto(parentPageUrl);
  await ppage.getByRole("heading", { name: "This page isn't here" }).waitFor({ timeout: 15000 });
  // The new one goes straight onto the account.
  await ppage.goto(fresh);
  await ppage.waitForURL("**/home", { timeout: 20000 });
  await tutorRow().waitFor({ timeout: 15000 });
  if ((await ppage.getByText("sent you a new link").count()) > 0) throw new Error("still lapsed after opening the new link");
  parentPageUrl = fresh;
});

await step("accounts: a parent can take a tutor's page off their account, and the invite puts it back", async () => {
  await tutorRow().getByRole("button", { name: "More for Maria Rossi" }).click();
  await ppage.getByRole("menuitem", { name: "Remove from my account" }).click();
  await ppage.getByRole("dialog").getByRole("button", { name: "Remove" }).click();
  await ppage.locator("[data-sonner-toast]", { hasText: "Maria Rossi is off your account" }).waitFor({ timeout: 15000 });
  await tutorRow().waitFor({ state: "detached", timeout: 15000 });
  await ppage.goto(parentPageUrl);
  await ppage.waitForURL("**/home", { timeout: 20000 });
  await tutorRow().waitFor({ timeout: 15000 });
});

await step("accounts: a student is kept off tutor pages too", async () => `account kind ${await offTutorPages(spage, STUDENT_EMAIL)}`);

await step("accounts: a student's Home shows the calendar, the homework and the materials, never money", async () => {
  await spage.goto(`${base}/home`);
  const shelf = studentShelf();
  await shelf.waitFor({ timeout: 15000 });
  // Files open through the page's own link, as they do on the page.
  const href = await shelf.getByRole("link", { name: "Worksheet 4 - discriminant.pdf", exact: true }).first().getAttribute("href");
  if (!href.startsWith(`/s/${studentPageUrl.split("/s/")[1]}/files/`)) throw new Error(`file link ${href}`);
  const calendar = spage.getByRole("region", { name: "Calendar" });
  await calendar.waitFor();
  const booked = await calendar.getByText("with Maria Rossi").count();
  const homework = await spage.getByRole("region", { name: "Homework" }).getByText("From Maria").count();
  const text = await spage.locator("body").innerText();
  if (/€|How to pay|outstanding|\bDue\b|\bPaid\b/i.test(text)) throw new Error("money is visible on the student's home");
  if (text.includes("Needs more practice with negative coefficients")) throw new Error("private notes leaked to the student's home");
  return `${booked} lessons in the calendar, ${homework ? "homework" : "no homework"}, materials`;
});

await step("accounts: a student sends work from Home, and it reaches the tutor", async () => {
  const shelf = studentShelf();
  await shelf.locator('input[type="file"]').setInputFiles({ name: "sent-from-home.png", mimeType: "image/png", buffer: PIXEL });
  await spage.locator("[data-sonner-toast]", { hasText: "Sent to Maria" }).first().waitFor({ timeout: 20000 });
  await studentShelf().getByRole("link", { name: "sent-from-home.png", exact: true }).first().waitFor({ timeout: 15000 });
  await page.goto(`${studentUrl}&tab=materials`);
  await page.getByRole("link", { name: "sent-from-home.png", exact: true }).first().waitFor({ timeout: 15000 });
});

await step("accounts: when the tutor replaces the student's link, the page lapses until the new one is opened", async () => {
  const fresh = await replaceLink("student");
  await spage.goto(`${base}/home`);
  await spage.getByText("sent you a new link since you added their page").waitFor({ timeout: 15000 });
  if ((await studentShelf().count()) > 0) throw new Error("the replaced link still shows the tutor's page");
  await spage.goto(fresh);
  await spage.waitForURL("**/home", { timeout: 20000 });
  await studentShelf().waitFor({ timeout: 15000 });
  if ((await spage.getByText("sent you a new link").count()) > 0) throw new Error("still lapsed after opening the new link");
  studentPageUrl = fresh;
});

await step("accounts: a student can take a tutor's page off their account, and the invite puts it back", async () => {
  await studentShelf().getByRole("button", { name: "More for Maria Rossi" }).click();
  await spage.getByRole("menuitem", { name: "Remove from my account" }).click();
  await spage.getByRole("dialog").getByRole("button", { name: "Remove" }).click();
  await spage.locator("[data-sonner-toast]", { hasText: "Maria Rossi is off your account" }).first().waitFor({ timeout: 15000 });
  await studentShelf().waitFor({ state: "detached", timeout: 15000 });
  await spage.goto(studentPageUrl);
  await spage.waitForURL("**/home", { timeout: 20000 });
  await studentShelf().waitFor({ timeout: 15000 });
});

// ---- Finding a tutor while signed in: a request carries the account, and Add as student links it. ----
const requestsSent = (p) => p.getByRole("region", { name: "Requests you sent" });
/** The tutor opens a new request from `name`, sees which account sent it, and adds it as a student. */
const addFromAccount = async (name, kind) => {
  await page.goto(`${base}/requests`);
  await page.getByRole("list", { name: "New requests" }).getByRole("button", { name: new RegExp(name) }).click();
  const dialog = page.getByRole("dialog", { name: `Request from ${name}` });
  await dialog.getByText(`Sent from a ${kind}'s account`).waitFor({ timeout: 15000 });
  await dialog.getByRole("button", { name: "Add as student" }).click();
  const form = page.getByRole("dialog", { name: "Add a student" });
  await form.getByRole("button", { name: "Add student" }).click();
  await page.locator("[data-sonner-toast]", { hasText: "Their page is on their TutorApp home now" }).waitFor({ timeout: 15000 });
};

await step("find: the tutor clears the old requests, which also unblocks that sender, and publishes again", async () => {
  await page.goto(`${base}/requests`);
  for (const which of [/about weekends/, /group lessons/]) {
    await page.getByRole("button", { name: which }).click();
    const dialog = page.getByRole("dialog", { name: "Request from Anna Petrou" });
    await dialog.getByRole("button", { name: "Delete request" }).click();
    // The dialog closes once the request is gone. (While it is open, the list behind it is hidden,
    // so "the row is gone" would hold whether or not it was deleted.)
    await dialog.waitFor({ state: "hidden", timeout: 15000 });
  }
  // Read again from the database: both are gone, and the one that became a student stays.
  await page.reload();
  await page.getByRole("heading", { name: "Answered" }).waitFor({ timeout: 15000 });
  await page.getByRole("button", { name: /Tuesdays/ }).waitFor();
  if (await page.getByRole("button", { name: /about weekends|group lessons/ }).count()) throw new Error("an old request was not deleted");
  await page.goto(`${base}/profile`);
  await page.getByRole("button", { name: "Publish" }).click();
  await toast("Published. Students can find you now.");
});

await step("find: a signed-in student writes to a tutor with nothing to fill in, in one tap", async () => {
  await spage.goto(`${base}/t/${SLUG}`);
  await spage.getByRole("button", { name: `Ask about ${COURSE}` }).click();
  const dialog = spage.getByRole("dialog", { name: "Write to Maria" });
  await dialog.getByText("From your student account").waitFor({ timeout: 15000 });
  if (await dialog.locator("#enq-name").count()) throw new Error("a signed-in student was asked for their name");
  const message = await dialog.locator("#enq-message").inputValue();
  if (!message.includes(COURSE)) throw new Error(`the message does not start written: ${message}`);
  await dialog.getByRole("button", { name: "Send to Maria" }).click();
  await dialog.getByText("Your message is with Maria.").waitFor({ timeout: 15000 });
  await dialog.getByRole("link", { name: "Open your home page" }).click();
  await spage.waitForURL("**/home", { timeout: 15000 });
  await requestsSent(spage).getByRole("listitem", { name: "Request to Maria Rossi" }).getByText("Waiting").waitFor({ timeout: 15000 });
});

await step("find: the tutor sees it came from a student's account, and Add as student puts the page on that home", async () => {
  await addFromAccount("Alex Jansen", "student");
  await spage.reload();
  await spage.getByRole("region", { name: `${COURSE} with Maria Rossi` }).waitFor({ timeout: 15000 });
  await requestsSent(spage).getByText("Added").waitFor();
  // The same never-money rule as any student page.
  const text = await spage.locator("body").innerText();
  if (/€|How to pay|outstanding|\bDue\b/i.test(text)) throw new Error("money is visible on the student's home");
});

await step("find: a signed-in parent writes for their child, and Add as student puts the parent page on their home", async () => {
  await ppage.goto(`${base}/t/${SLUG}`);
  await ppage.getByRole("button", { name: "Send a request" }).click();
  const dialog = ppage.getByRole("dialog", { name: "Write to Maria" });
  await dialog.getByText("From your parent account").waitFor({ timeout: 15000 });
  await dialog.locator("#enq-student").fill("Sam");
  await dialog.getByRole("button", { name: "Send to Maria" }).click();
  await dialog.getByText("Your message is with Maria.").waitFor({ timeout: 15000 });
  await ppage.goto(`${base}/home`);
  await requestsSent(ppage).getByText("for Sam").waitFor({ timeout: 15000 });

  await addFromAccount("Sofie Jansen", "parent");
  await ppage.reload();
  await ppage.getByRole("region", { name: "Sam" }).getByText("with Maria Rossi").first().waitFor({ timeout: 15000 });
  await requestsSent(ppage).getByText("Added").waitFor();
});

await step("find: the tutor unpublishes again", async () => {
  await page.goto(`${base}/profile`);
  await page.getByRole("button", { name: "Unpublish" }).click();
  await toast("Your page is no longer public");
});

// ---- Family: the student invites their parent, who then sees the child's lessons from every tutor. ----
const yourParents = () => spage.getByRole("region", { name: "Your parents" });
let familyUrl = "";

await step("family: until a child links them, a parent's Home explains how", async () => {
  await ppage.goto(`${base}/home`);
  const how = ppage.getByRole("region", { name: "See every lesson, from every tutor" });
  await how.waitFor({ timeout: 15000 });
  await how.getByText(PARENT_EMAIL, { exact: false }).waitFor();
  if (await ppage.getByText(/Shared by Alex/).count()) throw new Error("a child's lessons show before they linked the parent");
});

await step("family: a student invites their parent by email, sent from their own email", async () => {
  await spage.goto(`${base}/home`);
  const section = yourParents();
  await section.waitFor({ timeout: 15000 });
  // Left over from a run that stopped halfway: start clean.
  const left = section.getByRole("listitem", { name: new RegExp(`Sofie|${PARENT_EMAIL.replace(".", "\\.")}`) });
  if (await left.count()) {
    await left.getByRole("button", { name: /Remove|Cancel/ }).click();
    await spage.getByRole("dialog").getByRole("button", { name: /Remove|Cancel invite/ }).click();
    await left.waitFor({ state: "detached", timeout: 15000 });
  }
  await section.locator("#parent-email").fill(PARENT_EMAIL);
  await section.getByRole("button", { name: "Invite a parent" }).click();
  await section.getByText(`Now send it to ${PARENT_EMAIL}`).waitFor({ timeout: 15000 });
  const mail = decodeURIComponent(await section.getByRole("link", { name: "Email" }).getAttribute("href"));
  if (!mail.startsWith(`mailto:${PARENT_EMAIL}`)) throw new Error(`the email goes to ${mail.slice(0, 60)}`);
  familyUrl = mail.match(/https?:\/\/[^\s]+\/family\/[A-Za-z0-9_-]{20,}/)?.[0] ?? "";
  if (!familyUrl) throw new Error("no invite link in the message");
  if (/€|cents/.test(mail)) throw new Error("the invite mentions money");
  await spage.reload();
  await yourParents().getByText("Invited").waitFor({ timeout: 15000 });
});

await step("family: only a parent's account with that address can accept, and it says who invited them", async () => {
  // Another student's account: the wrong kind.
  await mpage.goto(familyUrl);
  await mpage.getByRole("heading", { name: "This invite is for a parent account" }).waitFor({ timeout: 15000 });
  if (await mpage.getByText("Alex").count()) throw new Error("the wrong account learned who sent the invite");
  // The parent: who sent it, and a deliberate Accept.
  await ppage.goto(familyUrl);
  await ppage.getByRole("heading", { name: "Alex Jansen invited you" }).waitFor({ timeout: 15000 });
  await ppage.getByRole("button", { name: "Accept" }).click();
  await ppage.waitForURL("**/home", { timeout: 20000 });
  await ppage.getByRole("region", { name: "Your children" }).getByText("Alex Jansen").waitFor({ timeout: 15000 });
});

await step("family: the parent's Home adds the child's tutors, with what each lesson costs", async () => {
  // Tomás's page is on the student's account and on none of the parent's: it comes through Alex.
  const shared = ppage.getByRole("region", { name: "To pay" }).getByRole("listitem").filter({ hasText: /Shared by Alex/ });
  await shared.first().waitFor({ timeout: 15000 });
  if (await shared.first().getByRole("button", { name: /More for/ }).count()) throw new Error("a child's shared records can be removed like a page");
  const calendar = ppage.getByRole("region", { name: "Calendar" });
  await calendar.waitFor();
  const priced = await calendar.getByText(/€\d/).count();
  if (priced === 0) throw new Error("the calendar shows no costs");
  await spage.reload();
  await yourParents().getByText("Linked").waitFor({ timeout: 15000 });
  if (/€|Paid|Due/i.test(await yourParents().innerText())) throw new Error("money shows on the student's side");
  return `${await shared.count()} shared tutor rows, ${priced} prices in the calendar`;
});

await step("family: the student removes the parent, and the parent sees none of it", async () => {
  const row = yourParents().getByRole("listitem", { name: /Sofie/ });
  await row.getByRole("button", { name: "Remove" }).click();
  await spage.getByRole("dialog").getByRole("button", { name: "Remove" }).click();
  await spage.locator("[data-sonner-toast]", { hasText: "They no longer see your lessons" }).first().waitFor({ timeout: 15000 });
  await ppage.goto(`${base}/home`);
  await ppage.getByRole("region", { name: "See every lesson, from every tutor" }).waitFor({ timeout: 15000 });
  if (await ppage.getByText(/Shared by Alex/).count()) throw new Error("the parent still sees the child's lessons");
  // The invite no longer works either.
  await ppage.goto(familyUrl);
  await ppage.getByRole("heading", { name: "This page isn't here" }).waitFor({ timeout: 15000 });
});

await step("accounts: a tutor going to Home is sent to Today", async () => {
  await page.goto(`${base}/home`);
  await page.waitForURL("**/today", { timeout: 15000 });
});

await step("sign out", async () => {
  await page.goto(`${base}/settings`);
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL("**/auth/sign-in", { timeout: 15000 });
  await page.goto(`${base}/today`);
  await page.waitForURL("**/auth/sign-in**", { timeout: 15000 });
});

await browser.close();
// The database is shared with the live site: whatever happened above, the sample tutor must not
// stay in the public search.
try {
  execFileSync("node", ["scripts/seed-demo.mjs", "unlist"], { encoding: "utf8" });
} catch (error) {
  console.log(`\nCOULD NOT UNLIST THE SAMPLE TUTOR: run "node scripts/seed-demo.mjs unlist". ${String(error.message ?? error).split("\n")[0]}`);
}
const failed = results.filter((r) => !r.pass);
if (pageErrors.length) console.log("\nBROWSER ERRORS:\n" + [...new Set(pageErrors)].join("\n"));
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
