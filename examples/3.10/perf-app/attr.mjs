// file: examples/3.10/perf-app/attr.mjs
// Section 3.10.3: the web-vitals attribution build (web-vitals@6.2.3, fetched by
// `npm pack`, never installed) injected into the page before it loads. It reports
// the LCP parts and the CLS culprit when the page is hidden.
// LCP is finalized only by a trusted click or key press (the library checks
// event.isTrusted), so the script clicks the page body first with a real mouse click;
// the page is then made to look hidden as in reporter.mjs (see the note there).
// Usage: ATTR_JS=<path to web-vitals.attribution.iife.js> node attr.mjs <url> <runs>
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const [url, runsArg] = process.argv.slice(2);
const dir = process.env.PLAYWRIGHT_DIR ?? "playwright";
const { chromium } = createRequire(import.meta.url)(dir);
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "/usr/bin/google-chrome",
});

const lib = readFileSync(process.env.ATTR_JS, "utf8");
const plain = (o) =>
  Object.fromEntries(
    Object.entries(o).filter(([, v]) => ["string", "number"].includes(typeof v)),
  );
for (let i = 1; i <= Number(runsArg); i += 1) {
  const context = await browser.newContext({ viewport: { width: 412, height: 823 } });
  const page = await context.newPage();
  await page.addInitScript({ content: `${lib};window.webVitals = webVitals;` });
  await page.addInitScript(() => {
    window.__got = [];
    const keep = (m) =>
      window.__got.push({ name: m.name, value: m.value, a: m.attribution });
    window.webVitals.onLCP(keep);
    window.webVitals.onCLS(keep);
  });
  await page.goto(url, { waitUntil: "load" });
  await page.waitForTimeout(1500);
  await page.mouse.click(5, 5);
  await page.waitForTimeout(800);
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { value: "hidden" });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await page.waitForTimeout(800);
  const got = await page.evaluate(() =>
    window.__got.map((m) => ({ name: m.name, value: m.value, a: { ...m.a } })),
  );
  for (const m of got) {
    const a = m.a;
    const value = Number(m.value.toFixed(4));
    const r1 = (n) => Number(n.toFixed(n < 1 ? 4 : 1));
    if (i === 1) {
      console.log(`run ${i} ${m.name} ${value}`);
      for (const [k, v] of Object.entries(plain(a))) {
        console.log(`  ${k} ${typeof v === "number" ? r1(v) : v}`);
      }
    } else if (m.name === "LCP") {
      const parts = [a.timeToFirstByte, a.resourceLoadDelay, a.resourceLoadDuration];
      const text = [...parts, a.elementRenderDelay].map(r1).join(" + ");
      console.log(`run ${i} LCP ${value} = ${text}`);
    } else {
      console.log(`run ${i} CLS ${value} shift at ${r1(a.largestShiftTime)} ms`);
    }
  }
  await context.close();
}
await browser.close();
