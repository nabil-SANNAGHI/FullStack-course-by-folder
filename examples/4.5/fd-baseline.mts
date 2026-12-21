// file: examples/4.5/fd-baseline.mts
// Does listing /proc/self/fd add an entry of its own? (Linux only.)
import fs from "node:fs";

const listed = fs.readdirSync("/proc/self/fd").map(Number).sort((a, b) => a - b);
console.log(`listing: ${listed.length} entries, fd ${listed[0]} to ${listed.at(-1)}`);
const next = fs.openSync(import.meta.filename, "r");
console.log(`the next openSync returned fd ${next}`);
fs.closeSync(next);
