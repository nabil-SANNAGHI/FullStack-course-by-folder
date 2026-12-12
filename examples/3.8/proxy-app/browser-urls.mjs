// file: examples/3.8/proxy-app/browser-urls.mjs
// Section 3.8.4: real Chrome visits three URLs and prints the address bar afterwards.
// Needs PLAYWRIGHT_DIR (see course/versions.md); usage: node browser-urls.mjs <port>
import { createRequire } from "node:module";

const dir = process.env.PLAYWRIGHT_DIR ?? "playwright";
const { chromium } = createRequire(import.meta.url)(dir);
const base = `http://localhost:${process.argv[2]}`;
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "/usr/bin/google-chrome",
});
console.log(`browser: ${browser.version()}`);
for (const path of process.argv.slice(3)) {
  const page = await browser.newPage();
  try {
    await page.goto(`${base}${path}`);
    const heading = await page.textContent("h1");
    console.log(`${path} -> ${new URL(page.url()).pathname} shows "${heading}"`);
  } catch (error) {
    console.log(`${path} -> ${String(error).split("\n")[0]}`);
  }
  await page.close();
}
await browser.close();
