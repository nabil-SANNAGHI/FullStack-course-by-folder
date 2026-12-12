// file: examples/3.10/perf-app/beacon.mjs
// Section 3.10.3: one visit that clicks once and then hides the page, so the beacon
// variant posts to /api/vitals; the server log shows what arrived.
// The page is made to look hidden as in reporter.mjs (see the note there).
// Usage: node beacon.mjs <url>
import { createRequire } from "node:module";

const url = process.argv[2];
const dir = process.env.PLAYWRIGHT_DIR ?? "playwright";
const { chromium } = createRequire(import.meta.url)(dir);
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "/usr/bin/google-chrome",
});
const context = await browser.newContext({ viewport: { width: 412, height: 823 } });
const page = await context.newPage();
await page.goto(url, { waitUntil: "load" });
await page.waitForTimeout(1500);
await page.getByRole("button", { name: "Refresh prices" }).click();
await page.waitForTimeout(800);
await page.evaluate(() => {
  Object.defineProperty(document, "visibilityState", { value: "hidden" });
  document.dispatchEvent(new Event("visibilitychange"));
});
await page.waitForTimeout(1000);
await browser.close();
