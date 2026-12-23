// file: examples/4.8/slow-reader.mts
// A stdin consumer that sleeps 500 ms before it reads, then counts lines.
import { setTimeout as sleep } from "node:timers/promises";

await sleep(500);
let text = "";
process.stdin.setEncoding("utf8");
for await (const chunk of process.stdin) text += chunk;
console.log(`reader: ${text.split("\n").length - 1} lines`);
