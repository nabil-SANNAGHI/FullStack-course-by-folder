// file: examples/5.10/samples.mjs
// The ranges that the prose of Chapter 5.10 quotes where a number varies by machine or
// timing, computed from the saved sample files (each with its -run1 twin), so that the
// figures cannot drift from the samples. A template writes {{name}} ("97 and 98") or
// {{name:to}} (the same text); build-section.mjs and build-key.mjs call `fill`, which fails
// on an unknown name. A section that needs a range adds its extraction below.
// Usage (repository root): node examples/5.10/samples.mjs   (prints every range)
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const both = (base) =>
  [`${base}.txt`, `${base}-run1.txt`]
    .map((f) => readFileSync(`examples/5.10/${f}`, "utf8")).join("\n").split("\n");
export const grab = (lines, re) => lines.map((l) => re.exec(l)?.[1])
  .filter((x) => x !== undefined).map(Number);
const num = (n) => n.toLocaleString("en-US");
// Two saved runs are quoted as the two numbers ("5,148 and 5,168"), never as a range:
// the book says so once (Section 5.10.1). One distinct value prints once.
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
const cost = (name) => grab(both("request-cost-samples"),
  new RegExp(`^${name.replace(/[+]/g, "\\$&")}: server CPU (\\d+) us/request`));
const client = (name) => grab(both("request-cost-samples"),
  new RegExp(`^${name.replace(/[+]/g, "\\$&")}: .* client throughput (\\d+)/s`));
const startup = (re) => grab(both("startup-cost-samples"), re).map(Math.round);
const boot = (n) => startup(new RegExp(`^boot ${n} providers: ([\\d.]+) ms`));
const imported = (name) => startup(new RegExp(`^import ${name}: ([\\d.]+) ms`));
const shareOf = (name) => startup(new RegExp(`^profile shares %: .*${name} (\\d+)`));
const ranges = {
  cpuHttp: cost("node:http"),
  cpuExpress: cost("express"),
  cpuFastify: cost("fastify"),
  cpuNestExpress: cost("nest+express"),
  cpuNestExpressPipe: cost("nest+express+pipeline"),
  cpuNestFastify: cost("nest+fastify"),
  cpuNestFastifyPipe: cost("nest+fastify+pipeline"),
  tpHttp: client("node:http"),
  tpNestFastifyPipe: client("nest+fastify+pipeline"),
  boot10: boot(10),
  boot100: boot(100),
  boot1000: boot(1000),
  boot3000: boot(3000),
  importExpress: imported("express"),
  importFastify: imported("fastify"),
  shareInternals: shareOf("node internals"),
  shareCore: shareOf("@nestjs/core"),
  shareCommon: shareOf("@nestjs/common"),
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
