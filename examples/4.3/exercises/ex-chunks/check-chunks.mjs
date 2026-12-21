// file: examples/4.3/exercises/ex-chunks/check-chunks.mjs
// Usage (repository root): node examples/4.3/exercises/ex-chunks/check-chunks.mjs
// Solution: SOLUTION=1, same command (checks examples/4.3/solutions/ex-chunks/split.mts).
import { pathToFileURL } from "node:url";

const here = import.meta.dirname;
const dir = process.env["SOLUTION"] === "1" ? `${here}/../../solutions/ex-chunks` : here;
const mod = await import(pathToFileURL(`${dir}/split.mts`).href);
const bytes = Buffer.from(mod.text);

let allOk = true;
for (const name of ["viaChunks", "viaTextDecoder"]) {
  const bad = [];
  for (let at = 0; at <= bytes.length; at += 1) {
    if (mod[name](bytes, at) !== mod.text) bad.push(at);
  }
  console.log(`${name}: ${bytes.length + 1 - bad.length} of ${bytes.length + 1}`
    + ` offsets give the same text${bad.length ? `, wrong at ${bad.join(",")}` : ""}`);
  if (bad.length > 0) allOk = false;
}
if (allOk) {
  console.log("PASS: same string at every split offset");
} else {
  console.log("FAIL: keep incomplete characters between chunks");
  process.exitCode = 1;
}
