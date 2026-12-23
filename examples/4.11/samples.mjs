// file: examples/4.11/samples.mjs
// The ranges that the prose of Chapter 4.11 quotes where a number varies by machine or
// timing, computed from the saved sample files (each with its -run1 twin), so that the
// figures cannot drift from the samples. A template writes {{name}} ("97 and 98") or
// {{name:to}} (the same text); build-section.mjs and build-key.mjs call `fill`, which fails
// on an unknown name. A section that needs a range adds its extraction below.
// Usage (repository root): node examples/4.11/samples.mjs   (prints every range)
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const both = (base) =>
  [`${base}.txt`, `${base}-run1.txt`]
    .map((f) => readFileSync(`examples/4.11/${f}`, "utf8")).join("\n").split("\n");
export const grab = (lines, re) => lines.map((l) => re.exec(l)?.[1])
  .filter((x) => x !== undefined).map(Number);
const num = (n) => n.toLocaleString("en-US");
// Two saved runs are quoted as the two numbers ("5,148 and 5,168"), never as a range:
// the book says so once (Section 4.11.1). One distinct value prints once.
const span = (xs) => {
  if (xs.length === 0) throw new Error("no samples");
  const lo = Math.min(...xs);
  const hi = Math.max(...xs);
  if (lo === hi) return num(lo);
  if (xs.length !== 2) throw new Error(`expected two runs, got ${xs.length} samples`);
  return `${num(lo)} and ${num(hi)}`;
};

// A section that needs a range adds its extraction here: a name, and `grab` over
// `both("<base>-samples")` (the saved sample file and its -run1 twin) with a regex
// whose first group is the number. Example (a future section):
//   stopMs: grab(both("signal-samples"), /^stop (\d+) ms/),
const ranges = {
  cleanMs: grab(both("drain-http-samples"), /^drain\(\), ends took (\d+) ms/),
  forcedMs: grab(both("drain-http-samples"), /^drain\(\), never ends took (\d+) ms/),
  signalMs: grab(both("cluster-stop-samples"), /^signal stop took (\d+) ms/),
  noHandlerMs: grab(both("pid1-samples"), /^stop no handler (\d+) ms/),
  initMs: grab(both("pid1-samples"), /^stop no handler, --init (\d+) ms/),
  handlerMs: grab(both("pid1-samples"), /^stop handler (\d+) ms/),
  shellMs: grab(both("pid1-samples"), /^stop handler, shell form (\d+) ms/),
  stopHandlerMs: grab(both("healthcheck-samples"), /^stop handler (\d+) ms/),
  stopNoHandlerMs: grab(both("healthcheck-samples"), /^stop no handler (\d+) ms/),
  disconnectMs: grab(both("cluster-stop-samples"), /^disconnect stop took (\d+) ms/),
  labStopMs: grab(both("lab-b-demo-samples"), /^stop with handler (\d+) ms/),
  labOldMs: grab(both("lab-b-demo-samples"), /^stop serve\.mts (\d+) ms/),
  labInitMs: grab(both("lab-b-demo-samples"), /^stop serve\.mts, --init (\d+) ms/),
  stallStreak: grab(both("clinic-stall-samples"), /^timeout +200 ms: worst streak (\d+)/),
};

export function fill(text) {
  return text.replace(/\{\{(\w+)(:to)?\}\}/g, (_, name, to) => {
    if (!(name in ranges)) throw new Error(`unknown sample range {{${name}}}`);
    return span(ranges[name]);
  });
}

// Not `import.meta.main` (Stability 1, Section 4.9.12): compare the entry path.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const name of Object.keys(ranges)) {
    console.log(`${name}: ${span(ranges[name])} (${ranges[name].length} samples)`);
  }
}
