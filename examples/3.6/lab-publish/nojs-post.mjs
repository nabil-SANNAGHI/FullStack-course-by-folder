// file: examples/3.6/lab-publish/nojs-post.mjs
// Section 3.6.11 experiment: what does the no-JavaScript form POST answer?
// Usage: node nojs-post.mjs <path>; server on http://localhost:3191 (see probe-blank.sh).
import { createRequire } from "node:module";

const dir = process.env.PLAYWRIGHT_DIR ?? "playwright";
const { chromium } = createRequire(import.meta.url)(dir);
const base = "http://localhost:3191";
const path = process.argv[2] ?? "/catalog";
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
const context = await browser.newContext({ javaScriptEnabled: false });
const cookies = { tenant: "acme", session: "tok-ana" };
await context.addCookies(
  Object.entries(cookies).map(([name, value]) => ({ name, value, url: base })),
);
const page = await context.newPage();
let body = "";
let line = "";
page.on("response", async (res) => {
  if (res.request().method() !== "POST") return;
  body = await res.text();
  line = `POST ${res.status()}, ${body.length} bytes`;
});
await page.goto(`${base}${path}`, { waitUntil: "networkidle" });
await page.selectOption("[name=sku]", "cup-02");
await Promise.all([page.waitForNavigation(), page.click("form button")]);
await page.waitForTimeout(500);
const visible = (await page.locator("body").innerText()).trim().length;
console.log(`${line}; <html> ${body.includes("<html")}; visible chars ${visible}`);
await browser.close();
