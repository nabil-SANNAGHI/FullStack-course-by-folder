// file: examples/3.6/clinic-app/browser-double.mjs
// Mistake 3: double-click each form's button in Chrome with JavaScript on, then ask
// the server how many orders exist. Each form starts from an empty store.
import { base, browser, reset, serverState } from "./browser-lib.mjs";

for (const form of ["naive", "pending", "once"]) {
  await reset();
  const page = await (await browser.newContext()).newPage();
  const posts = [];
  page.on("request", (req) => {
    if (req.method() === "POST") posts.push(req.postData() ?? "");
  });
  await page.goto(`${base}/double`, { waitUntil: "networkidle" });
  await page.waitForTimeout(300);
  await page.locator(`#${form} button`).dblclick();
  await page.waitForTimeout(1500);
  const ids = posts.map((body) => /requestId[\s\S]*?\r\n\r\n([0-9a-f-]{36})/.exec(body)?.[1]);
  const shown = ids.every((id) => id === undefined) ? "" : `; request ids ${ids.length
    } sent, ${new Set(ids).size} distinct`;
  console.log(`${form}: ${posts.length} POST(s) sent; orders ${
    JSON.stringify((await serverState()).orders)}${shown}`);
}
await browser.close();
