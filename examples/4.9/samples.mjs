// file: examples/4.9/samples.mjs
// The ranges that the prose of Sections 4.9.9, 4.9.10 and 4.9.16 quotes, computed from
// the saved sample files (each with its -run1 twin), so that the figures cannot drift
// from the samples. A template writes {{name}} ("97-98") or {{name:to}} ("97 to 98");
// build-section.mjs and build-key.mjs call `fill`, which fails on an unknown name.
// Usage (repository root): node examples/4.9/samples.mjs   (prints every range)
import { readFileSync } from "node:fs";

const both = (base) =>
  [`${base}.txt`, `${base}-run1.txt`].map((f) => readFileSync(`examples/4.9/${f}`, "utf8"))
    .join("\n").split("\n");
const num = (n) => n.toLocaleString("en-US");
const span = (xs, sep) => {
  if (xs.length === 0) throw new Error("no samples");
  const lo = Math.min(...xs);
  const hi = Math.max(...xs);
  return lo === hi ? num(lo) : `${num(lo)}${sep}${num(hi)}`;
};

const ranges = {};
const cpuIo = both("scale-cpu-io-samples");
for (const route of ["cpu", "io"]) {
  const all = [];
  for (const workers of [1, 2, 4, 8]) {
    const found = cpuIo.map((l) =>
      new RegExp(`^/${route} workers ${workers}, rps (\\d+),`).exec(l)?.[1])
      .filter((x) => x !== undefined).map(Number);
    ranges[`${route}${workers}`] = found;
    all.push(...found);
  }
  ranges[`${route}all`] = all;
}
const memory = both("scale-memory-samples");
const grab = (lines, re) => lines.map((l) => re.exec(l)?.[1])
  .filter((x) => x !== undefined).map(Number);
ranges.workerMib = grab(memory, /^worker \d+ (\d+) MiB/);
ranges.primaryMib = grab(memory, /^primary (\d+) MiB/);
const start = both("start-cost-samples");
ranges.threadMs = grab(start, /^worker thread: (\d+) ms/);
ranges.threadMib = grab(start, /^worker thread: \d+ ms, \+(\d+) MiB/);
ranges.childMs = grab(start, /^forked child: +(\d+) ms/);
ranges.childMib = grab(start, /^forked child: +\d+ ms, (\d+) MiB/);

export function fill(text) {
  return text.replace(/\{\{(\w+)(:to)?\}\}/g, (_, name, to) => {
    if (!(name in ranges)) throw new Error(`unknown sample range {{${name}}}`);
    return span(ranges[name], to ? " to " : "-");
  });
}

if (import.meta.main) {
  for (const name of Object.keys(ranges)) {
    console.log(`${name}: ${span(ranges[name], "-")} (${ranges[name].length} samples)`);
  }
}
