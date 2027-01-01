// file: examples/5.10/exercises/equivalence-driver.mjs
// Usage: node equivalence-driver.mjs split|profile|profile-node|peer|peer-short <module>
// Section 5.10.14: runs 300 seeded random inputs against a solution and prints one line
// per input. probe-exercise-survivors.sh runs it on the solution and on a survivor and
// compares the two outputs: identical lines mean no input told them apart. `profile-node`
// adds a url that starts with `node:` and holds a package folder; `peer-short` adds
// versions of fewer than three parts.
const [kind, file] = process.argv.slice(2);
const mod = await import(file);
let seed = 12345;
const next = (n) => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return Math.floor((seed / 2147483648) * n);
};
const pick = (list) => list[next(list.length)];
const text = (value) => JSON.stringify(value, (_, v) => (v === undefined ? "undefined" : v));

function splitRun() {
  const pool = ["Shop", "Error: x\n    at pay (o:1:1)", "look at this", "a\nat b", "", "two\nlines",
    1, null, undefined, { a: 1 }, [2], true];
  const params = Array.from({ length: next(6) }, () => pick(pool));
  const before = text(params);
  const got = mod.split(params);
  return `${text(got)} input ${before === text(params) ? "kept" : "CHANGED"}`;
}

function profileRun(withNodeUrl) {
  const urls = ["file:///app/node_modules/zod/a.js", "file:///app/node_modules/@nestjs/core/b.js",
    "file:///app/node_modules/pino/c.js", "node:internal/x", "", "file:///app/src/main.mjs",
    "file:///app/src/node_modules/x.mjs", "x", ...(withNodeUrl ? ["node:node_modules/a/b.js"] : [])];
  const nodes = urls.map((url, i) => ({ id: i + 1, callFrame: { url } }));
  const samples = Array.from({ length: next(12) }, () => 1 + next(urls.length + 1));
  const timeDeltas = samples.map(() => 1 + next(3)); // small, so that times tie
  return text(mod.selfTime({ nodes, samples, timeDeltas }))
    + ` culprit ${mod.culprit({ nodes, samples, timeDeltas })}`;
}

function peerRun(short) {
  const ranges = ["^11.0.0", "~12.8.0", ">=6.0.0", "<7.0.0", ">=6.0.0 <7.0.0", "^11.0.0 || ^12.0.0",
    "6.0.3", "^0.0.0".replace("0", "1"), ">=1.2.0 <1.4.0", ">=1.2.1"];
  const bases = ["11.0.0", "12.8.0", "6.0.0", "7.0.0", "6.0.3", "1.2.0", "1.4.0", "1.2.1"];
  const part = () => next(14);
  const version = () => {
    if (next(3) === 0) { // a version that is a base: the edges
      const base = pick(bases).split(".");
      return base.slice(0, short ? 1 + next(3) : 3).join(".");
    }
    const parts = [part(), part(), part()];
    return (short ? parts.slice(0, 1 + next(3)) : parts).join(".");
  };
  const range = pick(ranges);
  const v = version();
  return `${range} ${v} ${mod.satisfies(range, v)}`;
}

const lines = [];
for (let i = 0; i < 300; i++) {
  try {
    lines.push(kind === "split" ? splitRun()
      : kind === "profile" ? profileRun(false)
      : kind === "profile-node" ? profileRun(true)
      : peerRun(kind === "peer-short"));
  } catch (error) { lines.push(`threw ${error.name}`); }
}
console.log(lines.join("\n"));
