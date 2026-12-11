// file: examples/3.7/get-caching/browser-publish.mjs
// Usage: node browser-publish.mjs <port>
// Opens /admin in real Chrome and clicks "Publish mug-03", which runs the Server Action.
// Playwright is not a dependency: point PLAYWRIGHT_DIR at an installed copy (1.63.0).
import { createRequire } from "node:module";

const dir = process.env.PLAYWRIGHT_DIR ?? "playwright";
const { chromium } = createRequire(import.meta.url)(dir);
const chrome = process.env.CHROME ?? "/usr/bin/google-chrome";
const port = process.argv[2] ?? "3175";
const browser = await chromium.launch({ executablePath: chrome });
const page = await browser.newPage();
await page.goto(`http://localhost:${port}/admin`, { waitUntil: "networkidle" });
const [reply] = await Promise.all([
  page.waitForResponse((res) => res.request().method() === "POST"),
  page.click("text=Publish mug-03"),
]);
console.log(`action POST answered ${reply.status()}`);
await browser.close();
