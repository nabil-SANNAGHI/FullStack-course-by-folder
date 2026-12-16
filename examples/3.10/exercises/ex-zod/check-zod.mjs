// file: examples/3.10/exercises/ex-zod/check-zod.mjs
// Prints how many of the scripts /backoffice/publish names contain "ZodError".
// Usage: node check-zod.mjs <base url> <perf-app folder>   (sends a well-formed cookie)
import { readFileSync } from "node:fs";

const [base, app] = process.argv.slice(2);
const res = await fetch(`${base}/backoffice/publish`, {
  headers: { cookie: "session=abc" },
});
const html = await res.text();
const srcs = new Set(
  [...html.matchAll(/src="(\/_next\/static\/[^"?]+\.js)/g)].map((m) => m[1]),
);
let withZod = 0;
let bytes = 0;
for (const src of srcs) {
  const text = readFileSync(`${app}/.next/${src.slice("/_next/".length)}`, "utf8");
  bytes += text.length;
  if (text.includes("ZodError")) withZod += 1;
}
const found = `${withZod} with ZodError`;
console.log(`status ${res.status}: ${srcs.size} scripts, ${bytes} bytes, ${found}`);
