// file: examples/3.10/lh-summary.mjs
// Section 3.10.4: one line per Lighthouse JSON report, then the median and the range.
// Usage: node lh-summary.mjs <report.json>... [--detail | --brief]
// --detail lists the audits of the first report; --brief skips the per-run lines;
// --weight adds the total byte weight of each run (Section 3.10.11).
import { readFileSync } from "node:fs";

const detail = process.argv.includes("--detail");
const brief = process.argv.includes("--brief");
const weight = process.argv.includes("--weight");
const files = process.argv.slice(2).filter((f) => !f.startsWith("--"));
const reports = files.map((f) => JSON.parse(readFileSync(f, "utf8")));
const median = (xs) => [...xs].sort((a, b) => a - b)[xs.length >> 1];
const value = (r, id) => r.audits[id].numericValue;

const rows = reports.map((r) => ({
  score: r.categories.performance.score,
  lcp: Math.round(value(r, "largest-contentful-paint")),
  tbt: Math.round(value(r, "total-blocking-time")),
  cls: Number(value(r, "cumulative-layout-shift").toFixed(4)),
}));
const t = reports[0].configSettings;
const net = `rtt ${t.throttling.rttMs} ms, ${t.throttling.throughputKbps} kbps`;
const cpu = `CPU x${t.throttling.cpuSlowdownMultiplier}`;
console.log(`method ${t.throttlingMethod}: ${net}, ${cpu}`);
if (!brief) rows.forEach((x, i) => {
  const { score, lcp, tbt, cls } = x;
  console.log(`run ${i + 1}: score ${score} LCP ${lcp} ms TBT ${tbt} ms CLS ${cls}`);
});
for (const key of ["score", "lcp", "tbt", "cls"]) {
  const xs = rows.map((x) => x[key]);
  const range = `${Math.min(...xs)} to ${Math.max(...xs)}`;
  console.log(`${key}: median ${median(xs)}, range ${range}`);
}
if (weight) {
  const xs = reports.map((r) => Math.round(value(r, "total-byte-weight")));
  console.log(`weight: ${xs.join(", ")} bytes, median ${median(xs)}`);
}
if (detail) {
  const r = reports[0];
  const b = r.environment.benchmarkIndex;
  console.log(`benchmarkIndex ${b}, runWarnings ${r.runWarnings.length}`);
  for (const [id, a] of Object.entries(r.audits)) {
    if (a.score !== null && a.score < 0.9) {
      console.log(`audit ${id}: ${a.score} (${a.scoreDisplayMode})`);
    }
  }
  for (const item of r.audits["bf-cache"].details.items) {
    console.log(`bf-cache reason: ${item.protocolReason}`);
  }
  const list = r.audits["lcp-discovery-insight"].details.items[0].items;
  for (const [k, v] of Object.entries(list)) {
    console.log(`lcp-discovery ${k}: ${v.value}`);
  }
}
