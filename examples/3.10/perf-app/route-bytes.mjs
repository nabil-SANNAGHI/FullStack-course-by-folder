// file: examples/3.10/perf-app/route-bytes.mjs
// Section 3.10.3: the script files one route's HTML names, summed from .next/static
// (raw bytes and gzip -c bytes). Usage: node route-bytes.mjs <base url> <path>...
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const [base, ...paths] = process.argv.slice(2);
for (const path of paths) {
  const html = await (await fetch(base + path)).text();
  const srcs = new Set(
    [...html.matchAll(/src="(\/_next\/static\/[^"?]+\.js)/g)].map((m) => m[1]),
  );
  let raw = 0;
  let gz = 0;
  for (const src of srcs) {
    const file = readFileSync(`.next/${src.slice("/_next/".length)}`);
    raw += file.length;
    gz += gzipSync(file).length;
  }
  console.log(`${path}: ${srcs.size} scripts, ${raw} raw, ${gz} gzip`);
}
