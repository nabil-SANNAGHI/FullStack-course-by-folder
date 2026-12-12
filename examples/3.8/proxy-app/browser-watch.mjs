// file: examples/3.8/proxy-app/browser-watch.mjs
// Section 3.8.6: real Chrome prefetches linked routes, or submits a Server Action form.
// Usage: node browser-watch.mjs <port> prefetch|action (needs PLAYWRIGHT_DIR)
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";

const dir = process.env.PLAYWRIGHT_DIR ?? "playwright";
const { chromium } = createRequire(import.meta.url)(dir);
const [port, mode] = process.argv.slice(2);
const base = `http://localhost:${port}`;
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "/usr/bin/google-chrome",
});
console.log(`browser: ${browser.version()}`);
const context = await browser.newContext();
if (mode === "action") {
  await context.addCookies([{ name: "session", value: "x", url: base }]);
}
const page = await context.newPage();
const seen = new Set();
page.on("request", async (request) => {
  const headers = await request.allHeaders();
  const url = new URL(request.url());
  if (mode === "prefetch" && headers["next-router-prefetch"]) {
    seen.add(`${request.method()} ${url.pathname} rsc=${headers.rsc} ` +
      `prefetch=${headers["next-router-prefetch"]} _rsc=${url.searchParams.has("_rsc")}`);
  }
  if (mode === "action" && headers["next-action"]) {
    writeFileSync("action-id.txt", headers["next-action"]);
    seen.add(`${request.method()} ${url.pathname} next-action=sent`);
  }
});
if (mode === "prefetch") {
  await page.goto(`${base}/links`);
  await page.waitForTimeout(3000);
  for (const line of [...seen].sort()) console.log(`browser sent: ${line}`);
  await page.click("text=Note");
  await page.waitForTimeout(1500);
  console.log(`after clicking Note: ${new URL(page.url()).pathname}`);
} else {
  await page.goto(`${base}/note`);
  await page.click("text=Save note");
  await page.waitForTimeout(1500);
  for (const line of [...seen].sort()) console.log(`browser sent: ${line}`);
}
await browser.close();
