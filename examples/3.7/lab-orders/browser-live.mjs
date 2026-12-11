// file: examples/3.7/lab-orders/browser-live.mjs
// Section 3.7.11: LiveCatalog in real Chrome against `next start` on localhost:3181.
// Tab A opens /catalog; tab B (staff ana) publishes mug-03 through the Section 3.6.11
// form; tab A presses "Refresh prices". Needs PLAYWRIGHT_DIR (see course/versions.md).
import { createRequire } from "node:module";

const dir = process.env.PLAYWRIGHT_DIR ?? "playwright";
const { chromium } = createRequire(import.meta.url)(dir);
const base = "http://localhost:3181";
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
console.log(`browser: ${browser.version()}`);
const context = await browser.newContext();
const cookies = { tenant: "acme", session: "tok-ana" };
const named = Object.entries(cookies).map(([name, value]) => ({ name, value, url: base }));
await context.addCookies(named);

const a = await context.newPage();
const problems = [];
a.on("console", (m) => m.type() === "error" && problems.push(m.text()));
a.on("pageerror", (e) => problems.push(e.message));
const live = (page) => page.locator("[data-live-count]").getAttribute("data-live-count");
const server = (page) => page.locator("main > ul > li").count();
await a.goto(`${base}/catalog`, { waitUntil: "networkidle" });
console.log(`tab A before: live=${await live(a)} server=${await server(a)}`);

const b = await context.newPage();
await b.goto(`${base}/backoffice/publish`, { waitUntil: "networkidle" });
await b.fill("[name=sku]", "mug-03");
await b.fill("[name=name]", "Enamel mug");
await b.fill("[name=price]", "8.90");
await b.click("form button");
await b.waitForTimeout(1500);
console.log(`tab B now ${new URL(b.url()).pathname}`);

await a.click("text=Refresh prices");
await a.waitForSelector("[role=status]:has-text('Updated')");
console.log(`tab A after refresh: live=${await live(a)} server=${await server(a)}`);
console.log(`status: ${await a.locator("[role=status]").textContent()}`);
const rows = a.locator("[data-live-count] tr");
console.log(`last live row: ${(await rows.last().innerText()).replace("\t", " ")}`);
console.log(`console errors: ${problems.length}`);
await browser.close();
