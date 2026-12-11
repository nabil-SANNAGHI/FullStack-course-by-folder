// file: examples/3.6/actions-app/browser-probe.mjs
// Drives real Chrome against http://localhost:3164/forms, once with JavaScript turned
// off and once on. Playwright is not a dependency of this fixture; point
// PLAYWRIGHT_DIR at an installed copy (tested with playwright 1.63.0).
import { createRequire } from "node:module";

const dir = process.env.PLAYWRIGHT_DIR ?? "playwright";
const { chromium } = createRequire(import.meta.url)(dir);
const chrome = process.env.CHROME ?? "/usr/bin/google-chrome";
const url = "http://localhost:3164/forms";
const browser = await chromium.launch({ executablePath: chrome });
console.log(`browser: ${browser.version()}`);

async function run(label, javaScriptEnabled, steps) {
  const context = await browser.newContext({ javaScriptEnabled });
  const page = await context.newPage();
  const seen = [];
  page.on("response", (res) => {
    const req = res.request();
    if (req.method() === "POST") {
      const kind = req.headers()["next-action"]
        ? "fetch, Next-Action header"
        : req.resourceType();
      seen.push(`POST ${kind} -> ${res.status()}`);
    }
  });
  await page.goto(url, { waitUntil: "networkidle" });
  console.log(`-- ${label}`);
  await steps(page, seen);
  await context.close();
}

const lines = (page) => page.locator("#lines").innerText();

await run("JavaScript off: Add", false, async (page, seen) => {
  await Promise.all([page.waitForNavigation(), page.click("text=Add")]);
  console.log(seen.join("\n"), "|", await lines(page));
});
await run("JavaScript off: Remove last", false, async (page, seen) => {
  await Promise.all([page.waitForNavigation(), page.click("text=Remove last")]);
  console.log(seen.join("\n"), "|", await lines(page));
});
await run("JavaScript off: Log note (local function)", false, async (page, seen) => {
  await page.click("text=Log note");
  await page.waitForTimeout(1000);
  console.log(`POSTs sent: ${seen.length}`);
});
await run("JavaScript on: Add", true, async (page, seen) => {
  await page.evaluate(() => { window.sameDocument = true; });
  await page.click("text=Add");
  await page.waitForTimeout(1500);
  console.log(seen.join("\n"), "|", await lines(page));
  console.log("same document:", await page.evaluate(() => window.sameDocument === true));
  await page.reload();
  console.log("after reload:", await lines(page));
});
await browser.close();
