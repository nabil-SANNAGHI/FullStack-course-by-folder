// file: examples/3.6/actions-app/browser-outcomes.mjs
// Drives real Chrome against http://localhost:3181 with JavaScript on and off and
// reports what each action outcome does. Point PLAYWRIGHT_DIR at a Playwright copy.
import { createRequire } from "node:module";

const dir = process.env.PLAYWRIGHT_DIR ?? "playwright";
const { chromium } = createRequire(import.meta.url)(dir);
const chrome = process.env.CHROME ?? "/usr/bin/google-chrome";
const base = "http://localhost:3181";
const browser = await chromium.launch({ executablePath: chrome });
console.log(`browser: ${browser.version()}`);

// Wraps one long line at word boundaries so no pasted line passes 90 characters.
function wrap(line) {
  const out = [];
  let current = "  ";
  for (const word of line.split(" ")) {
    if (current.length + word.length > 86) {
      out.push(current);
      current = "    ";
    }
    current += (current.trim() === "" ? "" : " ") + word;
  }
  out.push(current);
  return out.join("\n");
}

async function run(javaScriptEnabled, title, path, form, sku) {
  const context = await browser.newContext({ javaScriptEnabled });
  const page = await context.newPage();
  const seen = [];
  page.on("response", (res) => {
    const req = res.request();
    if (req.method() !== "POST") return;
    const kind = req.headers()["next-action"] ? "fetch" : req.resourceType();
    const h = res.headers();
    const extra = h["location"] ?? h["x-action-redirect"] ?? h["content-type"];
    seen.push(`POST ${kind} ${res.status()} (${extra})`);
  });
  await page.goto(base + path, { waitUntil: "networkidle" });
  const before = javaScriptEnabled ? await page.evaluate(() => history.length) : 0;
  if (javaScriptEnabled) await page.evaluate(() => { window.marker = 1; });
  if (sku !== undefined) await page.fill(`#${form} input[name=sku]`, sku);
  await page.click(`#${form} button`, { noWaitAfter: true });
  await page.waitForTimeout(1500);
  const where = new URL(page.url()).pathname;
  console.log(`JavaScript ${javaScriptEnabled ? "on" : "off"}, ${title}`);
  console.log(`  ${seen.join("; ")}`);
  if (javaScriptEnabled) {
    const same = await page.evaluate(() => window.marker === 1);
    const added = (await page.evaluate(() => history.length)) - before;
    console.log(`  now ${where}, same document ${same}, history entries added ${added}`);
  } else {
    console.log(`  now ${where}`);
  }
  const text = (await page.locator("body").innerText()).replace(/\s*\n\s*/g, " | ");
  const shown = text.replace(/^.*Orders: [o0-9 -]*\| /, "");
  console.log(wrap(`shows: ${shown}`));
  await context.close();
}

for (const js of [true, false]) {
  await run(js, "typed form, SKU empty", "/outcomes/typed", "place", "");
  await run(js, "typed form, SKU FAIL", "/outcomes/typed", "place", "FAIL");
  await run(js, "typed form, SKU MUG-05", "/outcomes/typed", "place", "MUG-05");
  await run(js, "redirect inside try", "/outcomes/typed", "trapped");
  await run(js, "refusal returned", "/outcomes/typed", "refuse");
  await run(js, "notFound() in the action", "/outcomes", "missing");
  await run(js, "action throws", "/outcomes", "boom");
}
await browser.close();
