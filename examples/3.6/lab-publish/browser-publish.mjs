// file: examples/3.6/lab-publish/browser-publish.mjs
// Section 3.6.11: drives real Chrome against web-next at http://localhost:3191.
// Usage: node browser-publish.mjs [full|publish]. Needs PLAYWRIGHT_DIR (see 3.6.9).
import { createRequire } from "node:module";

const dir = process.env.PLAYWRIGHT_DIR ?? "playwright";
const { chromium } = createRequire(import.meta.url)(dir);
const base = "http://localhost:3191";
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
console.log(`browser: ${browser.version()}`);

const ana = { tenant: "acme", session: "tok-ana" };
const bo = { tenant: "globex", session: "tok-bo" };

async function open(cookies, javaScriptEnabled = true) {
  const context = await browser.newContext({ javaScriptEnabled });
  const named = Object.entries(cookies).map(([name, value]) => ({ name, value, url: base }));
  await context.addCookies(named);
  return context;
}

function watch(page, posts) {
  page.on("response", (res) => {
    if (res.request().method() !== "POST") return;
    const kind = res.request().headers()["next-action"] ? "fetch" : "document";
    posts.push(`POST ${kind} ${res.status()}`);
  });
}

async function products(page) {
  const names = await page.locator("main li").allInnerTexts();
  return `[${names.join(", ")}]`;
}

async function fill(page, sku, name, price) {
  await page.fill("[name=sku]", sku);
  await page.fill("[name=name]", name);
  await page.fill("[name=price]", price);
}

async function publish(page, posts, sku, name, price, js = true) {
  await page.goto(`${base}/backoffice/publish`, { waitUntil: "networkidle" });
  await fill(page, sku, name, price);
  if (js) {
    await page.click("form button");
    await page.waitForTimeout(1500);
  } else {
    await Promise.all([page.waitForNavigation(), page.click("form button")]);
  }
  console.log(`  ${posts.splice(0).join(" ")}; now ${new URL(page.url()).pathname}`);
}

async function messages(page) {
  const ids = ["#sku-error", "#name-error", "#price-error", "#status"];
  for (const id of ids) {
    const text = await page.locator(id).innerText();
    if (text !== "") console.log(`  ${id.slice(1)}: ${text}`);
  }
}

if ((process.argv[2] ?? "full") === "full") {
  console.log("-- JavaScript on, bo (a shopper) tries to publish");
  const shopper = await open(bo);
  const page = await shopper.newPage();
  const posts = [];
  watch(page, posts);
  await publish(page, posts, "mug-03", "Enamel mug", "8.90");
  await messages(page);
  await shopper.close();

  console.log("-- JavaScript on, ana (staff) sends bad input, then a repeated SKU");
  const staff = await open(ana);
  const tab = await staff.newPage();
  watch(tab, posts);
  await publish(tab, posts, "MUG", "x", "8,90");
  await messages(tab);
  await publish(tab, posts, "tea-01", "Another tea", "3");
  await messages(tab);
  await staff.close();
}

console.log("-- JavaScript on, ana publishes mug-03 while two readers hold /catalog");
const staff = await open(ana);
const writer = await staff.newPage();
const second = await staff.newPage();
const stranger = await (await open({})).newPage();
const posts = [];
watch(writer, posts);
for (const page of [second, stranger]) await page.goto(`${base}/catalog`);
console.log(`  second tab before: ${await products(second)}`);
console.log(`  stranger before: ${await products(stranger)}`);
await publish(writer, posts, "mug-03", "Enamel mug", "8.90");
if (new URL(writer.url()).pathname === "/catalog") {
  console.log(`  writer after: ${await products(writer)}`);
}
console.log(`  second tab, no reload: ${await products(second)}`);
await second.reload({ waitUntil: "networkidle" });
console.log(`  second tab, reloaded: ${await products(second)}`);
await stranger.reload({ waitUntil: "networkidle" });
console.log(`  stranger, reloaded: ${await products(stranger)}`);
await staff.close();

if ((process.argv[2] ?? "full") === "full") {
  console.log("-- JavaScript off, ana publishes pen-04, then sends bad input");
  const plain = await open(ana, false);
  const page = await plain.newPage();
  const plainPosts = [];
  watch(page, plainPosts);
  await publish(page, plainPosts, "pen-04", "Brush pen", "2.40", false);
  console.log(`  catalog: ${await products(page)}`);
  await publish(page, plainPosts, "x", "x", "x", false);
  const visible = (await page.locator("body").innerText()).trim();
  console.log(`  visible text after the invalid POST: "${visible}"`);
  await plain.close();
}
await browser.close();
