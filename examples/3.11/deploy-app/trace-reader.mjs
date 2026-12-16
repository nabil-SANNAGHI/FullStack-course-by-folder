// Usage: node trace-reader.mjs <file.nft.json> [standalone-dir]
// Prints how many files a trace lists, which of them are data files, and (with a
// second argument) how many files the standalone folder holds and which top-level
// project folders it contains.
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

const traceFile = process.argv[2];
const trace = JSON.parse(readFileSync(traceFile, "utf8"));
console.log(`keys: ${Object.keys(trace).join(", ")}`);
console.log(`files: ${trace.files.length}`);
// variants/ and trace-reader.mjs belong to this fixture, not to the app: hide them.
const isFixture = (f) => f.includes("variants/") || f.includes("trace-reader");
const isData = (f) => /(^|\/)data\//.test(f) && !isFixture(f);
const data = trace.files.filter(isData).map((f) => path.basename(f));
console.log(`data files: ${data.length === 0 ? "none" : data.join(", ")}`);

const hidden = ["variants", "trace-reader.mjs"];
function walk(dir, top = false) {
  let count = 0;
  for (const name of readdirSync(dir)) {
    if (top && hidden.includes(name)) continue;
    const full = path.join(dir, name);
    count += statSync(full).isDirectory() ? walk(full) : 1;
  }
  return count;
}

const standalone = process.argv[3];
if (standalone) {
  console.log(`standalone files: ${walk(standalone, true)}`);
  const skip = ["node_modules", ".next", ...hidden];
  const top = readdirSync(standalone).filter((n) => !skip.includes(n));
  top.sort();
  console.log("standalone top level:");
  for (let i = 0; i < top.length; i += 5) {
    console.log(`  ${top.slice(i, i + 5).join(" ")}`);
  }
}
