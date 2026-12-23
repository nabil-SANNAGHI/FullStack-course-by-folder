// file: examples/4.10/exercises/harness.mjs
// Shared by the six checks (Section 4.10.14): loads the starter, or the solution when
// SOLUTION=1, counts passes, ends the process by itself (a leaked timer cannot hang it).
import { basename } from "node:path";
import { pathToFileURL } from "node:url";

let ok = true;
setTimeout(() => {
  console.log("FAIL: timed out after 30 s");
  process.exit(1);
}, 30_000).unref();

export const load = (dir, file) => {
  const solution = process.env["SOLUTION"] === "1";
  const base = solution ? `${dir}/../../solutions/${basename(dir)}` : dir;
  return import(pathToFileURL(`${base}/${file}`).href);
};
export const file = (dir, name) => {
  const solution = process.env["SOLUTION"] === "1";
  return `${solution ? `${dir}/../../solutions/${basename(dir)}` : dir}/${name}`;
};
export const test = (name, pass) => {
  console.log(`${pass ? "ok  " : "FAIL"} ${name}`);
  ok &&= pass === true;
};
export function finish(passLine, failLine) {
  console.log(ok ? `PASS: ${passLine}` : `FAIL: ${failLine}`);
  process.exit(ok ? 0 : 1);
}
