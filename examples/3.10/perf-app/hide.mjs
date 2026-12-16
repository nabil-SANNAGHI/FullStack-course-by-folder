// file: examples/3.10/perf-app/hide.mjs
// Section 3.10.3 and 3.10.12: does a REAL page hide end LCP? Loads the page runs times
// with no click, then hides it: "fake" sets document.visibilityState and fires
// visibilitychange from a script (as reporter.mjs does; untrusted), "away" navigates
// the tab to about:blank, which makes the browser itself hide the page (trusted).
// Console messages of a page that is leaving never reach Playwright, so this runs
// against the beacon variant and the server log shows what arrived.
// Closing a page is also a real hide, so the pages stay open until the first count;
// the second count is after the browser closed them.
// Usage: node hide.mjs <url> <runs> <fake|away>
// Needs PLAYWRIGHT_DIR and CHROME_PATH, as reporter.mjs does, and START_LINE: the
// first line of server.log to count (the log is the file server.log in this folder).
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";

const [url, runsArg, mode] = process.argv.slice(2);
const runs = Number(runsArg);
const dir = process.env.PLAYWRIGHT_DIR ?? "playwright";
const { chromium } = createRequire(import.meta.url)(dir);
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "/usr/bin/google-chrome",
});
const tally = () => {
  const start = Number(process.env.START_LINE ?? 1) - 1;
  const names = {};
  for (const line of readFileSync("server.log", "utf8").split("\n").slice(start)) {
    if (!line.startsWith("vitals ")) continue;
    const name = line.split(" ")[2];
    names[name] = (names[name] ?? 0) + 1;
  }
  return Object.keys(names).sort().map((n) => `${n} ${names[n]}`).join(", ");
};
const contexts = [];
for (let i = 1; i <= runs; i += 1) {
  const context = await browser.newContext({ viewport: { width: 412, height: 823 } });
  const page = await context.newPage();
  await page.goto(url, { waitUntil: "load" });
  await page.waitForTimeout(1500);
  if (mode === "fake") {
    await page.evaluate(() => {
      Object.defineProperty(document, "visibilityState", { value: "hidden" });
      document.dispatchEvent(new Event("visibilitychange"));
    });
  } else {
    await page.goto("about:blank");
  }
  contexts.push(context);
}
await new Promise((r) => setTimeout(r, 1000));
console.log(`${runs} loads, no click, ${mode} hide, pages still open: ${tally()}`);
for (const c of contexts) await c.close();
await new Promise((r) => setTimeout(r, 1000));
console.log(`${runs} loads, no click, after the browser closed the pages: ${tally()}`);
await browser.close();
