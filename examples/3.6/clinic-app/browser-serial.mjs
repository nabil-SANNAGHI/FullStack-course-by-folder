// file: examples/3.6/clinic-app/browser-serial.mjs
// Mistake 7: call three actions from a Client Component in Chrome with JavaScript on.
import { base, browser } from "./browser-lib.mjs";

const page = await (await browser.newContext()).newPage();
await page.goto(`${base}/serial`, { waitUntil: "networkidle" });
for (const name of ["okValue", "badFunction", "badClass"]) {
  await page.click(`#${name}`);
  await page.waitForTimeout(800);
  console.log((await page.locator("#result").innerText()).trim());
}
await browser.close();
