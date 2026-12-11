// file: examples/3.6/actions-app/browser-pending.mjs
// Drives real Chrome against http://localhost:3166/pending and samples the button
// while the slow action runs. Point PLAYWRIGHT_DIR at a Playwright copy.
import { createRequire } from "node:module";

const dir = process.env.PLAYWRIGHT_DIR ?? "playwright";
const { chromium } = createRequire(import.meta.url)(dir);
const chrome = process.env.CHROME ?? "/usr/bin/google-chrome";
const url = "http://localhost:3166/pending";
const browser = await chromium.launch({ executablePath: chrome });
console.log(`browser: ${browser.version()}`);

async function sample(page, form, when) {
  const button = page.locator(`#${form} button`);
  const text = await button.innerText();
  const disabled = await button.isDisabled();
  const sku = await button.getAttribute("data-sku");
  const extra = sku === null ? "" : `, data-sku ${sku}`;
  console.log(`${when}: "${text}", disabled ${disabled}${extra}`);
}

async function run(label, javaScriptEnabled, forms) {
  const context = await browser.newContext({ javaScriptEnabled });
  const page = await context.newPage();
  await page.goto(url, { waitUntil: "networkidle" });
  console.log(`-- ${label}`);
  for (const form of forms) {
    await sample(page, form, `${form}: before click`);
    const started = Date.now();
    await page.click(`#${form} button`, { noWaitAfter: true });
    await page.waitForTimeout(500);
    await sample(page, form, `${form}: 500 ms after click`);
    if (javaScriptEnabled) {
      await page.waitForTimeout(2000);
      await sample(page, form, `${form}: after the action finished`);
    } else {
      await page.waitForLoadState("load");
      const seconds = ((Date.now() - started) / 1000).toFixed(1);
      console.log(`${form}: the new document arrived after about ${seconds} s`);
      await page.goto(url, { waitUntil: "networkidle" });
    }
  }
  await context.close();
}

await run("JavaScript on", true, ["child", "same"]);
await run("JavaScript off", false, ["child"]);
await browser.close();
