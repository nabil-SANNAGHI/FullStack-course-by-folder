// file: examples/3.10/perf-app/reqs.mjs
// Section 3.10.5: the requests of one page load in headless Chrome, counted by type.
// Usage: node reqs.mjs <url> [chunk file name to look for]
// Needs PLAYWRIGHT_DIR and CHROME_PATH as the other drivers do.
import { createRequire } from "node:module";

const [url, needle] = process.argv.slice(2);
const dir = process.env.PLAYWRIGHT_DIR ?? "playwright";
const { chromium } = createRequire(import.meta.url)(dir);
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "/usr/bin/google-chrome",
});
const page = await (await browser.newContext({
  viewport: { width: 412, height: 823 },
})).newPage();
const seen = [];
page.on("request", (r) => seen.push({ type: r.resourceType(), url: r.url() }));
await page.goto(url, { waitUntil: "networkidle" });
await page.waitForTimeout(1500);
await browser.close();
const counts = {};
for (const r of seen) {
  const kind = r.url.includes("_rsc=") ? "fetch ?_rsc=" : r.type;
  counts[kind] = (counts[kind] ?? 0) + 1;
}
console.log(Object.entries(counts).map(([k, v]) => `${k} ${v}`).join(", "));
const rsc = {};
for (const r of seen.filter((x) => x.url.includes("_rsc="))) {
  const path = new URL(r.url).pathname;
  rsc[path] = (rsc[path] ?? 0) + 1;
}
const list = Object.entries(rsc).sort(([a], [b]) => a.localeCompare(b));
if (list.length > 0) console.log(`_rsc: ${list.map(([p, n]) => `${p} x${n}`).join(", ")}`);
if (needle) {
  const hit = seen.some((r) => r.url.includes(needle));
  console.log(`requested ${needle}: ${hit ? "yes" : "no"}`);
}
