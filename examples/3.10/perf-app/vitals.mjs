// file: examples/3.10/perf-app/vitals.mjs
// Section 3.10.2: LCP, CLS, FCP and TTFB of one page, run N times in headless Chrome.
// Usage: node vitals.mjs <url> <runs> [--slow]
// Needs PLAYWRIGHT_DIR (default: playwright) and CHROME_PATH (default Chrome path).
// --slow applies the CDP throttle: 150 ms latency, 1.6 Mbit/s down, CPU x4.
import { createRequire } from "node:module";
import { rate } from "../rate.mts";

const [url, runsArg, flag] = process.argv.slice(2);
const runs = Number(runsArg);
const slow = flag === "--slow";
const dir = process.env.PLAYWRIGHT_DIR ?? "playwright";
const { chromium } = createRequire(import.meta.url)(dir);
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "/usr/bin/google-chrome",
});

const observe = () => {
  const m = { lcp: 0, cls: 0, lcpTag: "" };
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) {
      m.lcp = e.startTime;
      m.lcpTag = e.element ? e.element.tagName : "";
    }
  }).observe({ type: "largest-contentful-paint", buffered: true });
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) if (!e.hadRecentInput) m.cls += e.value;
  }).observe({ type: "layout-shift", buffered: true });
  window.__m = m;
};

const rows = [];
for (let i = 1; i <= runs; i += 1) {
  const context = await browser.newContext({
    viewport: { width: 412, height: 823 },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  if (slow) {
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
  await page.addInitScript(observe);
  await page.goto(url, { waitUntil: "load" });
  await page.waitForTimeout(2500);
  const r = await page.evaluate(() => {
    const nav = performance.getEntriesByType("navigation")[0];
    const fcp = performance.getEntriesByName("first-contentful-paint")[0];
    return {
      ttfb: nav.responseStart,
      fcp: fcp ? fcp.startTime : -1,
      lcp: window.__m.lcp,
      lcpTag: window.__m.lcpTag,
      cls: window.__m.cls,
    };
  });
  rows.push(r);
  console.log(
    `run ${i}: TTFB ${r.ttfb.toFixed(0)} FCP ${r.fcp.toFixed(0)} ` +
      `LCP ${r.lcp.toFixed(0)} (${r.lcpTag}, ${rate("LCP", r.lcp)}) ` +
      `CLS ${r.cls.toFixed(4)} (${rate("CLS", r.cls)})`,
  );
  await context.close();
}
await browser.close();

const median = (values) => {
  const s = [...values].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
};
const lcps = rows.map((r) => r.lcp);
console.log(
  `${runs} runs, ${slow ? "throttled" : "unthrottled"}: LCP median ` +
    `${median(lcps).toFixed(0)} ms, min ${Math.min(...lcps).toFixed(0)}, ` +
    `max ${Math.max(...lcps).toFixed(0)}`,
);
