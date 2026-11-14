// Dev tool: signs in with the throwaway account from .env.local and saves screenshots.
//   node scripts/shots.mjs <outDir> <width>x<height> <name=path> [<name=path> ...]
// Add "@full" to a name for a full-page capture, e.g. today@full=/today
import { chromium } from "playwright-core";
import { config } from "dotenv";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

config({ path: ".env.local", quiet: true });
const [outDir, size, ...targets] = process.argv.slice(2);
const [width, height] = size.split("x").map(Number);
const base = process.env.SHOTS_BASE_URL ?? "http://localhost:3000";
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({ channel: "chrome", headless: true });
const context = await browser.newContext({
  viewport: { width, height },
  deviceScaleFactor: Number(process.env.SHOTS_SCALE ?? 1),
  isMobile: width < 500,
  hasTouch: width < 500,
  timezoneId: "Europe/Lisbon",
  reducedMotion: "reduce",
});
const page = await context.newPage();
const errors = [];
page.on("console", (m) => m.type() === "error" && errors.push(`${page.url()} :: ${m.text().slice(0, 300)}`));
page.on("pageerror", (e) => errors.push(`${page.url()} :: PAGEERROR ${String(e).slice(0, 300)}`));

if (!process.env.SHOTS_ANON) {
  await page.goto(`${base}/auth/sign-in`);
  await page.fill("#email", process.env.DEV_TEST_EMAIL);
  await page.fill("#password", process.env.DEV_TEST_PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForURL("**/today", { timeout: 20000 });
}

for (const target of targets) {
  // Split on the first "=" only, so a path can carry a query string (?tab=payments).
  const rawName = target.slice(0, target.indexOf("="));
  const path = target.slice(target.indexOf("=") + 1);
  const full = rawName.endsWith("@full");
  const name = rawName.replace("@full", "");
  await page.goto(`${base}${path}`, { waitUntil: "networkidle" });
  await page.waitForTimeout(600);
  await page.screenshot({ path: join(outDir, `${name}.png`), fullPage: full });
  console.log(`saved ${name}.png  (${page.url()})`);
}
if (errors.length) console.log("CONSOLE ERRORS:\n" + [...new Set(errors)].join("\n"));
await browser.close();
