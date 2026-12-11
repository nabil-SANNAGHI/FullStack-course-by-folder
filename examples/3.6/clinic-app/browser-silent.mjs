// file: examples/3.6/clinic-app/browser-silent.mjs
// Mistake 1: click each button in Chrome with JavaScript on; compare the page, the
// reloaded page and the server's own state.
import { base, browser, serverState } from "./browser-lib.mjs";

const context = await browser.newContext();
const page = await context.newPage();
await page.goto(`${base}/silent`, { waitUntil: "networkidle" });
const price = async () => (await page.locator("#price").innerText()).trim();
console.log(`page at load: ${await price()}`);
for (const form of ["broken", "fixed"]) {
  await page.click(`#${form} button`);
  await page.waitForTimeout(800);
  const after = await price();
  await page.reload({ waitUntil: "networkidle" });
  const state = await serverState();
  console.log(`${form}: page after click ${after}; after reload ${await price()};`
    + ` server price ${state.price}`);
}
await browser.close();
