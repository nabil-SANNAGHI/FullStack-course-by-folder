// file: examples/3.6/actions-app/browser-validate.mjs
// Drives real Chrome against http://localhost:3165/validate with JavaScript off and on.
// Playwright is not a dependency of this fixture; point PLAYWRIGHT_DIR at a copy.
import { createRequire } from "node:module";

const dir = process.env.PLAYWRIGHT_DIR ?? "playwright";
const { chromium } = createRequire(import.meta.url)(dir);
const chrome = process.env.CHROME ?? "/usr/bin/google-chrome";
const url = "http://localhost:3165/validate";
const browser = await chromium.launch({ executablePath: chrome });
console.log(`browser: ${browser.version()}`);

async function run(label, javaScriptEnabled, steps) {
  const context = await browser.newContext({ javaScriptEnabled });
  const page = await context.newPage();
  const seen = [];
  page.on("response", (res) => {
    const req = res.request();
    if (req.method() === "POST") {
      const kind = req.headers()["next-action"] ? "fetch" : req.resourceType();
      seen.push(`POST ${kind} -> ${res.status()}`);
    }
  });
  await page.goto(url, { waitUntil: "networkidle" });
  console.log(`-- ${label}`);
  await steps(page, seen);
  await context.close();
}

async function show(page, seen) {
  const text = (id) => page.locator(id).innerText();
  const sku = await page.locator("[name=sku]").inputValue();
  const qty = await page.locator("[name=quantity]").inputValue();
  console.log(seen.splice(0).join("\n"));
  console.log(`fields: sku="${sku}" quantity="${qty}"`);
  const skuError = await text("#sku-error");
  console.log(`messages: [${skuError}] [${await text("#quantity-error")}]`);
  console.log(`status: [${await text("#status")}]`);
}

async function hidden(page, when) {
  const names = await page.$$eval("input[type=hidden]", (els) => els.map((e) => e.name));
  const shown = names.map((n) => n.replace(/_ID_\w+/, "_ID_..."));
  console.log(`hidden fields ${when}: ${shown.join(" ")}`);
  const raw = await page.locator('[name="$ACTION_1:1"]').getAttribute("value");
  const { status, values } = JSON.parse(raw ?? "[{}]")[0];
  console.log(`  $ACTION_1:1 holds: ${JSON.stringify({ status, values })}`);
}

async function submit(page, seen, sku, quantity, navigates) {
  await page.fill("[name=sku]", sku);
  await page.fill("[name=quantity]", quantity);
  if (navigates) {
    await Promise.all([page.waitForNavigation(), page.click("text=Add line")]);
  } else {
    await page.click("text=Add line");
    await page.waitForTimeout(1500);
  }
  await show(page, seen);
}

await run("JavaScript off: invalid, then valid", false, async (page, seen) => {
  await hidden(page, "before");
  await submit(page, seen, "A", "0", true);
  await hidden(page, "after an invalid post");
  await submit(page, seen, "MUG-01", "2", true);
});
await run("JavaScript on: invalid, then valid", true, async (page, seen) => {
  await page.evaluate(() => { window.sameDocument = true; });
  await submit(page, seen, "A", "0", false);
  console.log("same document:", await page.evaluate(() => window.sameDocument === true));
  await submit(page, seen, "MUG-01", "2", false);
});
await browser.close();
