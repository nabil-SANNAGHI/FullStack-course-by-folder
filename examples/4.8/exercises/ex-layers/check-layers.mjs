// file: examples/4.8/exercises/ex-layers/check-layers.mjs
// Usage (repository root): node examples/4.8/exercises/ex-layers/check-layers.mjs
// Solution: SOLUTION=1, same command (checks examples/4.8/solutions/ex-layers).
import { pathToFileURL } from "node:url";

const here = import.meta.dirname;
const dir = process.env["SOLUTION"] === "1" ? `${here}/../../solutions/ex-layers` : here;
const { layerEnv } = await import(pathToFileURL(`${dir}/layers.mts`).href);
setTimeout(() => {
  console.log("FAIL: timed out after 30 s");
  process.exit(1);
}, 30_000).unref();

let ok = true;
const test = (name, pass) => {
  console.log(`${pass ? "ok  " : "FAIL"} ${name}`);
  ok &&= pass;
};
const same = (a, b) => JSON.stringify(sorted(a)) === JSON.stringify(sorted(b));
const sorted = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) =>
  a < b ? -1 : 1));

const file = "PORT=4000\nA=from-file\nEMPTY=x\nDUP=1\nDUP=2\nONLYFILE=f";
const env = { PORT: "9000", A: undefined, EMPTY: "", ONLYENV: "e", B: "env" };
const flags = { PORT: "1", B: undefined, ONLYFLAG: "g" };
const frozen = Object.freeze({ ...env });
const got = layerEnv(file, frozen, Object.freeze({ ...flags }));

test("values: flag beats env beats file",
  same(got.values, { PORT: "1", A: "from-file", EMPTY: "", DUP: "2",
    ONLYFILE: "f", ONLYENV: "e", B: "env", ONLYFLAG: "g" }));
test("source: the layer that won each name",
  same(got.source, { PORT: "flag", A: "file", EMPTY: "env", DUP: "file",
    ONLYFILE: "file", ONLYENV: "env", B: "env", ONLYFLAG: "flag" }));
test("an undefined value is not set, so it hides nothing",
  got.values["A"] === "from-file");
test("an empty string is set, so it beats the file", got.values["EMPTY"] === "");
test("a name in no layer is absent", !("NOPE" in got.values) && !("NOPE" in got.source));

const none = layerEnv("", {}, {});
test("no layers: nothing set", same(none.values, {}) && same(none.source, {}));
const only = layerEnv("X=1", {}, {});
test("a file alone wins its own names",
  only.values["X"] === "1" && only.source["X"] === "file");
test("the inputs are left unchanged", same(frozen, env));

if (ok) console.log("PASS: flag over env over file, with the winning layer named");
else {
  console.log("FAIL: apply file, env, flag in turn; skip undefined; record the layer");
  process.exitCode = 1;
}
