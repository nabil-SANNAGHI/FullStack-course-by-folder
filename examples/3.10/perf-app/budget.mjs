// file: examples/3.10/perf-app/budget.mjs
// Section 3.10.4: a performance budget as a test. Sums the raw bytes of the script
// files one route's HTML names (from .next/static) and exits 1 above the limit.
// Usage: node budget.mjs <base url> <path> <limit in bytes>
import { readFileSync } from "node:fs";

const [base, path, limitArg] = process.argv.slice(2);
const limit = Number(limitArg);
const html = await (await fetch(base + path)).text();
const srcs = new Set(
  [...html.matchAll(/src="(\/_next\/static\/[^"?]+\.js)/g)].map((m) => m[1]),
);
let total = 0;
for (const src of srcs) total += readFileSync(`.next/${src.slice(7)}`).length;
const verdict = total <= limit ? "within" : "OVER";
console.log(`${path}: ${total} bytes, budget ${limit}: ${verdict}`);
process.exit(total <= limit ? 0 : 1);
