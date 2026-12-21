// file: examples/4.5/forms.mts
// Reads one file in the form named by argv[2]; prints the longest gap between
// 1 ms timer ticks and the sampled peak of arrayBuffers memory.
import fs from "node:fs";
import { readFile } from "node:fs/promises";
import { setTimeout as sleep } from "node:timers/promises";
import { promisify } from "node:util";

const [, , mode = "promise", file = ""] = process.argv;
const MIB = 1024 * 1024;

let last = process.hrtime.bigint();
let gap = 0n;
const base = process.memoryUsage().arrayBuffers;
let peak = base;
const timer = setInterval(() => {
  const now = process.hrtime.bigint();
  if (now - last > gap) gap = now - last;
  last = now;
  peak = Math.max(peak, process.memoryUsage().arrayBuffers);
}, 1);

await sleep(20); // let the timer settle before the read starts
gap = 0n;
let bytes = 0;
if (mode === "sync") {
  bytes = fs.readFileSync(file).length;
} else if (mode === "promise") {
  bytes = (await readFile(file)).length;
} else if (mode === "callback") {
  bytes = await new Promise<number>((resolve, reject) => {
    fs.readFile(file, (err, data) => (err ? reject(err) : resolve(data.length)));
  });
} else if (mode === "promisify") {
  bytes = (await promisify(fs.readFile)(file)).length;
} else {
  for await (const chunk of fs.createReadStream(file)) bytes += chunk.length;
}
await sleep(5); // one more tick, so a blocked loop shows as a gap
clearInterval(timer);
peak = Math.max(peak, process.memoryUsage().arrayBuffers);

console.log(`NODE_OPTIONS "${process.env.NODE_OPTIONS ?? ""}"`);
console.log(`${mode.padEnd(9)} bytes ${bytes}`);
console.log(`          longest loop gap ${(Number(gap) / 1e6).toFixed(0)} ms`);
console.log(`          arrayBuffers peak ${((peak - base) / MIB).toFixed(0)} MiB`);
