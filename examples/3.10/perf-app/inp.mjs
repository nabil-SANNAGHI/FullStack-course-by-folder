// file: examples/3.10/perf-app/inp.mjs
// Section 3.10.8: the cost of one click on "Refresh prices", N fresh loads in headless
// Chrome. Reads the Event Timing entries of the click (input delay, processing,
// duration: `duration` runs from the event's timestamp to the next paint, rounded to
// 8 ms) and the long tasks (50 ms or more). With --second a second click follows 20 ms
// after the first returns, to show what a busy thread does to the next input.
// Usage: node inp.mjs <url> <runs> [--slow] [--second]
// Needs PLAYWRIGHT_DIR and CHROME_PATH, as vitals.mjs does.
import { createRequire } from "node:module";

const [url, runsArg, ...flags] = process.argv.slice(2);
const slow = flags.includes("--slow");
const second = flags.includes("--second");
const dir = process.env.PLAYWRIGHT_DIR ?? "playwright";
const { chromium } = createRequire(import.meta.url)(dir);
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "/usr/bin/google-chrome",
});

const observe = () => {
  window.__ev = [];
  window.__long = [];
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) {
      if (e.name === "click") {
        window.__ev.push({
          start: e.startTime,
          delay: e.processingStart - e.startTime,
          proc: e.processingEnd - e.processingStart,
          duration: e.duration,
        });
      }
    }
  }).observe({ type: "event", durationThreshold: 16, buffered: true });
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) {
      window.__long.push({ start: e.startTime, duration: e.duration });
    }
  }).observe({ type: "longtask", buffered: true });
};

const r0 = (n) => Math.round(n);
for (let i = 1; i <= Number(runsArg); i += 1) {
  const context = await browser.newContext({ viewport: { width: 412, height: 823 } });
  const page = await context.newPage();
  if (slow) {
    const cdp = await context.newCDPSession(page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  }
  await page.addInitScript(observe);
  await page.goto(url, { waitUntil: "load" });
  await page.waitForTimeout(1500);
  const box = await page.getByRole("button", { name: "Refresh prices" }).boundingBox();
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  // Node's clock in the page's time base; asking the page for the time after the
  // first click would wait for a busy thread and so hide the delay of the second.
  const origin = await page.evaluate(() => performance.timeOrigin);
  const sent = [];
  const click = async () => {
    sent.push(Date.now() - origin);
    await page.mouse.click(x, y);
  };
  await click();
  if (second) {
    await page.waitForTimeout(20);
    await click();
  }
  await page.waitForTimeout(1500);
  const r = await page.evaluate(() => ({ ev: window.__ev, long: window.__long }));
  const evs = sent
    .map((t, k) => {
      const near = r.ev
        .filter((v) => !v.used && Math.abs(v.start - t) < 25)
        .sort((a, b) => Math.abs(a.start - t) - Math.abs(b.start - t))[0];
      if (near) near.used = true;
      const e = near;
      const text = e
        ? `delay ${r0(e.delay)} + processing ${r0(e.proc)}`
          + ` -> duration ${r0(e.duration)} ms`
        : "no entry (under 16 ms)";
      return `  click ${k + 1}: ${text}`;
    })
    .join("\n");
  const longs = r.long
    .filter((t) => t.start >= sent[0] - 50)
    .map((t) => `${r0(t.duration)} ms at +${r0(t.start - sent[0])}`)
    .join(", ") || "none";
  console.log(`run ${i}\n${evs}`);
  console.log(`  long tasks after the first click: ${longs}`);
  await context.close();
}
await browser.close();
