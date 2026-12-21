// file: examples/4.4/exercises/ex-ndjson/check-ndjson.mjs
// Usage (repository root): node examples/4.4/exercises/ex-ndjson/check-ndjson.mjs
// Solution: SOLUTION=1, same command (checks examples/4.4/solutions/ex-ndjson).
import { Writable } from "node:stream";
import { pathToFileURL } from "node:url";

const here = import.meta.dirname;
const dir = process.env["SOLUTION"] === "1" ? `${here}/../../solutions/ex-ndjson` : here;
const { exportNdjson } = await import(pathToFileURL(`${dir}/ndjson.mts`).href);

const rows = Array.from({ length: 1000 }, (_, i) => ({
  id: `A-${i}`,
  totalMinor: 100 * ((i % 5) + 1),
}));
const ok = [];
const test = (name, pass) => {
  console.log(`${pass ? "ok  " : "FAIL"} ${name}`);
  ok.push(pass);
};

let text = "";
const sink = new Writable({
  write(chunk, _encoding, callback) {
    text += chunk.toString("utf8");
    callback();
  },
});
try {
  await exportNdjson(rows, sink);
} catch (error) {
  console.log(`export rejected: ${error.code ?? error.name}`);
}
const lines = text.split("\n");
console.log(`text ${text.length} chars, ${lines.length - 1} complete lines`);
test("ends with a newline", text.endsWith("\n"));
test("1000 lines", lines.length === 1001 && lines[1000] === "");
let parsed = [];
try {
  parsed = lines.slice(0, -1).map((line) => JSON.parse(line));
} catch (error) {
  console.log(`parse failed: ${error.name}`);
}
test("every line parses and equals its row, in order", parsed.length === 1000 &&
  parsed.every((row, i) => JSON.stringify(row) === JSON.stringify(rows[i])));
if (ok.every(Boolean)) {
  console.log("PASS: one JSON object per line, equal to the input");
} else {
  console.log("FAIL: objects in, one JSON line each out");
  process.exitCode = 1;
}
