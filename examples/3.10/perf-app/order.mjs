// file: examples/3.10/perf-app/order.mjs
// Section 3.10.8: when each next/script strategy runs. Reads window.__order (each
// script pushes [name, performance.now(), document.readyState]), the script elements
// and preload links in the shipped HTML head, and loadEventEnd. Usage:
// node order.mjs <url> <runs>. Needs PLAYWRIGHT_DIR and CHROME_PATH.
import { createRequire } from "node:module";

const [url, runsArg] = process.argv.slice(2);
const dir = process.env.PLAYWRIGHT_DIR ?? "playwright";
const { chromium } = createRequire(import.meta.url)(dir);
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "/usr/bin/google-chrome",
});
for (let i = 1; i <= Number(runsArg); i += 1) {
  const context = await browser.newContext({ viewport: { width: 412, height: 823 } });
  const page = await context.newPage();
  await page.goto(url, { waitUntil: "load" });
  await page.waitForTimeout(3000);
  const r = await page.evaluate(() => ({
    order: window.__order ?? [],
    load: performance.getEntriesByType("navigation")[0].loadEventEnd,
  }));
  const text = r.order
    .map(([n, t, s]) => `  ${n} at ${Math.round(t)} ms, readyState ${s}`)
    .join("\n");
  console.log(`run ${i} (loadEventEnd ${Math.round(r.load)} ms)\n${text}`);
  await context.close();
}
await browser.close();
