// file: examples/3.7/lab-products/browser-publish.mjs
// Section 3.7.10: ana (staff, tenant acme) publishes mug-03 through the Section 3.6.11
// form in real Chrome, against `next start` on http://localhost:3180.
// Needs PLAYWRIGHT_DIR (see course/versions.md).
import { createRequire } from "node:module";

const dir = process.env.PLAYWRIGHT_DIR ?? "playwright";
const { chromium } = createRequire(import.meta.url)(dir);
const base = "http://localhost:3180";
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
console.log(`browser: ${browser.version()}`);
const context = await browser.newContext();
const cookies = { tenant: "acme", session: "tok-ana" };
const named = Object.entries(cookies).map(([name, value]) => ({ name, value, url: base }));
await context.addCookies(named);
const page = await context.newPage();
page.on("response", (res) => {
  if (res.request().method() === "POST") console.log(`POST ${res.status()}`);
});
await page.goto(`${base}/backoffice/publish`, { waitUntil: "networkidle" });
await page.fill("[name=sku]", "mug-03");
await page.fill("[name=name]", "Enamel mug");
await page.fill("[name=price]", "8.90");
await page.click("form button");
await page.waitForTimeout(1500);
console.log(`now ${new URL(page.url()).pathname}`);
await browser.close();
