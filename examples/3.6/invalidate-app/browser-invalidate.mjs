// file: examples/3.6/invalidate-app/browser-invalidate.mjs
// Usage: node browser-invalidate.mjs "<button label>" [js-off]   (fresh server, 3172)
// Clicks one button in real Chrome, with JavaScript on (default) or off, and prints
// what the action's POST answered and what the page shows afterwards. Playwright is
// not a dependency: point PLAYWRIGHT_DIR at an installed copy (tested with 1.63.0).
import { createRequire } from "node:module";

const dir = process.env.PLAYWRIGHT_DIR ?? "playwright";
const { chromium } = createRequire(import.meta.url)(dir);
const chrome = process.env.CHROME ?? "/usr/bin/google-chrome";
const url = "http://localhost:3172/shop";
const label = process.argv[2] ?? "write only";
const jsOn = process.argv[3] !== "js-off";
const browser = await chromium.launch({ executablePath: chrome });
const page = await (await browser.newContext({ javaScriptEnabled: jsOn })).newPage();
let gets = 0;
let post = "no POST seen";
page.on("response", async (res) => {
  const req = res.request();
  if (req.method() === "POST") {
    const body = await res.text();
    post = `POST ${res.status()}, route in response: ${body.includes("live price")}`;
  } else if (req.headers()["rsc"]) {
    gets += 1;
  }
});
const show = async () =>
  `${await page.locator("#cached").innerText()} | ${await page.locator("#live").innerText()}`;

await page.goto(url, { waitUntil: "networkidle" });
if (jsOn) {
  await page.click(`text=${label}`);
  await page.waitForTimeout(1500);
  console.log(`${post}, extra router GETs: ${gets}`);
} else {
  await Promise.all([page.waitForNavigation(), page.click(`text=${label}`)]);
}
console.log(`after click: ${await show()}`);
for (const n of [1, 2]) {
  // a reload would re-send the form POST with JavaScript off, so ask for the URL again
  await page.goto(url, { waitUntil: "networkidle" });
  console.log(`request ${n} later: ${await show()}`);
}
await browser.close();
