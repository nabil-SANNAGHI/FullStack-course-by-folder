// file: examples/3.10/perf-app/reporter.mjs
// Section 3.10.3: when does the reporter print each metric? One page load per run in
// headless Chrome. Phases: "load" (1.5 s after the load event), "click" (after one
// click on "Refresh prices"), "hidden" (after the page is made to look hidden).
// Headless Chrome here never hid the page for bringToFront or a second tab, and a page
// that navigates away hides (real) but its console messages never reach Playwright.
// So this script sets document.visibilityState to "hidden" and fires
// "visibilitychange" itself: the signal web-vitals listens for, but untrusted, so
// onLCP ignores it. The browser did not hide anything. hide.mjs does it for real.
// Usage: node reporter.mjs <url> <runs> <click|noclick>
// Needs PLAYWRIGHT_DIR and CHROME_PATH, as vitals.mjs does.
import { createRequire } from "node:module";

const [url, runsArg, mode] = process.argv.slice(2);
const runs = Number(runsArg);
const dir = process.env.PLAYWRIGHT_DIR ?? "playwright";
const { chromium } = createRequire(import.meta.url)(dir);
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "/usr/bin/google-chrome",
});

const phaseOf = { load: [], click: [], hidden: [] };
for (let i = 1; i <= runs; i += 1) {
  const context = await browser.newContext({ viewport: { width: 412, height: 823 } });
  const page = await context.newPage();
  const lines = [];
  page.on("console", (m) => {
    if (m.type() === "info" && m.text().startsWith("{")) lines.push(JSON.parse(m.text()));
  });
  const seen = { load: [], click: [], hidden: [] };
  const take = (phase) => {
    seen[phase] = lines.splice(0);
  };
  await page.goto(url, { waitUntil: "load" });
  await page.waitForTimeout(1500);
  take("load");
  if (mode === "click") {
    await page.getByRole("button", { name: "Refresh prices" }).click();
    await page.waitForTimeout(800);
    take("click");
  }
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { value: "hidden" });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await page.waitForTimeout(800);
  take("hidden");
  if (i === 1) {
    for (const p of ["load", "click", "hidden"]) {
      for (const l of seen[p]) console.log(`run 1 ${p}: ${JSON.stringify(l)}`);
    }
  }
  for (const p of ["load", "click", "hidden"]) {
    for (const l of seen[p]) phaseOf[p].push(l.name);
  }
  await context.close();
}
await browser.close();
for (const p of ["load", "click", "hidden"]) {
  const tally = {};
  for (const n of phaseOf[p]) tally[n] = (tally[n] ?? 0) + 1;
  const text = Object.entries(tally).map(([n, c]) => `${n} ${c}`).join(", ") || "none";
  console.log(`${runs} runs, phase ${p}: ${text}`);
}
