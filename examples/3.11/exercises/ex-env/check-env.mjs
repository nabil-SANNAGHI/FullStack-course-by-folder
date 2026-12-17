// file: examples/3.11/exercises/ex-env/check-env.mjs
// Usage: node check-env.mjs <base-url> <expected-value>
// Fetches /ex-env and compares the greeting line of the HTML response with the
// value the server was started with (not the one the build saw).
const [base, expected] = process.argv.slice(2);
if (!base || !expected) {
  console.error("usage: node check-env.mjs <base-url> <expected-value>");
  process.exit(2);
}
const html = await (await fetch(`${base}/ex-env`)).text();
const found = [...html.replaceAll("<!-- -->", "").matchAll(/<p>greeting: ([^<]*)<\/p>/g)];
// A fallback line ("waiting") may come first; the last other line is the page's value.
const values = found.map((m) => m[1] ?? "").filter((v) => v !== "waiting");
const line = values.at(-1) ?? "(none)";
console.log(`page says: ${line}`);
const ok = line === expected;
console.log(ok ? "PASS: read per request" : `FAIL: wanted ${expected}`);
process.exit(ok ? 0 : 1);
