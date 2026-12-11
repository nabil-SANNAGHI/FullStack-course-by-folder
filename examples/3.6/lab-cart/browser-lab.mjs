// file: examples/3.6/lab-cart/browser-lab.mjs
// Drives real Chrome against the web-next catalog form at http://localhost:3191/catalog.
// Playwright is not a dependency of web-next; point PLAYWRIGHT_DIR at a copy.
import { createRequire } from "node:module";

const dir = process.env.PLAYWRIGHT_DIR ?? "playwright";
const { chromium } = createRequire(import.meta.url)(dir);
const chrome = process.env.CHROME ?? "/usr/bin/google-chrome";
const base = "http://localhost:3191";
const browser = await chromium.launch({ executablePath: chrome });
console.log(`browser: ${browser.version()}`);

async function run(label, javaScriptEnabled, cookies, steps) {
  const context = await browser.newContext({ javaScriptEnabled });
  const named = Object.entries(cookies).map(([name, value]) => ({ name, value, url: base }));
  await context.addCookies(named);
  const page = await context.newPage();
  const posts = [];
  page.on("response", (res) => {
    const req = res.request();
    if (req.method() !== "POST") return;
    const kind = req.headers()["next-action"] ? "fetch" : req.resourceType();
    posts.push(`POST ${kind} ${res.status()}`);
  });
  await page.goto(`${base}/catalog`, { waitUntil: "networkidle" });
  console.log(`-- ${label}`);
  await steps(page, posts);
  await context.close();
}

async function show(page, posts, same) {
  const text = (id) => page.locator(id).innerText();
  const cart = await page.locator("[data-cart-count]").getAttribute("data-cart-count");
  const sku = await page.locator("[name=sku]").inputValue();
  const qty = await page.locator("[name=quantity]").inputValue();
  const doc = same === undefined ? "" : `, same document ${same}`;
  console.log(`  ${posts.splice(0).join(" ") || "no POST"}${doc}`);
  console.log(`  fields: sku="${sku}" quantity="${qty}"  cart: ${cart}`);
  const messages = [await text("#sku-error"), await text("#quantity-error")];
  console.log(`  messages: [${messages[0]}] [${messages[1]}]  status: [${await text("#status")}]`);
}

async function submit(page, posts, sku, quantity, navigates) {
  await page.selectOption("[name=sku]", sku);
  await page.fill("[name=quantity]", quantity);
  if (navigates) {
    await Promise.all([page.waitForNavigation(), page.click("text=Add to cart")]);
    return show(page, posts);
  }
  await page.evaluate(() => { window.sameDocument = true; });
  await page.click("text=Add to cart");
  await page.waitForTimeout(1500);
  return show(page, posts, await page.evaluate(() => window.sameDocument === true));
}

const ana = { tenant: "acme", session: "tok-ana" };
const bo = { tenant: "globex", session: "tok-bo" };

if (process.argv[2] === "count") {
  await run("JavaScript on, bo adds one item", true, bo, async (page, posts) => {
    await submit(page, posts, "tea-01", "1", false);
  });
  await browser.close();
  process.exit(0);
}

await run("JavaScript on, no session", true, { tenant: "acme" }, async (page, posts) => {
  await submit(page, posts, "tea-01", "1", false);
});
await run("JavaScript on, ana (acme)", true, ana, async (page, posts) => {
  await submit(page, posts, "", "1", false);
  await submit(page, posts, "tea-01", "0", false);
  await submit(page, posts, "tea-01", "2", false);
  await page.evaluate(() => {
    document.querySelector("[name=sku]").add(new Option("Ghost", "ghost-99"));
  });
  await submit(page, posts, "ghost-99", "1", false);
});
await run("JavaScript on, ana with a globex tenant cookie", true,
  { tenant: "globex", session: "tok-ana" }, async (page, posts) => {
    await submit(page, posts, "tea-01", "1", false);
  });
await run("JavaScript on, pending state (POST held 800 ms)", true, ana, async (page) => {
  await page.route(`${base}/catalog`, async (route) => {
    if (route.request().method() === "POST") await new Promise((r) => setTimeout(r, 800));
    await route.continue();
  });
  await page.selectOption("[name=sku]", "cup-02");
  await page.fill("[name=quantity]", "1");
  await page.click("text=Add to cart");
  await page.waitForTimeout(300);
  const button = page.locator("form button");
  console.log(`  during: "${await button.innerText()}" disabled ${await button.isDisabled()}`);
  await page.waitForTimeout(1500);
  console.log(`  after: "${await button.innerText()}" disabled ${await button.isDisabled()}`);
});
await run("JavaScript off, bo adds one item", false, bo, async (page, posts) => {
  await page.selectOption("[name=sku]", "cup-02");
  await Promise.all([page.waitForNavigation(), page.click("text=Add to cart")]);
  const visible = (await page.locator("body").innerText()).trim();
  console.log(`  ${posts.splice(0).join(" ")}; visible text after the POST: "${visible}"`);
  await page.goto(`${base}/catalog`, { waitUntil: "networkidle" });
  await show(page, posts);
});
await browser.close();
