// file: examples/3.11/exercises/ex-cache/check-cache.mjs
// Usage: node check-cache.mjs <base-url>
// Three requests to /api/stamp; prints each stamp and how many different ones came.
const base = process.argv[2];
if (!base) {
  console.error("usage: node check-cache.mjs <base-url>");
  process.exit(2);
}
const stamps = [];
for (let i = 1; i <= 3; i++) {
  const body = await (await fetch(`${base}/api/stamp`)).json();
  stamps.push(String(body.stamp));
  console.log(`request ${i}: ${stamps[i - 1]}`);
}
console.log(`different stamps: ${new Set(stamps).size}`);
