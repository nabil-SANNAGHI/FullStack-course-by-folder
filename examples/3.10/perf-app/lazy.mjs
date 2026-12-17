// file: examples/3.10/perf-app/lazy.mjs
// Section 3.10.9: the scripts of one page load in headless Chrome, and whether one
// chunk (found by a needle string) was requested before and after a click on the
// button named "Show words". Usage: node lazy.mjs <url> <chunk file name>
// Needs PLAYWRIGHT_DIR and CHROME_PATH, as the other drivers do.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const [url, chunk] = process.argv.slice(2);
const dir = process.env.PLAYWRIGHT_DIR ?? "playwright";
const { chromium } = createRequire(import.meta.url)(dir);
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "/usr/bin/google-chrome",
});
const page = await (await browser.newContext()).newPage();
const scripts = new Set();
page.on("response", (r) => {
  if (r.request().resourceType() === "script") scripts.add(new URL(r.url()).pathname);
});
await page.goto(url, { waitUntil: "networkidle" });
await page.waitForTimeout(1000);
const bytes = (set) => [...set].reduce(
  (sum, p) => sum + readFileSync(`.next/${p.slice(7)}`).length, 0);
const has = () => [...scripts].some((p) => p.endsWith(chunk));
console.log(`scripts before click: ${scripts.size}, ${bytes(scripts)} bytes`);
console.log(`chunk requested before click: ${has()}`);
await page.click("text=Show words");
await page.waitForSelector("#heavy");
await page.waitForFunction(() => document.querySelector("#heavy")?.textContent
  ?.includes("words,"), null, { timeout: 5000 }).catch(() => {});
console.log(`chunk requested after click: ${has()}`);
console.log(`heavy text: ${await page.textContent("#heavy")}`);
await browser.close();
