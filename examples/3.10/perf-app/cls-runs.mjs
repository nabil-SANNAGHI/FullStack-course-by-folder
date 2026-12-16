// file: examples/3.10/perf-app/cls-runs.mjs
// Section 3.10.7: the layout shifts of one page over N fresh loads in headless Chrome.
// Prints how many loads had each CLS value and, per distinct set of shifts, how many
// loads had it, which element moved (the entry's `sources`), from where to where, and
// when. Usage: node cls-runs.mjs <url> <runs> [--slow] [--each]
// --slow applies the CDP throttle (150 ms latency, 1.6 Mbit/s down, CPU x4);
// --each also prints one line per load. Needs PLAYWRIGHT_DIR and CHROME_PATH.
import { createRequire } from "node:module";

const [url, runsArg, ...flags] = process.argv.slice(2);
const slow = flags.includes("--slow");
const each = flags.includes("--each");
const dir = process.env.PLAYWRIGHT_DIR ?? "playwright";
const { chromium } = createRequire(import.meta.url)(dir);
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "/usr/bin/google-chrome",
});

const observe = () => {
  window.__shifts = [];
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) {
      if (e.hadRecentInput) continue;
      window.__shifts.push({
        t: e.startTime,
        value: e.value,
        sources: e.sources.map((s) => ({
          tag: s.node ? s.node.nodeName : "(removed)",
          from: s.previousRect.y,
          to: s.currentRect.y,
        })),
      });
    }
  }).observe({ type: "layout-shift", buffered: true });
};

const byValue = new Map();
const bySignature = new Map();
const runs = Number(runsArg);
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
  await page.waitForTimeout(slow ? 3000 : 2000);
  const shifts = await page.evaluate(() => window.__shifts);
  // One line per shift: its value, then each moved element ("MAIN y 61.0 to 65.0").
  const lines = shifts.flatMap((s) =>
    s.sources.map((r, k) => {
      const head = k === 0 ? s.value.toFixed(4) : "      ";
      return `${head} ${r.tag} y ${r.from.toFixed(1)} to ${r.to.toFixed(1)}`;
    }),
  );
  const signature = lines.length ? lines.join("\n    ") : "no shift";
  const total = shifts.reduce((sum, s) => sum + s.value, 0).toFixed(4);
  byValue.set(total, (byValue.get(total) ?? 0) + 1);
  const entry = bySignature.get(signature) ?? { n: 0, times: [] };
  entry.n += 1;
  entry.times.push(...shifts.map((s) => s.t));
  bySignature.set(signature, entry);
  if (each) console.log(`run ${i}: CLS ${total}\n    ${signature}`);
  await context.close();
}
await browser.close();

const mode = slow ? "throttled" : "unthrottled";
console.log(`${runs} loads, ${mode}: CLS value -> loads`);
for (const [value, n] of [...byValue].sort((a, b) => Number(a[0]) - Number(b[0]))) {
  console.log(`  ${value}: ${n}`);
}
for (const [signature, { n, times }] of bySignature) {
  const lo = Math.round(Math.min(...times));
  const hi = Math.round(Math.max(...times));
  const range = times.length ? `, shifts at ${lo} to ${hi} ms` : "";
  console.log(`  ${n} loads${range}:\n    ${signature}`);
}
