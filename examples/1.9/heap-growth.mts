// file: examples/1.9/heap-growth.mts
import { collect } from "./gc-helper.mts";

// heapUsed: bytes held by JavaScript objects, live or not yet collected.
// The numbers differ between runs and machines, so only booleans are printed.
const MiB = 1_048_576; // a mebibyte: 1,048,576 bytes

await collect();
const start = process.memoryUsage().heapUsed;

const priceHistory = new Map<string, number[]>();
for (let i = 0; i < 2_000; i += 1) {
  priceHistory.set(`SKU-${i}`, new Array(1_000).fill(i));
}
const grown = process.memoryUsage().heapUsed;
console.log("grew by more than 10 MiB:", grown - start > 10 * MiB);

priceHistory.clear(); // drop every entry: the arrays lose their last path
await collect();
const after = process.memoryUsage().heapUsed;
console.log("back within 2 MiB of the start:", after - start < 2 * MiB);
