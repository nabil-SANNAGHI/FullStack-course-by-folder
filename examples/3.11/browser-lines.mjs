// file: examples/3.11/browser-lines.mjs
// Usage: node browser-lines.mjs <url>   (needs PLAYWRIGHT_DIR and Chrome)
// Section 3.11.4: open a page in real Chrome, wait for the network to go idle plus
// 1.5 s, print the text of every <p> after hydration and the React error, if any.
import { createRequire } from "node:module";

const dir = process.env.PLAYWRIGHT_DIR ?? "playwright";
const { chromium } = createRequire(import.meta.url)(dir);
const chrome = process.env.CHROME_PATH ?? "/usr/bin/google-chrome";
const [url] = process.argv.slice(2);
if (!url) {
  console.error("usage: node browser-lines.mjs <url>");
  process.exit(2);
}
const browser = await chromium.launch({ executablePath: chrome });
const page = await browser.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => {
  if (m.type() === "error" && /React error|Hydration/i.test(m.text())) {
    errors.push(m.text());
  }
});
await page.goto(url, { waitUntil: "networkidle" });
await page.waitForTimeout(1500);
const lines = await page.$$eval("p", (ps) => ps.map((p) => p.textContent ?? ""));
console.log(`browser: ${browser.version()}`);
console.log(`chrome shows: ${JSON.stringify(lines)}`);
const first = errors.find((e) => /#\d+/.test(e)) ?? errors[0] ?? "none";
console.log(`react error: ${first.match(/React error #\d+/)?.[0] ?? first.slice(0, 80)}`);
await browser.close();
