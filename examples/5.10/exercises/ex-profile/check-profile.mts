// file: examples/5.10/exercises/ex-profile/check-profile.mts
// Usage: see run-all.sh. SOLUTION=1 checks solutions/ex-profile.
import { finish, load, test } from "../harness.mts";

type Exercise = typeof import("./profile.mts");
const { culprit, selfTime } = await load<Exercise>(import.meta.dirname, "profile.mts");

const URLS = [
  "file:///app/node_modules/zod/lib/index.js", // 1
  "file:///app/node_modules/@nestjs/core/injector.js", // 2
  "node:internal/modules/esm/loader", // 3
  "", // 4
  "file:///app/src/main.mjs", // 5
  "file:///app/node_modules/pino/pino.js", // 6
  "file:///app/node_modules/Zebra/z.js", // 7
  "file:///app/src/node_modules/x.mjs", // 8
  "x", // 9
  "nodeapp/main.mjs", // 10
  "file:///app/src/node:thing.mjs", // 11
];
const nodes = URLS.map((url, i) => ({ id: i + 1, callFrame: { url } }));
const profile = (samples: number[], timeDeltas: number[]) =>
  ({ nodes, samples, timeDeltas });
const show = (rows: [string, number][]): string =>
  rows.map(([name, time]) => `${name}=${time}`).join(", ");

await test("a package, a scoped package, and the three other buckets", () =>
  show(selfTime(profile([1, 2, 3, 4, 5], [10, 20, 30, 40, 50]))) ===
    "this program=50, (native, gc, idle)=40, node internals=30, @nestjs/core=20, zod=10");

await test("the time of samples in one package adds up", () =>
  show(selfTime(profile([1, 6, 1], [5, 7, 8]))) === "zod=13, pino=7");

await test("a scoped package is two segments, not one", () =>
  show(selfTime(profile([2], [9]))) === "@nestjs/core=9");

await test("equal times are ordered by name", () =>
  show(selfTime(profile([6, 1, 5], [4, 4, 4]))) === "pino=4, this program=4, zod=4");

await test("a sample with no node counts as native", () =>
  show(selfTime(profile([99, 4], [3, 4]))) === "(native, gc, idle)=7");

await test("equal times are ordered by code unit, so Zebra comes before pino", () =>
  show(selfTime(profile([6, 7], [4, 4]))) === "Zebra=4, pino=4");

await test("a sample without a delta adds nothing", () =>
  show(selfTime(profile([1, 1], [5]))) === "zod=5");

await test("a file in node_modules, with no package folder, is this program", () =>
  show(selfTime(profile([8], [5]))) === "this program=5");

await test("other urls are this program: short, or with node only inside", () =>
  show(selfTime(profile([9, 10, 11], [1, 2, 3]))) === "this program=6");

await test("no samples: an empty list", () => selfTime(profile([], [])).length === 0);

await test("the culprit skips node internals, native time and this program", () =>
  culprit(profile([4, 4, 3, 5, 5, 2, 1], [90, 90, 90, 90, 90, 20, 10]))
    === "@nestjs/core");

await test("the culprit is the package with the most self time", () =>
  culprit(profile([1, 2, 6], [10, 5, 30])) === "pino");

await test("no package: no culprit", () =>
  culprit(profile([3, 4, 5], [1, 2, 3])) === undefined);

await test("node_modules without a slash after it is not a package", () => {
  const url = "file:///app/src/node_modules.mjs";
  const odd = { nodes: [{ id: 1, callFrame: { url } }], samples: [1], timeDeltas: [5] };
  return show(selfTime(odd)) === "this program=5";
});

finish("the self time by package, and the package to blame",
  "ex-profile: the self time of a cpu profile by package, and the culprit");
