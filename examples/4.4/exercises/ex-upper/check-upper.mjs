// file: examples/4.4/exercises/ex-upper/check-upper.mjs
// Usage (repository root): node examples/4.4/exercises/ex-upper/check-upper.mjs
// Solution: SOLUTION=1, same command (checks examples/4.4/solutions/ex-upper).
import { pathToFileURL } from "node:url";

const here = import.meta.dirname;
const dir = process.env["SOLUTION"] === "1" ? `${here}/../../solutions/ex-upper` : here;
const { upperLines } = await import(pathToFileURL(`${dir}/upper.mts`).href);

const input = Buffer.from("ab\ncd\n\u00e9\u20ac\nlast", "utf8");
const want = ["AB\n", "CD\n", "\u00c9\u20ac\n", "LAST"];

// Feeds the bytes in two writes cut at `at`; returns the pieces the stage emitted.
async function run(at) {
  const stage = upperLines();
  const pieces = [];
  stage.setEncoding("utf8");
  stage.on("data", (piece) => pieces.push(piece));
  const done = new Promise((resolve, reject) => {
    stage.on("end", resolve);
    stage.on("error", reject);
  });
  stage.write(input.subarray(0, at));
  stage.end(input.subarray(at));
  await done;
  return pieces;
}

let bad = 0;
let first = "";
for (let at = 0; at <= input.length; at++) {
  const pieces = await run(at);
  if (pieces.join("") !== want.join("")) {
    bad += 1;
    first ||= `split ${at}: ${JSON.stringify(pieces.join(""))}`;
  }
}
console.log(`${input.length + 1} splits, ${bad} wrong`);
if (first) console.log(`first wrong: ${first}`);
const pieces = await run(5);
console.log(`pieces at split 5: ${JSON.stringify(pieces)}`);
const whole = pieces.length === want.length && pieces.every((p, i) => p === want[i]);
if (bad === 0 && whole) {
  console.log("PASS: same text at every split, one piece per line");
} else {
  console.log("FAIL: every split must give the same text, one piece per line");
  process.exitCode = 1;
}
