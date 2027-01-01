// file: examples/5.10/lab-a-survivor-probe.mjs
// The inputs that probe-lab-a-survivors.sh runs against the compiled application of a
// scratch copy (SCRATCH, the folder that holds api-nest/dist) and prints as `name: value`
// lines: one line per observation, so a mutant that behaves like the original prints the
// same lines. Each observation is an input that the tests of Lab A do not use: `split`
// with no string and with one plain string, a real V8 stack, a "stack" line that is not
// indented, and the raw text of a row written with no context. Adapted from
// examples/5.9/lab-a-survivor-probe.mjs. No port, pid or time is printed.
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";

const scratch = process.env.SCRATCH;
createRequire(path.join(scratch, "package.json"))("reflect-metadata");
const load = (file) => import(pathToFileURL(path.join(scratch, "api-nest/dist/api-nest", file)));
const { NestLogger, split } = await load("src/observability/nest-logger.mjs");
const { createLogger } = await load("../server/src/log/logger.mjs");
const say = (name, value) => console.log(`${name}: ${value}`);
const nope = (v) => (v === undefined ? "-" : JSON.stringify(v));
const show = ({ context, stack, values }) =>
  `c=${nope(context)} s=${nope(stack)} v=${JSON.stringify(values)}`;
const frames = (text) => text.replace(/(\n\s+at .*)+/, "\n    at here");

say("none", show(split([])));
say("object only", show(split([{ a: 1 }])));
say("plain string", show(split(["Orders"])));
say("real stack", show(split([frames(new Error("boom").stack)])));
say("unindented at", show(split(["Error: x\nat here"])));
const raw = [];
const adapter = new NestLogger(createLogger({
  sink: (line) => raw.push(line.replace(/"time":"[^"]*",/, "")),
}));
adapter.log("no context, no params");
adapter.log("with params", { n: 1 });
raw.forEach((line, i) => say(`raw ${i + 1}`, line));
