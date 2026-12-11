// file: examples/3.6/clinic-app/browser-blank.mjs
// Mistake 6: submit each form in Chrome with JavaScript OFF and report what the POST
// answered and what the person sees afterwards.
import { base, browser, reset } from "./browser-lib.mjs";

const cases = [
  ["/blank/plain", "form", "no hole, no redirect"],
  ["/blank/hole", "#stay", "one hole, no redirect"],
  ["/blank/hole", "#redirect", "one hole, redirect() after the write"],
];
for (const [path, form, label] of cases) {
  await reset();
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  let answer = "";
  page.on("response", async (res) => {
    if (res.request().method() !== "POST") return;
    const body = await res.text().catch(() => "");
    answer = `POST ${res.status()}, <html> ${body.includes("<html")}`;
  });
  await page.goto(`${base}${path}`, { waitUntil: "networkidle" });
  await Promise.all([page.waitForNavigation(), page.click(`${form} button`)]);
  await page.waitForTimeout(500);
  const text = (await page.locator("body").innerText()).trim();
  console.log(`${label}: ${answer}; now ${new URL(page.url()).pathname};`
    + ` visible text ${JSON.stringify(text.replace(/\n+/g, " | "))}`);
  await context.close();
}
await browser.close();
