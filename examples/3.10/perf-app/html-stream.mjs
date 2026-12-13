// file: examples/3.10/perf-app/html-stream.mjs
// Section 3.10.5: reads one page's HTML as it arrives and reports, for each marker,
// the chunk it first appeared in. Usage: node html-stream.mjs <url>
// (the markers are those of the product page: heading, hero preload, fallback, data).
const [url] = process.argv.slice(2);
const markers = [
  "<h1>Green tea</h1>",
  'rel="preload" as="image"',
  'data-availability="loading"',
  "In stock",
];
const res = await fetch(url);
const reader = res.body.getReader();
const decoder = new TextDecoder();
const first = new Map();
let seen = "";
let bytes = 0;
let n = 0;
const t0 = performance.now();
for (;;) {
  const { done, value } = await reader.read();
  if (done) break;
  n += 1;
  bytes += value.length;
  seen += decoder.decode(value, { stream: true });
  for (const m of markers) {
    if (!first.has(m) && seen.includes(m)) {
      first.set(m, { chunk: n, ms: Math.round(performance.now() - t0) });
    }
  }
}
console.log(`status ${res.status}, ${bytes} bytes in ${n} chunks`);
for (const m of markers) {
  const f = first.get(m);
  console.log(f ? `chunk ${f.chunk}, ${f.ms} ms: ${m}` : `never: ${m}`);
}
