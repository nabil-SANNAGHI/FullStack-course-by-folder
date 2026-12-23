// file: examples/4.10/heap-limit.mts
// Prints heap_size_limit in MiB for four --max-old-space-size values, each read in a
// child Node.js process. The sandbox sets NODE_OPTIONS, so the child gets none.
import { execFileSync } from "node:child_process";

const env = { ...process.env };
delete env["NODE_OPTIONS"];
const print = "console.log(require('node:v8').getHeapStatistics().heap_size_limit)";

function limitMiB(flags: string[]): number {
  const args = [...flags, "-e", print];
  const out = execFileSync(process.execPath, args, {
    env,
    encoding: "utf8",
    timeout: 20_000,
  });
  return Number(out) / (1024 * 1024);
}

console.log(`no flag: limit ${limitMiB([])} MiB`);
for (const flag of [32, 64, 128, 256]) {
  const limit = limitMiB([`--max-old-space-size=${flag}`]);
  const gap = limit - flag;
  console.log(`--max-old-space-size=${flag}: limit ${limit} MiB, minus flag ${gap}`);
}
