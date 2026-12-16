// file: examples/3.10/perf-app/clicks.mjs
// Section 3.10.11: requests to /api/products and renders of LiveCatalog after N clicks
// on "Refresh prices" made in one tick, on a fresh page for each N.
// Usage: node clicks.mjs <catalog url> <n> [<n> ...]
// Renders are read from window.__renders, which only the probe's instrumented build
// sets (otherwise they print as "n/a"). Needs PLAYWRIGHT_DIR and CHROME_PATH.
import { createRequire } from "node:module";

const [url, ...counts] = process.argv.slice(2);
const dir = process.env.PLAYWRIGHT_DIR ?? "playwright";
const { chromium } = createRequire(import.meta.url)(dir);
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "/usr/bin/google-chrome",
});
for (const n of counts.map(Number)) {
  const page = await (await browser.newContext()).newPage();
  const seen = [];
  page.on("request", (r) => {
    if (new URL(r.url()).pathname === "/api/products") seen.push(r.resourceType());
  });
  await page.goto(url, { waitUntil: "networkidle" });
  const onLoad = await page.evaluate(() => window.__renders ?? "n/a");
  await page.evaluate((times) => {
    const button = [...document.querySelectorAll("button")]
      .find((b) => b.textContent === "Refresh prices");
    for (let i = 0; i < times; i += 1) button.click();
  }, n);
  await page.waitForFunction(
    () => document.querySelector("[role=status]")?.textContent?.startsWith("Updated"),
    null, { timeout: 5000 });
  await page.waitForTimeout(500);
  const after = await page.evaluate(() => window.__renders ?? "n/a");
  const types = [...new Set(seen)].join("+") || "none";
  console.log(`${n} clicks: ${seen.length} requests (${types}), ` +
    `renders ${onLoad} on load, ${after} after`);
  await page.context().close();
}
await browser.close();
