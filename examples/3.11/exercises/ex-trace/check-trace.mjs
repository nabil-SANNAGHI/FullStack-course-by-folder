// file: examples/3.11/exercises/ex-trace/check-trace.mjs
// Usage: node check-trace.mjs <standalone-dir>
// Lists the data files that the standalone folder holds; passes with exactly one.
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";

const dir = process.argv[2];
if (!dir) {
  console.error("usage: node check-trace.mjs <standalone-dir>");
  process.exit(2);
}
const data = path.join(dir, "data");
const files = existsSync(data) ? readdirSync(data).sort() : [];
console.log(`data files in the standalone folder: ${files.length} (${files.join(", ")})`);
const ok = files.length === 1;
console.log(ok ? "PASS: one data file" : "FAIL: wanted one data file");
process.exit(ok ? 0 : 1);
