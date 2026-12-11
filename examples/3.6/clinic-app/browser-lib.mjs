// file: examples/3.6/clinic-app/browser-lib.mjs
// Shared by the browser-*.mjs probes of Section 3.6.12. Point PLAYWRIGHT_DIR at a
// Playwright copy; CHROME overrides the browser path.
import { createRequire } from "node:module";

const dir = process.env.PLAYWRIGHT_DIR ?? "playwright";
const { chromium } = createRequire(import.meta.url)(dir);
export const base = "http://localhost:3200";
export const browser = await chromium.launch({
  executablePath: process.env.CHROME ?? "/usr/bin/google-chrome",
});
console.log(`browser: ${browser.version()}`);

export async function serverState() {
  return (await fetch(`${base}/api/state`)).json();
}
export async function reset() {
  await fetch(`${base}/api/reset`, { method: "POST" });
}
