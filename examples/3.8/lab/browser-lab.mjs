// file: examples/3.8/lab/browser-lab.mjs
// Section 3.8.11: real Chrome against web-next with proxy.ts, http://localhost:3281.
// Needs PLAYWRIGHT_DIR (see Section 3.6.4). Cookies are set by hand, as in Chapter 3.6.
import { createRequire } from "node:module";

const dir = process.env.PLAYWRIGHT_DIR ?? "playwright";
const { chromium } = createRequire(import.meta.url)(dir);
const base = "http://localhost:3281";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "/usr/bin/google-chrome",
});
console.log(`browser: ${browser.version()}`);

async function open(cookies) {
  const context = await browser.newContext();
  const named = Object.entries(cookies).map(([name, value]) => ({ name, value, url: base }));
  await context.addCookies(named);
  return context;
}

console.log("-- /catalog, Add to cart, three cookie sets");
const sets = [
  { tenant: "acme", session: "tok-ana" },
  { tenant: "globex", session: "tok-ana" },
  {},
];
for (const cookies of sets) {
  const context = await open(cookies);
  const page = await context.newPage();
  await page.goto(`${base}/catalog`, { waitUntil: "networkidle" });
  await page.selectOption("[name=sku]", "tea-01");
  await page.click("text=Add to cart");
  await page.waitForFunction(() => document.querySelector("#status")?.textContent !== "");
  const badge = await page.locator("[data-tenant]").innerText();
  console.log(`  ${badge}: ${await page.locator("#status").innerText()}`);
  await context.close();
}

console.log("-- an anonymous visitor opens /backoffice");
const anon = await (await open({})).newPage();
await anon.goto(`${base}/backoffice`, { waitUntil: "networkidle" });
console.log(`  ends on ${new URL(anon.url()).pathname}: ${await anon.locator("h1").innerText()}`);

console.log("-- ana publishes mug-03 through the form of Section 3.6.11");
const staff = await open({ tenant: "acme", session: "tok-ana" });
const page = await staff.newPage();
await page.goto(`${base}/backoffice/publish`, { waitUntil: "networkidle" });
await page.fill("[name=sku]", "mug-03");
await page.fill("[name=name]", "Enamel mug");
await page.fill("[name=price]", "8.90");
await page.click("form button");
await page.waitForURL(`${base}/catalog`);
const names = await page.locator("main li").allInnerTexts();
console.log(`  now ${new URL(page.url()).pathname}: [${names.join(", ")}]`);

console.log("-- /old-products keeps its address");
await page.goto(`${base}/old-products`, { waitUntil: "networkidle" });
console.log(`  ${new URL(page.url()).pathname}: ${await page.locator("h1").innerText()}`);
await browser.close();
