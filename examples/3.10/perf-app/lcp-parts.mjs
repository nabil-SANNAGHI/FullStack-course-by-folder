// file: examples/3.10/perf-app/lcp-parts.mjs
// Section 3.10.6: the four LCP parts from the web-vitals attribution build
// (web-vitals@6.2.3, fetched by `npm pack`, never installed), one line per load,
// optionally under the CDP throttle (150 ms latency, 1.6 Mbit/s down, CPU x4).
// LCP is reported after a trusted click (see attr.mjs for why).
// Usage: ATTR_JS=<path to web-vitals.attribution.iife.js> \
//        node lcp-parts.mjs <url> <runs> [--slow]
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const [url, runsArg, flag] = process.argv.slice(2);
const dir = process.env.PLAYWRIGHT_DIR ?? "playwright";
const { chromium } = createRequire(import.meta.url)(dir);
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "/usr/bin/google-chrome",
});
const lib = readFileSync(process.env.ATTR_JS, "utf8");
const ms = (n) => String(Math.round(n)).padStart(4);

for (let i = 1; i <= Number(runsArg); i += 1) {
  const context = await browser.newContext({ viewport: { width: 412, height: 823 } });
  const page = await context.newPage();
  if (flag === "--slow") {
    const cdp = await context.newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions", {
      offline: false,
      latency: 150,
      downloadThroughput: (1.6 * 1024 * 1024) / 8,
      uploadThroughput: (750 * 1024) / 8,
    });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  }
  await page.addInitScript({ content: `${lib};window.webVitals = webVitals;` });
  await page.addInitScript(() => {
    window.__got = [];
    window.webVitals.onLCP((m) =>
      window.__got.push({ value: m.value, a: { ...m.attribution } }),
    );
  });
  await page.goto(url, { waitUntil: "load" });
  await page.waitForTimeout(2500);
  await page.mouse.click(5, 5);
  await page.waitForTimeout(800);
  const got = await page.evaluate(() => window.__got);
  for (const m of got) {
    const a = m.a;
    const parts = [a.timeToFirstByte, a.resourceLoadDelay, a.resourceLoadDuration];
    console.log(
      `run ${i}: LCP ${ms(m.value)} = TTFB ${ms(parts[0])} + load delay ` +
        `${ms(parts[1])} + load time ${ms(parts[2])} + render delay ` +
        `${ms(a.elementRenderDelay)}`,
    );
  }
  if (got.length === 0) console.log(`run ${i}: no LCP reported`);
  await context.close();
}
await browser.close();
