// file: examples/3.11/csp.mjs
// Usage: node csp.mjs <base-url> <path>...   (needs PLAYWRIGHT_DIR and Chrome)
// Section 3.11.7: for each path, count the page's script tags (with a nonce, with an
// integrity attribute), the CSP console messages and `securitypolicyviolation`
// events in real Chrome, and, on /catalog, whether "Refresh prices" still works.
import { createRequire } from "node:module";

const dir = process.env.PLAYWRIGHT_DIR ?? "playwright";
const { chromium } = createRequire(import.meta.url)(dir);
const chrome = process.env.CHROME_PATH ?? "/usr/bin/google-chrome";
const [base, ...paths] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: chrome });
console.log(`browser: ${browser.version()}`);
for (const path of paths) {
  const context = await browser.newContext();
  const page = await context.newPage();
  const messages = [];
  page.on("console", (m) => {
    if (/Content Security Policy/i.test(m.text())) {
      messages.push({ type: m.type(), text: m.text() });
    }
  });
  await page.addInitScript(() => {
    window.__v = [];
    document.addEventListener("securitypolicyviolation", (e) => {
      window.__v.push(e.effectiveDirective);
    });
  });
  const response = await page.goto(base + path, { waitUntil: "load" });
  await page.waitForTimeout(1500);
  const scripts = await page.evaluate(() => {
    const all = [...document.querySelectorAll("script")];
    return {
      total: all.length,
      nonce: all.filter((s) => s.getAttribute("nonce")).length,
      integrity: all.filter((s) => s.getAttribute("integrity")).length,
    };
  });
  const events = await page.evaluate(() => window.__v.length);
  const kinds = new Map();
  for (const m of messages) kinds.set(m.type, (kinds.get(m.type) ?? 0) + 1);
  let click = "n/a";
  if (path === "/catalog") {
    await page.click("text=Refresh prices");
    try {
      await page.waitForSelector("[role=status]:has-text('Updated')", { timeout: 3000 });
      click = "works";
    } catch {
      click = "no update after 3 s";
    }
  }
  const kindText = [...kinds].map(([k, n]) => `${k}=${n}`).join(" ") || "none";
  console.log(`${path} status=${response?.status()} scripts=${scripts.total}` +
    ` nonce=${scripts.nonce} integrity=${scripts.integrity}` +
    ` console[${kindText}] events=${events} refresh=${click}`);
  if (messages.length) console.log(`  first: ${messages[0].text.slice(0, 150)}`);
  await context.close();
}
await browser.close();
