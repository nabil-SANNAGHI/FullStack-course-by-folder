// file: examples/4.10/samples.mjs
// The ranges that the prose of Chapter 4.10 quotes where a number varies by machine or
// timing, computed from the saved sample files (each with its -run1 twin), so that the
// figures cannot drift from the samples. A template writes {{name}} ("97-98") or
// {{name:to}} ("97 to 98"); build-section.mjs and build-key.mjs call `fill`, which fails
// on an unknown name. A section that needs a range adds its extraction below.
// Usage (repository root): node examples/4.10/samples.mjs   (prints every range)
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const both = (base) =>
  [`${base}.txt`, `${base}-run1.txt`]
    .map((f) => readFileSync(`examples/4.10/${f}`, "utf8")).join("\n").split("\n");
export const grab = (lines, re) => lines.map((l) => re.exec(l)?.[1])
  .filter((x) => x !== undefined).map(Number);
const num = (n) => n.toLocaleString("en-US");
const span = (xs, sep) => {
  if (xs.length === 0) throw new Error("no samples");
  const lo = Math.min(...xs);
  const hi = Math.max(...xs);
  return lo === hi ? num(lo) : `${num(lo)}${sep}${num(hi)}`;
};

// Read times of leak-shapes-snapshots-samples*.txt: the line after "<shape>:".
const shapeMs = (keep) => both("leak-shapes-snapshots-samples").flatMap((l, i, all) => {
  const shape = /^(\w+): child exit/.exec(all[i - 1] ?? "")?.[1];
  const ms = /files in (\d+) ms/.exec(l)?.[1];
  return ms !== undefined && shape !== undefined && keep(shape) ? [Number(ms)] : [];
});

const ranges = {
  timerReadMs: shapeMs((shape) => shape === "timer"),
  otherReadMs: shapeMs((shape) => shape !== "timer"),
  limitGap: grab(both("heap-limit-samples"), /minus flag (\d+)/),
  defaultLimit: grab(both("heap-limit-samples"), /no flag: limit (\d+) MiB/),
  scavenges: grab(both("trace-gc-samples"), /Scavenge=(\d+)/),
  gcEntries: grab(both("gc-observer-samples"), /^entries (\d+):/),
  fixedFloor: grab(both("gc-floor-samples"), /^\s+\d+\s+\S+\s+(\S+)\s+\S+\s+\S+$/),
  leakyFirst: grab(both("gc-floor-samples"), /^\s+1\s+(?:\S+\s+){3}(\S+)$/),
  checksumHits: grab(both("cpu-reader-samples"), /^checksum\s+(\d+)\s/),
  checksumMs: grab(both("cpu-reader-samples"), /^checksum\s+\d+\s+(\d+)\s/),
  timerifyP99: grab(both("timerify-samples"), /p99 (\d+) ns/),
  asyncMean: grab(both("timerify-samples"), /async: mean ([\d.]+) ms/),
  heapBefore: grab(both("marks-samples"), /heapUsed (\d+) ->/),
  heapAfter: grab(both("marks-samples"), /-> (\d+) MiB/),
  snapBytes: grab(both("snapshot-signal-samples"), /^file bytes (\d+)/),
  snapGap: grab(both("snapshot-signal-samples"), /^longest timer gap (\d+) ms/),
  snapRatio: grab(both("snapshot-signal-samples"), /^VmHWM after.* = ([\d.]+)/),
  readShallow: grab(both("snapshot-three-samples"), /snapshot 3: shallow (\d+)/),
  readRetained: grab(both("snapshot-three-samples"), /snapshot 3: shallow \d+ retained (\d+)/),
  readMs: grab(both("snapshot-three-samples"), /summarised three files in (\d+) ms/),
  bigger48: grab(both("bigger-heap-samples"), /flag 48: last count (\d+)/),
  bigger96: grab(both("bigger-heap-samples"), /flag 96: last count (\d+)/),
  reportMs: grab(both("report-samples"), /^default: getReport\(\) took ([\d.]+) ms/),
  reportWriteMs: grab(both("report-samples"), /^default: .*writeReport\(\) ([\d.]+) ms/),
  oldTimerMs: grab(both("lab-b-reader-speed-samples"), /timer 600: old (\d+) ms/),
  labTimerMs: grab(both("lab-b-reader-speed-samples"), /timer 600: old \d+ ms, lab (\d+) ms/),
  leakyLast: grab(both("gc-floor-samples"), /^\s+10\s+(?:\S+\s+){3}(\S+)$/),
};

export function fill(text) {
  return text.replace(/\{\{(\w+)(:to)?\}\}/g, (_, name, to) => {
    if (!(name in ranges)) throw new Error(`unknown sample range {{${name}}}`);
    return span(ranges[name], to ? " to " : "-");
  });
}

// Not `import.meta.main` (Stability 1, Section 4.9.12): compare the entry path.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const name of Object.keys(ranges)) {
    console.log(`${name}: ${span(ranges[name], "-")} (${ranges[name].length} samples)`);
  }
}
