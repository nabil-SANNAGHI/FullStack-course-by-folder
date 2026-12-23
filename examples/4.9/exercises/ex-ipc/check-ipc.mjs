// file: examples/4.9/exercises/ex-ipc/check-ipc.mjs
// Usage (repository root): node examples/4.9/exercises/ex-ipc/check-ipc.mjs
// Solution: SOLUTION=1, same command (checks examples/4.9/solutions/ex-ipc).
import { readdir, readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

const here = import.meta.dirname;
const dir = process.env["SOLUTION"] === "1" ? `${here}/../../solutions/ex-ipc` : here;
const { diffIpc } = await import(pathToFileURL(`${dir}/diff-ipc.mts`).href);
setTimeout(() => {
  console.log("FAIL: timed out after 30 s");
  process.exit(1);
}, 30_000).unref();

let ok = true;
const test = (name, pass) => {
  console.log(`${pass ? "ok  " : "FAIL"} ${name}`);
  ok &&= pass;
};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
class Point {
  constructor(x) {
    this.x = x;
  }
}

const plain = { a: 1, b: "text", c: [1, 2, { d: 3 }], e: null };
const r1 = await diffIpc(plain);
test("plain data survives both modes", same(r1, { json: [], advanced: [] }));

const rich = {
  id: 7,
  at: new Date(0),
  nan: NaN,
  gone: undefined,
  tags: new Set(["a"]),
  map: new Map([[1, 2]]),
  point: new Point(1),
  name: "x",
};
const r2 = await diffIpc(rich);
test("json changes a Date, NaN, undefined, a Set, a Map and a class",
  same(r2.json, ["at", "nan", "gone", "tags", "map", "point"]));
test("advanced keeps all of them but the class instance",
  same(r2.advanced, ["point"]));
test("the keys keep the order of the value", r2.json[0] === "at");

const r3 = await diffIpc({ buf: Buffer.from("hi"), n: 1 });
test("a Buffer comes back as another type under json only",
  same(r3.json, ["buf"]) && same(r3.advanced, []));

const r4 = await diffIpc({});
test("an empty value changes nothing", same(r4, { json: [], advanced: [] }));

// Linux only: no echo-child.mts process may be left (a zombie does not count).
const left = [];
try {
  for (const name of await readdir("/proc")) {
    if (!/^\d+$/.test(name)) continue;
    const text = await readFile(`/proc/${name}/cmdline`, "utf8").catch(() => "");
    const stat = await readFile(`/proc/${name}/stat`, "utf8").catch(() => ") Z");
    const args = text.split("\0");
    const isNode = /node$/.test(args[0] ?? "");
    const isEcho = isNode && args.some((a) => a.endsWith("echo-child.mts"));
    if (isEcho && !stat.includes(") Z")) left.push(name);
  }
  test("no echo child is left running", left.length === 0);
} catch {
  console.log("skip no /proc here");
}

if (ok) console.log("PASS: both modes tried, the changed keys listed, children ended");
else {
  console.log("FAIL: fork twice; isDeepStrictEqual per key; kill the child");
  process.exitCode = 1;
}
