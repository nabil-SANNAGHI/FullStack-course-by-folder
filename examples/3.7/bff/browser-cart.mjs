// file: examples/3.7/bff/browser-cart.mjs
// Usage: node browser-cart.mjs <port>
// Opens /cart in real Chrome, clicks "Add one" (the Server Action) and prints the page.
// Playwright is not a dependency: point PLAYWRIGHT_DIR at an installed copy (1.63.0).
import { createRequire } from "node:module";

const dir = process.env.PLAYWRIGHT_DIR ?? "playwright";
const { chromium } = createRequire(import.meta.url)(dir);
const chrome = process.env.CHROME ?? "/usr/bin/google-chrome";
const port = process.argv[2] ?? "3178";
const browser = await chromium.launch({ executablePath: chrome });
const page = await browser.newPage();
await page.goto(`http://localhost:${port}/cart`, { waitUntil: "networkidle" });
console.log(`before click: ${await page.textContent("p")}`);
const [reply] = await Promise.all([
  page.waitForResponse((res) => res.request().method() === "POST"),
  page.click("text=Add one"),
]);
await page.waitForLoadState("networkidle");
await page.waitForTimeout(300);
console.log(`action POST answered ${reply.status()}`);
console.log(`after click: ${await page.textContent("p")}`);
await browser.close();
